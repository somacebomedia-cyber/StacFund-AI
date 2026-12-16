// App.tsx
import React, { useState, useEffect } from 'react';
import {
  Bell,
  LayoutDashboard,
  Search,
  UserCircle,
  LogOut,
  Crown,
  AlertTriangle,
  FileText,
  Zap,
  ShieldCheck,
  CreditCard,
  ChevronRight,
  Menu,
  X,
  FolderOpen,
  ScanLine,
  Presentation,
  Wand2,
  BookOpen,
  Image as ImageIcon,
  ArrowLeft,
} from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import { auth, db, isConfigured, hasValidFirebaseConfig } from './services/firebase';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import FundingExplorer from './pages/FundingExplorer';
import ProfileForm from './pages/ProfileForm';
import AuthPage from './pages/Auth';
import AIAssistant from './components/AIAssistant';
import PricingModal from './components/PricingModal';
import InstallPrompt from './components/InstallPrompt';
import NotificationsPanel from './components/NotificationsPanel';
import OnboardingWizard from './components/OnboardingWizard';
import MobileBottomNav from './components/MobileBottomNav';
import MobileQuickActionSheet from './components/MobileQuickActionSheet';
import MobileMoreSheet from './components/MobileMoreSheet';
import FeedbackHost, { showToast } from './components/FeedbackProvider';
import { User, FundingOpportunityDb } from './types';
import astronautBackground from './src/assets/images/astronaut_background_png_1779097044670.png';

type Page = 'landing' | 'dashboard' | 'applications' | 'tools' | 'needs' | 'documents' | 'funding' | 'profile' | 'pricing' | 'auth';

const StacFundLogo = ({ size = 40 }: { size?: number }) => (
  <img
    src="/icon.png"
    alt="StacFund Logo"
    style={{ width: size, height: size, objectFit: 'contain' }}
  />
);

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>('landing');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'signup'>('signup');
  const [landingSearchQuery, setLandingSearchQuery] = useState('');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [activeOpportunityId, setActiveOpportunityId] = useState<string | null>(null);
  const [resumeOpportunityId, setResumeOpportunityId] = useState<string | null>(null);
  const [fallbackOpportunity, setFallbackOpportunity] = useState<FundingOpportunityDb | null>(null);
  const [profileVersion, setProfileVersion] = useState(0);
  const [configError, setConfigError] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [quotaError, setQuotaError] = useState<string | null>(null);

  // Support deep-link URLs like /?oppId=nyda-grant-2025
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const oppId = params.get('oppId');
      const queryParam = params.get('q');
      if (oppId) {
        setActiveOpportunityId(oppId);
        setCurrentPage('funding');
      } else if (queryParam) {
        setLandingSearchQuery(queryParam);
        setCurrentPage('funding');
      }
    } catch {
      // ignore URL parsing errors
    }
  }, []);

  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const error = event.reason;
      if (error) {
        const msg = (error.message || String(error)).toLowerCase();
        if (
          msg.includes('429') ||
          msg.includes('resource_exhausted') ||
          msg.includes('quota') ||
          msg.includes('network-request-failed') ||
          msg.includes('permission-denied-on-the-service')
        ) {
          event.preventDefault();
          if (msg.includes('network-request-failed') || msg.includes('permission-denied-on-the-service')) {
            console.warn('[Firebase] Handled network/service rejection:', error);
          } else {
            setQuotaError(
              'You have reached your current AI usage allowance or the AI service is temporarily busy. Upgrade your plan or try again shortly.'
            );
          }
        }
      }
    };

    const handleCustomQuotaError = (event: Event) => {
      const customEvent = event as CustomEvent<{ message?: string }>;
      setQuotaError(
        customEvent.detail?.message ||
          'You have reached your current AI usage allowance or the AI service is temporarily busy. Upgrade your plan or try again shortly.'
      );
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('gemini_quota_error', handleCustomQuotaError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('gemini_quota_error', handleCustomQuotaError);
    };
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setUnreadCount(0);
      return;
    }
    try {
      const q = query(collection(db, 'users', currentUser.id, 'notifications'), where('isRead', '==', false));
      const unsub = onSnapshot(
        q,
        (snap) => setUnreadCount(snap.size),
        (err) => {
          console.warn('Notifications listener offline:', err.message);
        }
      );
      return () => unsub();
    } catch {
      return;
    }
  }, [currentUser]);

  // Listen to Firebase Auth state (no unauthenticated localStorage bypass)
  useEffect(() => {
    if (!hasValidFirebaseConfig()) {
      setConfigError(true);
      setIsInitializing(false);
      return;
    }

    if (!isConfigured()) {
      setConfigError(true);
      setIsInitializing(false);
      return;
    }

    const initTimeout = window.setTimeout(() => {
      setIsInitializing(false);
    }, 3500);

    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        window.clearTimeout(initTimeout);
        if (firebaseUser) {
          setCurrentUser((prev) => ({
            id: firebaseUser.uid,
            email: firebaseUser.email || '',
            businessName: prev?.id === firebaseUser.uid ? prev.businessName : 'My Business',
            logoUrl: prev?.id === firebaseUser.uid ? prev.logoUrl : undefined,
            isVerified: firebaseUser.emailVerified,
            subscriptionPlan: prev?.id === firebaseUser.uid ? prev.subscriptionPlan : 'free',
            billingCycle: prev?.id === firebaseUser.uid ? prev.billingCycle : undefined,
            onboardingComplete: prev?.id === firebaseUser.uid ? prev.onboardingComplete : undefined,
          }));
          setCurrentPage((prev) => (prev === 'landing' || prev === 'auth' ? 'dashboard' : prev));
          setIsInitializing(false);

          try {
            const userDocRef = doc(db, 'users', firebaseUser.uid);
            const userDoc = await getDoc(userDocRef);

            if (userDoc.exists()) {
              const userData = userDoc.data();
              setCurrentUser({
                id: firebaseUser.uid,
                email: firebaseUser.email || '',
                businessName: userData.businessName || 'My Business',
                logoUrl: userData.logoUrl,
                isVerified: firebaseUser.emailVerified,
                subscriptionPlan: userData.subscriptionPlan || 'free',
                billingCycle: userData.billingCycle || undefined,
                onboardingComplete: userData.onboardingComplete !== false,
                signupNumber: userData.signupNumber,
              });
            }
          } catch (e: unknown) {
            console.warn('Failed to fetch user profile:', e instanceof Error ? e.message : e);
          }
        } else {
          try {
            localStorage.removeItem('stacfund_local_user');
            localStorage.removeItem('stacfund_user_plan');
            localStorage.removeItem('stacfund_user_id');
          } catch {
            // ignore storage errors
          }
          setCurrentUser(null);
          setCurrentPage((prev) => (prev === 'landing' || prev === 'auth' || prev === 'funding' || prev === 'pricing' ? prev : 'landing'));
          setIsInitializing(false);
        }
      },
      (error) => {
        window.clearTimeout(initTimeout);
        console.warn('Firebase Auth state error:', error);
        setIsInitializing(false);
      }
    );

    return () => {
      window.clearTimeout(initTimeout);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (currentUser) {
      try {
        localStorage.setItem('stacfund_user_plan', currentUser.subscriptionPlan || 'free');
        localStorage.setItem('stacfund_user_id', currentUser.id);
      } catch {
        // ignore storage errors
      }
    }
  }, [currentUser]);

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    setCurrentPage('dashboard');
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem('stacfund_local_user');
      localStorage.removeItem('stacfund_user_plan');
      localStorage.removeItem('stacfund_user_id');
      await signOut(auth);
    } catch {
      // ignore signOut errors
    }
    setCurrentUser(null);
    setCurrentPage('landing');
    showToast('You have been logged out.', 'info');
  };

  const handleProfileUpdate = () => {
    setProfileVersion((v) => v + 1);
  };

  const handleUpgrade = async (plan: 'pro' | 'business', cycle: 'monthly' | 'yearly') => {
    if (!currentUser) return;

    const updatedUser: User = {
      ...currentUser,
      subscriptionPlan: plan,
      billingCycle: cycle,
    };

    setCurrentUser(updatedUser);
    setCurrentPage('dashboard');
    showToast(
      `Welcome to StacFund ${plan === 'business' ? 'Constellation' : 'Orbital'}! You are now on the ${cycle} plan.`,
      'success'
    );
  };

  const handleCancelSubscription = async () => {
    if (!currentUser) return;
    try {
      const userDocRef = doc(db, 'users', currentUser.id);
      await updateDoc(userDocRef, {
        subscriptionPlan: 'free',
        billingCycle: null,
      });

      const updatedUser: User = {
        ...currentUser,
        subscriptionPlan: 'free',
        billingCycle: undefined,
      };
      setCurrentUser(updatedUser);
      showToast('Your subscription has been canceled and your account is now on the Cadet (Free) plan.', 'success');
    } catch (error) {
      console.error('Error canceling subscription:', error);
      showToast('We could not cancel your subscription right now. Please try again.', 'error');
    }
  };

  const triggerPricing = () => setCurrentPage('pricing');

  const navigateToAuth = (mode: 'login' | 'signup') => {
    setAuthInitialMode(mode);
    setCurrentPage('auth');
  };

  const handleOnboardingSkip = async () => {
    if (!currentUser) return;
    try {
      await setDoc(doc(db, 'users', currentUser.id), { onboardingComplete: true }, { merge: true });
    } catch (err) {
      console.warn('Could not persist onboarding skip:', err);
    }
    setCurrentUser({ ...currentUser, onboardingComplete: true });
  };

  const handleOnboardingComplete = (updatedBusinessName?: string) => {
    if (!currentUser) return;
    setCurrentUser({
      ...currentUser,
      businessName: updatedBusinessName || currentUser.businessName,
      onboardingComplete: true,
    });
    setProfileVersion((v) => v + 1);
    showToast('Business profile setup complete! Your funding matches are ready.', 'success');
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'landing':
        return (
          <Landing
            onGetStarted={() => navigateToAuth('signup')}
            onLogin={() => navigateToAuth('login')}
            onPricing={triggerPricing}
            onSearchFunding={(initialQuery?: string) => {
              setLandingSearchQuery(initialQuery || '');
              setCurrentPage('funding');
            }}
          />
        );
      case 'auth':
        return (
          <AuthPage
            initialMode={authInitialMode}
            onAuthSuccess={handleAuthSuccess}
            onBack={() => setCurrentPage('landing')}
          />
        );
      case 'pricing':
        return (
          <div className="pt-10 pb-20">
            <PricingModal
              user={currentUser}
              onClose={() => setCurrentPage(currentUser ? 'dashboard' : 'landing')}
              onUpgrade={handleUpgrade}
              onRequireAuth={() => navigateToAuth('signup')}
            />
          </div>
        );
      case 'applications':
      case 'documents':
      case 'tools':
      case 'needs':
      case 'dashboard':
        return (
          <Dashboard
            key={`dash-${profileVersion}-${currentUser?.subscriptionPlan}`}
            activeSection={currentPage === 'dashboard' ? 'overview' : (currentPage as 'applications' | 'documents' | 'tools' | 'needs')}
            onNavigateToSection={(section) => setCurrentPage(section as Page)}
            onCompleteProfile={() => setCurrentPage('profile')}
            onBrowseFunding={(oppId?: string | React.MouseEvent, resume?: boolean, fallback?: FundingOpportunityDb) => {
              const id = typeof oppId === 'string' ? oppId : null;
              if (resume && id) {
                setResumeOpportunityId(id);
                setActiveOpportunityId(null);
                if (fallback) setFallbackOpportunity(fallback);
              } else if (id) {
                setActiveOpportunityId(id);
                setResumeOpportunityId(null);
                setFallbackOpportunity(null);
              } else {
                setActiveOpportunityId(null);
                setResumeOpportunityId(null);
                setFallbackOpportunity(null);
              }
              setCurrentPage('funding');
            }}
            onAvatarUpdate={(url) => setCurrentUser((prev) => (prev ? { ...prev, logoUrl: url } : prev))}
            onUpgrade={triggerPricing}
            user={currentUser}
          />
        );
      case 'funding':
        return (
          <FundingExplorer
            user={currentUser}
            initialSearchQuery={landingSearchQuery}
            activeOpportunityId={activeOpportunityId}
            resumeOpportunityId={resumeOpportunityId}
            fallbackOpportunity={fallbackOpportunity}
            onGoToDashboard={() => {
              setResumeOpportunityId(null);
              setActiveOpportunityId(null);
              setFallbackOpportunity(null);
              setCurrentPage(currentUser ? 'dashboard' : 'landing');
            }}
            onSetActiveOpportunity={setActiveOpportunityId}
            onClearResumeOpportunity={() => {
              setResumeOpportunityId(null);
              setFallbackOpportunity(null);
            }}
            onUpgrade={triggerPricing}
            onLogin={() => navigateToAuth('signup')}
          />
        );
      case 'profile':
        return (
          <ProfileForm
            key={`prof-${profileVersion}`}
            onBack={() => setCurrentPage('dashboard')}
            user={currentUser}
            onUpgrade={triggerPricing}
            onCancelSubscription={handleCancelSubscription}
          />
        );
      default:
        return (
          <Landing
            onGetStarted={() => navigateToAuth('signup')}
            onLogin={() => navigateToAuth('login')}
            onPricing={triggerPricing}
            onSearchFunding={(initialQuery?: string) => {
              setLandingSearchQuery(initialQuery || '');
              setCurrentPage('funding');
            }}
          />
        );
    }
  };

  if (configError) {
    return (
      <>
        <div className="min-h-screen flex items-center justify-center p-6 text-center bg-[#050510] text-white">
          <div className="max-w-md bg-white/5 border border-red-500/40 p-8 rounded-3xl">
            <AlertTriangle size={48} className="mx-auto text-red-500 mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Service Configuration Unavailable</h2>
            <p className="text-gray-400 text-sm">
              StacFund is unable to connect to authentication services right now. Please refresh the page or contact support.
            </p>
          </div>
        </div>
        <FeedbackHost />
      </>
    );
  }

  if (isInitializing) {
    return (
      <>
        <div className="min-h-screen flex items-center justify-center flex-col gap-5 bg-[#050510]">
          <img
            src="/icon.png"
            alt="StacFund Logo"
            className="w-[88px] h-[88px] object-contain animate-pulse"
            style={{ animationDuration: '2s' }}
          />
          <div className="text-gray-500 font-semibold text-sm tracking-wider">Loading StacFund...</div>
        </div>
        <FeedbackHost />
      </>
    );
  }

  // Landing & Auth screens
  if (currentPage === 'landing' || currentPage === 'auth') {
    return (
      <>
        {renderPage()}
        <InstallPrompt />
        <FeedbackHost />
      </>
    );
  }

  // Dedicated Guest Shell for public Funding Explorer & Pricing when logged out
  if (!currentUser) {
    return (
      <>
        <div
          className="min-h-screen text-white flex flex-col w-full max-w-full overflow-x-hidden"
          style={{
            backgroundImage: `linear-gradient(rgba(5, 5, 10, 0.82), rgba(5, 5, 10, 0.88)), url(${astronautBackground})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundColor: '#050510',
            backgroundAttachment: 'fixed',
          }}
        >
          <header className="sticky top-0 z-40 bg-[#050510]/85 backdrop-blur-xl border-b border-white/10 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCurrentPage('landing')}
                className="flex items-center gap-2.5 text-left hover:opacity-90 transition-opacity"
              >
                <StacFundLogo size={30} />
                <div>
                  <span className="text-base font-black tracking-tight block leading-none">StacFund</span>
                  <span className="text-[9px] text-gray-400 uppercase tracking-widest font-bold">SA SMME Funding</span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage('landing')}
                className="hidden sm:inline-flex items-center gap-1.5 ml-4 text-xs font-bold text-gray-400 hover:text-white transition-colors"
              >
                <ArrowLeft size={14} /> Home
              </button>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setCurrentPage('pricing')}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                  currentPage === 'pricing' ? 'bg-purple-500/20 text-purple-300' : 'text-gray-300 hover:text-white'
                }`}
              >
                Pricing
              </button>
              <button
                type="button"
                onClick={() => navigateToAuth('login')}
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white transition-colors"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => navigateToAuth('signup')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-xs font-black text-white shadow-lg shadow-purple-900/30 transition-all"
              >
                Get Started Free
              </button>
            </div>
          </header>

          <main className="flex-1 min-w-0 w-full pb-12">{renderPage()}</main>

          <footer className="py-8 border-t border-white/5 text-center text-gray-400 text-xs font-medium">
            <p>© 2026 StacFund. Level up your business.</p>
          </footer>
        </div>
        <InstallPrompt />
        <FeedbackHost />
      </>
    );
  }

  if (currentUser.onboardingComplete === false) {
    return (
      <>
        <OnboardingWizard
          user={currentUser}
          onComplete={handleOnboardingComplete}
          onSkip={handleOnboardingSkip}
        />
        <InstallPrompt />
        <FeedbackHost />
      </>
    );
  }

  const SidebarItem = ({
    icon: Icon,
    label,
    page,
    isActive,
  }: {
    icon: React.ElementType;
    label: string;
    page: Page;
    isActive: boolean;
  }) => (
    <button
      onClick={() => {
        setCurrentPage(page);
        setIsMobileMenuOpen(false);
      }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold text-sm ${
        isActive
          ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30'
          : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
      }`}
    >
      <Icon size={18} />
      {label}
      {isActive && <ChevronRight size={16} className="ml-auto" />}
    </button>
  );

  const handleToolNavigation = (toolId: string) => {
    try {
      sessionStorage.setItem('stacfund_pending_tool', toolId);
    } catch {
      // ignore storage errors
    }
    setCurrentPage('tools');
    setIsMobileMenuOpen(false);
    setIsMoreOpen(false);
    setIsQuickActionOpen(false);
    window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent('open_ai_tool', { detail: { tool: toolId } }));
    }, 120);
  };

  const SidebarSubItem = ({
    icon: Icon,
    label,
    onClick,
  }: {
    icon: React.ElementType;
    label: string;
    onClick: () => void;
  }) => (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 pl-4 pr-4 py-2.5 rounded-r-xl transition-all font-bold text-xs text-gray-400 hover:text-white hover:bg-white/5 border border-transparent group"
    >
      <Icon size={16} />
      <span className="truncate">{label}</span>
      <ChevronRight size={14} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
    </button>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#050510]/95 md:bg-transparent custom-scrollbar overflow-y-auto w-full">
      <div className="p-6">
        <div className="flex items-center justify-between mb-8">
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => {
              setCurrentPage('dashboard');
              setIsMobileMenuOpen(false);
            }}
          >
            <div className="w-10 h-10 flex items-center justify-center">
              <StacFundLogo size={32} />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tighter">StacFund</h1>
              <p className="text-[8px] text-gray-500 uppercase tracking-[0.2em] -mt-1 font-bold">Power Your Business</p>
            </div>
          </div>
          <button
            className="md:hidden p-2 -mr-2 text-gray-400 hover:text-white transition-colors"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="space-y-2 mb-8">
          <div className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-2 mb-3">Mission Control</div>
          <SidebarItem icon={LayoutDashboard} label="Launchpad" page="dashboard" isActive={currentPage === 'dashboard'} />
          <SidebarItem icon={Search} label="Funding Explorer" page="funding" isActive={currentPage === 'funding'} />
          <SidebarItem icon={FileText} label="Applications" page="applications" isActive={currentPage === 'applications'} />
          <SidebarItem icon={FolderOpen} label="Documents Vault" page="documents" isActive={currentPage === 'documents'} />
        </nav>

        <nav className="space-y-2 mb-8">
          <div className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-2 mb-3">Growth Tools</div>
          <SidebarItem icon={ShieldCheck} label="Compliance & Needs" page="needs" isActive={currentPage === 'needs'} />
          <SidebarItem icon={Zap} label="Smart Tools Hub" page="tools" isActive={currentPage === 'tools'} />

          {currentPage === 'tools' && (
            <div className="mt-1 space-y-1 border-l-2 border-white/5 ml-6 py-1">
              <SidebarSubItem icon={BookOpen} label="Business Plan Studio" onClick={() => handleToolNavigation('business_plan')} />
              <SidebarSubItem icon={FileText} label="Proposal Studio" onClick={() => handleToolNavigation('proposal')} />
              <SidebarSubItem icon={Presentation} label="AI Pitch Deck" onClick={() => handleToolNavigation('presentation')} />
              <SidebarSubItem icon={ScanLine} label="Offline Form Auto-Fill" onClick={() => handleToolNavigation('digitizer')} />
              <SidebarSubItem icon={Wand2} label="AI Logo Generator" onClick={() => handleToolNavigation('logo')} />
              <SidebarSubItem icon={ImageIcon} label="AI Ad Visuals" onClick={() => handleToolNavigation('advert')} />
            </div>
          )}
        </nav>
      </div>

      <div className="mt-auto p-6 space-y-4">
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold text-gray-400">Current Plan</span>
            <div className="flex items-center gap-1">
              <Crown size={12} className={currentUser.subscriptionPlan !== 'free' ? 'text-amber-400' : 'text-gray-500'} />
              <span
                className={`text-[10px] font-black uppercase tracking-widest ${
                  currentUser.subscriptionPlan !== 'free' ? 'text-white' : 'text-gray-500'
                }`}
              >
                {currentUser.subscriptionPlan === 'free'
                  ? 'Cadet'
                  : currentUser.subscriptionPlan === 'business'
                    ? 'Constellation'
                    : 'Orbital'}
              </span>
            </div>
          </div>
          {currentUser.subscriptionPlan === 'free' ? (
            <button
              onClick={() => {
                setCurrentPage('pricing');
                setIsMobileMenuOpen(false);
              }}
              className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black font-black text-xs uppercase tracking-wider hover:opacity-90 transition-opacity"
            >
              Upgrade Plan
            </button>
          ) : (
            <button
              onClick={() => {
                setCurrentPage('pricing');
                setIsMobileMenuOpen(false);
              }}
              className="w-full py-2 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition-colors"
            >
              Manage Plan
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/5">
          <button
            onClick={() => {
              setCurrentPage('profile');
              setIsMobileMenuOpen(false);
            }}
            className="flex items-center gap-3 flex-1 hover:opacity-80 transition-opacity text-left"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 overflow-hidden flex items-center justify-center shrink-0">
              {currentUser.logoUrl ? (
                <img src={currentUser.logoUrl} className="w-full h-full object-cover" alt="Logo" />
              ) : (
                <div className="text-white text-xs font-bold font-mono">
                  {(currentUser.businessName || 'U').charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">{currentUser.businessName || 'My Account'}</p>
              <p className="text-[10px] text-gray-500 truncate">{currentUser.email}</p>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0 relative">
            <button
              onClick={() => setIsNotificationsOpen(true)}
              title="Notifications"
              className="relative p-2 rounded-xl hover:bg-[#fff]/10 transition-colors text-gray-400 hover:text-[#fff]"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border border-[#050510]"></span>
              )}
            </button>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-red-500/20 bg-red-500/10 hover:bg-red-500/25 text-red-400 hover:text-red-300 font-extrabold text-xs uppercase tracking-widest transition-all duration-200 shadow-lg shadow-red-950/20"
        >
          <LogOut size={14} className="shrink-0" />
          Log Out
        </button>
      </div>
    </div>
  );

  const mobileMenuContent = (
    <div className="flex flex-col h-full bg-[#050510]/98 custom-scrollbar overflow-y-auto w-full">
      <div className="p-5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 overflow-hidden flex items-center justify-center shrink-0">
            {currentUser.logoUrl ? (
              <img src={currentUser.logoUrl} className="w-full h-full object-cover" alt="Logo" />
            ) : (
              <span className="text-white text-xs font-bold font-mono">
                {(currentUser.businessName || 'U').charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-black text-white truncate">{currentUser.businessName || 'My Business'}</h2>
            <p className="text-[10px] text-gray-400 truncate">{currentUser.email}</p>
          </div>
        </div>
        <button
          className="p-2 text-gray-400 hover:text-white transition-colors"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-label="Close menu"
        >
          <X size={20} />
        </button>
      </div>

      <div className="p-5 space-y-5">
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold text-gray-400">Membership Tier</span>
            <div className="flex items-center gap-1.5">
              <Crown size={14} className={currentUser.subscriptionPlan !== 'free' ? 'text-amber-400' : 'text-gray-500'} />
              <span
                className={`text-xs font-black uppercase tracking-wider ${
                  currentUser.subscriptionPlan !== 'free' ? 'text-amber-300' : 'text-gray-400'
                }`}
              >
                {currentUser.subscriptionPlan === 'free'
                  ? 'Cadet (Free)'
                  : currentUser.subscriptionPlan === 'business'
                    ? 'Constellation'
                    : 'Orbital'}
              </span>
            </div>
          </div>
          <button
            onClick={() => {
              setCurrentPage('pricing');
              setIsMobileMenuOpen(false);
            }}
            className={`w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
              currentUser.subscriptionPlan === 'free'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-black hover:opacity-90 shadow-lg shadow-amber-950/20'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {currentUser.subscriptionPlan === 'free' ? 'Upgrade Plan' : 'Manage Subscription'}
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2 mb-2">Account Settings</div>

          <button
            onClick={() => {
              setCurrentPage('profile');
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] text-gray-200 hover:text-white border border-white/5 font-bold text-xs transition-all text-left"
          >
            <UserCircle size={18} className="text-indigo-400" />
            <span>Profile & Business Details</span>
            <ChevronRight size={16} className="ml-auto text-gray-500" />
          </button>

          <button
            onClick={() => {
              localStorage.setItem('stacfund_profile_active_tab', 'subscription');
              setCurrentPage('profile');
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] text-gray-200 hover:text-white border border-white/5 font-bold text-xs transition-all text-left"
          >
            <CreditCard size={18} className="text-purple-400" />
            <span>Subscription & Billing</span>
            <ChevronRight size={16} className="ml-auto text-gray-500" />
          </button>

          <button
            onClick={() => {
              setIsMobileMenuOpen(false);
              setIsNotificationsOpen(true);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] text-gray-200 hover:text-white border border-white/5 font-bold text-xs transition-all text-left"
          >
            <div className="relative">
              <Bell size={18} className="text-pink-400" />
              {unreadCount > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />}
            </div>
            <span>Notifications & Deadlines</span>
            {unreadCount > 0 && (
              <span className="text-[10px] font-bold text-red-300 bg-red-500/20 px-2 py-0.5 rounded-full border border-red-500/30">
                {unreadCount} new
              </span>
            )}
            <ChevronRight size={16} className="ml-auto text-gray-500" />
          </button>
        </div>

        <div className="space-y-1.5 pt-2 border-t border-white/5">
          <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2 mb-2">Vault & Records</div>
          <button
            onClick={() => {
              setCurrentPage('documents');
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-white/5 text-gray-400 hover:text-white font-bold text-xs transition-all text-left"
          >
            <FolderOpen size={16} className="text-emerald-400" />
            <span>Documents Vault</span>
          </button>
          <button
            onClick={() => {
              setCurrentPage('applications');
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-white/5 text-gray-400 hover:text-white font-bold text-xs transition-all text-left"
          >
            <FileText size={16} className="text-blue-400" />
            <span>Applications Tracker</span>
          </button>
        </div>
      </div>

      <div className="mt-auto p-5 border-t border-white/5">
        <button
          onClick={() => {
            setIsMobileMenuOpen(false);
            handleLogout();
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-red-500/20 bg-red-500/10 hover:bg-red-500/25 text-red-400 hover:text-red-300 font-extrabold text-xs uppercase tracking-widest transition-all shadow-lg shadow-red-950/20"
        >
          <LogOut size={16} className="shrink-0" />
          Log Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div
        className="min-h-screen text-white relative flex w-full max-w-full overflow-x-hidden"
        style={{
          backgroundImage: `linear-gradient(rgba(5, 5, 10, 0.75), rgba(5, 5, 10, 0.75)), url(${astronautBackground})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundColor: '#050510',
          backgroundAttachment: 'fixed',
        }}
      >
        <aside className="w-64 border-r border-white/5 bg-[#050510]/80 backdrop-blur-xl hidden md:flex flex-col h-screen sticky top-0 z-50 shrink-0">
          {sidebarContent}
        </aside>

        <div className="flex-1 min-w-0 flex flex-col h-screen hidden-scrollbar overflow-y-auto overflow-x-hidden relative z-10 w-full">
          <InstallPrompt />

          {quotaError && (
            <div className="mx-6 mt-4 p-5 rounded-3xl border border-amber-500/25 bg-amber-950/25 backdrop-blur-md flex items-start gap-4 text-amber-100 text-xs shadow-xl animate-in fade-in slide-in-from-top-4 duration-300">
              <AlertTriangle size={20} className="shrink-0 text-amber-400 mt-0.5" />
              <div className="flex-1">
                <p className="font-extrabold text-white text-sm tracking-tight mb-1">AI Usage Notice</p>
                <p className="text-gray-300 mb-3 leading-relaxed">{quotaError}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => {
                      setQuotaError(null);
                      setCurrentPage('pricing');
                    }}
                    className="inline-flex items-center gap-1.5 font-bold text-amber-300 hover:text-amber-200 transition-colors uppercase tracking-wider text-[10px] bg-amber-500/15 hover:bg-amber-500/25 px-3.5 py-2 rounded-xl border border-amber-500/30"
                  >
                    View Plans & Allowances <ChevronRight size={12} />
                  </button>
                  <button
                    onClick={() => setQuotaError(null)}
                    className="text-gray-400 hover:text-white transition-colors underline uppercase tracking-wider text-[10px] font-bold px-2 py-2"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          )}

          {isNotificationsOpen && (
            <div className="fixed inset-0 z-[100] md:absolute md:inset-auto md:right-4 md:top-4 pointer-events-none">
              <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm md:hidden pointer-events-auto"
                onClick={() => setIsNotificationsOpen(false)}
              />
              <div className="relative pointer-events-auto w-full md:w-auto flex justify-end">
                <NotificationsPanel
                  user={currentUser}
                  onClose={() => setIsNotificationsOpen(false)}
                  onNavigate={(page) => {
                    setCurrentPage(page as Page);
                    setIsMobileMenuOpen(false);
                  }}
                />
              </div>
            </div>
          )}

          <header className="md:hidden sticky top-0 z-40 bg-[#050510]/80 backdrop-blur-md border-b border-white/5 px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <button
                className="p-2 -ml-2 text-gray-400 hover:text-white transition-colors"
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Open account menu"
              >
                <Menu size={24} />
              </button>
              <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentPage('dashboard')}>
                <StacFundLogo size={24} />
                <h1 className="text-base font-black tracking-tighter hidden sm:block">StacFund</h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsNotificationsOpen(true)}
                className="relative p-2 rounded-full hover:bg-white/5 transition-colors text-gray-400"
                aria-label="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-red-500 rounded-full"></span>}
              </button>
              <button
                onClick={() => setCurrentPage('profile')}
                className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 overflow-hidden shrink-0"
                aria-label="Profile"
              >
                {currentUser.logoUrl && <img src={currentUser.logoUrl} className="w-full h-full object-cover" alt="Logo" />}
              </button>
            </div>
          </header>

          {isMobileMenuOpen && (
            <div className="md:hidden fixed inset-0 z-[100] flex">
              <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300"
                onClick={() => setIsMobileMenuOpen(false)}
              />
              <div className="relative w-[300px] max-w-[85%] bg-[#050510] h-full shadow-2xl flex flex-col border-r border-white/10 animate-in slide-in-from-left duration-300">
                {mobileMenuContent}
              </div>
            </div>
          )}

          <main className="flex-1 min-w-0 w-full animate-in fade-in slide-in-from-bottom-2 duration-700 pb-24 md:pb-safe">
            {renderPage()}
          </main>

          <MobileBottomNav
            currentPage={currentPage}
            onNavigate={(page) => {
              setCurrentPage(page as Page);
              setIsMoreOpen(false);
              setIsQuickActionOpen(false);
            }}
            onOpenQuickAction={() => {
              setIsMoreOpen(false);
              setIsQuickActionOpen(true);
            }}
            onOpenMore={() => {
              setIsQuickActionOpen(false);
              setIsMoreOpen(true);
            }}
            isMoreOpen={isMoreOpen}
          />

          <MobileQuickActionSheet
            isOpen={isQuickActionOpen}
            onClose={() => setIsQuickActionOpen(false)}
            onNavigate={(page) => {
              setCurrentPage(page as Page);
              setIsQuickActionOpen(false);
            }}
            onTriggerTool={handleToolNavigation}
            onAskAI={() => {
              setIsQuickActionOpen(false);
              window.dispatchEvent(new CustomEvent('open_ai_assistant'));
            }}
          />

          <MobileMoreSheet
            isOpen={isMoreOpen}
            onClose={() => setIsMoreOpen(false)}
            onNavigate={(page) => {
              setCurrentPage(page as Page);
              setIsMoreOpen(false);
            }}
            onOpenNotifications={() => setIsNotificationsOpen(true)}
            onOpenPricing={triggerPricing}
            onLogout={handleLogout}
            user={currentUser}
            unreadCount={unreadCount}
          />

          <AIAssistant
            user={currentUser}
            onNavigate={(page) => setCurrentPage(page as Page)}
            onProfileUpdate={handleProfileUpdate}
          />

          <footer className="py-8 mb-16 md:mb-0 border-t border-white/5 text-center text-gray-400 text-xs font-medium">
            <p>© 2026 StacFund. Level up your business.</p>
          </footer>
        </div>
      </div>
      <FeedbackHost />
    </>
  );
};

export default App;