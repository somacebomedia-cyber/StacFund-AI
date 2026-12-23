// App.tsx
import React, { useState, useEffect, Suspense } from 'react';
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
  HelpCircle,
} from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, collection, query, where, limit, onSnapshot } from 'firebase/firestore';
import { auth, db, isConfigured, hasValidFirebaseConfig } from './services/firebase';
import InstallPrompt from './components/InstallPrompt';
import NotificationsPanel from './components/NotificationsPanel';
import MobileBottomNav from './components/MobileBottomNav';
import MobileQuickActionSheet from './components/MobileQuickActionSheet';
import MobileMoreSheet from './components/MobileMoreSheet';
import FeedbackHost, { showToast } from './components/FeedbackProvider';
import ThemeToggle from './components/ThemeToggle';
import { useDialogAccessibility } from './utils/useDialogAccessibility';
import { User, FundingOpportunityDb } from './types';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { initAnalytics, trackEvent } from './utils/analytics';
import astronautBackground from './src/assets/images/astronaut_background.webp';

const importLanding = () => import('./pages/Landing');
const importDashboard = () => import('./pages/Dashboard');
const importFundingExplorer = () => import('./pages/FundingExplorer');
const importProfileForm = () => import('./pages/ProfileForm');
const importAuthPage = () => import('./pages/Auth');
const importAIAssistant = () => import('./components/AIAssistant');
const importPricingModal = () => import('./components/PricingModal');
const importOnboardingWizard = () => import('./components/OnboardingWizard');
const importLegalPage = () => import('./pages/LegalPage');
const importWhatStacFundDoes = () => import('./pages/WhatStacFundDoes');

const Landing = lazyWithRetry(importLanding);
const Dashboard = lazyWithRetry(importDashboard);
const FundingExplorer = lazyWithRetry(importFundingExplorer);
const ProfileForm = lazyWithRetry(importProfileForm);
const AuthPage = lazyWithRetry(importAuthPage);
const AIAssistant = lazyWithRetry(importAIAssistant);
const PricingModal = lazyWithRetry(importPricingModal);
const OnboardingWizard = lazyWithRetry(importOnboardingWizard);
const LegalPage = lazyWithRetry(importLegalPage);
const WhatStacFundDoes = lazyWithRetry(importWhatStacFundDoes);

const PageLoadingFallback: React.FC = () => {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsSlow(true), 7000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-[60vh] flex items-center justify-center flex-col gap-4 px-6 py-16">
      <img
        src="/icon.png?v=3"
        alt="StacFund Logo"
        className="w-14 h-14 object-contain animate-pulse"
        style={{ animationDuration: '2s' }}
      />
      <div className="text-slate-600 dark:text-gray-400 font-semibold text-xs tracking-wider uppercase">Loading...</div>
      {isSlow && (
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-900 dark:bg-white/10 dark:hover:bg-white/15 dark:border-white/15 dark:text-white transition-colors"
        >
          Taking longer than expected? Refresh
        </button>
      )}
    </div>
  );
};

type Page =
  | 'landing'
  | 'guide'
  | 'dashboard'
  | 'applications'
  | 'tools'
  | 'needs'
  | 'documents'
  | 'funding'
  | 'profile'
  | 'pricing'
  | 'auth'
  | 'terms'
  | 'privacy'
  | 'refunds';

const LEGAL_PAGES = new Set<Page>(['terms', 'privacy', 'refunds']);

const GUEST_ALLOWED_PAGES = new Set<Page>([
  'landing',
  'auth',
  'funding',
  'pricing',
  'guide',
  'terms',
  'privacy',
  'refunds',
]);

const VALID_PAGES = new Set<Page>([
  'landing',
  'guide',
  'dashboard',
  'applications',
  'tools',
  'needs',
  'documents',
  'funding',
  'profile',
  'pricing',
  'auth',
  'terms',
  'privacy',
  'refunds',
]);

const PAGE_TITLES: Record<Page, string> = {
  landing: 'StacFund — South African SMME & NGO Funding Platform',
  guide: 'What Does StacFund Do for Me? · StacFund',
  dashboard: 'Launchpad · StacFund',
  applications: 'Applications · StacFund',
  tools: 'Smart Tools Hub · StacFund',
  needs: 'Compliance & Funding Needs · StacFund',
  documents: 'Documents Vault · StacFund',
  funding: 'Funding Explorer · StacFund',
  profile: 'Business Profile · StacFund',
  pricing: 'Pricing (ZAR) · StacFund',
  auth: 'Sign In · StacFund',
  terms: 'Terms of Service · StacFund',
  privacy: 'Privacy Policy (POPIA) · StacFund',
  refunds: 'Refund & Cancellation Policy · StacFund',
};

const pageToHash = (page: Page): string => {
  if (page === 'funding') return '#/explore';
  if (page === 'guide') return '#/what-stacfund-does';
  return `#/${page}`;
};

const parsePathToLegalPage = (pathname: string): Page | null => {
  const clean = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (clean === 'terms' || clean === 'privacy' || clean === 'refunds') {
    return clean;
  }
  if (clean === 'what-stacfund-does' || clean === 'how-it-works') {
    return 'guide';
  }
  return null;
};

const parseHashToPage = (hash: string): Page | null => {
  const slug = hash.replace(/^#\/?/, '').split('?')[0].trim().toLowerCase();
  if (!slug) return null;
  if (slug === 'explore') return 'funding';
  if (slug === 'what-stacfund-does' || slug === 'how-it-works') return 'guide';
  return VALID_PAGES.has(slug as Page) ? (slug as Page) : null;
};

const getInitialPage = (): Page => {
  if (typeof window === 'undefined') return 'landing';
  try {
    const fromPath = parsePathToLegalPage(window.location.pathname);
    if (fromPath) return fromPath;
    const params = new URLSearchParams(window.location.search);
    if (params.get('oppId') || params.get('q')) return 'funding';
    const fromHash = parseHashToPage(window.location.hash);
    if (fromHash) return fromHash;
  } catch {
    // ignore URL parsing errors
  }
  return 'landing';
};

const StacFundLogo = ({ size = 40 }: { size?: number }) => (
  <img
    src="/icon.png?v=2"
    alt="StacFund Logo"
    style={{ width: size, height: size, objectFit: 'contain' }}
  />
);

const App: React.FC = () => {
  const [currentPage, setCurrentPageState] = useState<Page>(getInitialPage);
  const hasSyncedInitialHash = React.useRef(false);
  const isHandlingPop = React.useRef(false);

  const setCurrentPage = React.useCallback((next: Page | ((prev: Page) => Page)) => {
    setCurrentPageState((prev) => {
      const resolved = typeof next === 'function' ? next(prev) : next;
      if (typeof window !== 'undefined' && !isHandlingPop.current) {
        if (LEGAL_PAGES.has(resolved) || resolved === 'guide') {
          const targetPath = resolved === 'guide' ? '/what-stacfund-does' : `/${resolved}`;
          if (window.location.pathname !== targetPath || window.location.hash) {
            if (!hasSyncedInitialHash.current) {
              window.history.replaceState(null, '', targetPath);
            } else {
              window.history.pushState(null, '', targetPath);
            }
          }
        } else {
          const targetHash = pageToHash(resolved);
          const needsPathReset = parsePathToLegalPage(window.location.pathname) !== null;
          if (needsPathReset) {
            window.history.pushState(null, '', `/${targetHash}`);
          } else if (window.location.hash !== targetHash) {
            if (!hasSyncedInitialHash.current) {
              window.history.replaceState(null, '', targetHash);
            } else {
              window.location.hash = targetHash;
            }
          }
        }
      }
      return resolved;
    });
  }, []);

  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'signup'>('signup');
  const [landingSearchQuery, setLandingSearchQuery] = useState('');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(() => {
    if (typeof window === 'undefined') return false;
    const initial = getInitialPage();
    let hasSessionHint = false;
    try {
      hasSessionHint = Boolean(window.localStorage.getItem('stacfund_user_id'));
    } catch {
      hasSessionHint = false;
    }
    return !GUEST_ALLOWED_PAGES.has(initial) || hasSessionHint;
  });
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

  const mobileMenuDialogRef = useDialogAccessibility<HTMLDivElement>({
    isOpen: isMobileMenuOpen,
    onClose: () => setIsMobileMenuOpen(false),
  });

  // Sync document title & canonical link per route
  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    document.title = PAGE_TITLES[currentPage] || 'StacFund';
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) {
      const canonicalPath = LEGAL_PAGES.has(currentPage)
        ? `/${currentPage}`
        : currentPage === 'guide'
          ? '/what-stacfund-does'
          : '/';
      canonical.href = `${window.location.origin}${canonicalPath}`;
    }
  }, [currentPage]);

  // Sync initial hash/path, preserve one-time ?oppId/?q deep links, and listen to browser back/forward
  useEffect(() => {
    if (typeof window === 'undefined') return;
    initAnalytics();
    try {
      const pathLegal = parsePathToLegalPage(window.location.pathname);
      const params = new URLSearchParams(window.location.search);
      const oppId = params.get('oppId');
      const queryParam = params.get('q');
      if (pathLegal) {
        setCurrentPageState(pathLegal);
      } else if (oppId) {
        setActiveOpportunityId(oppId);
        setCurrentPageState('funding');
        window.history.replaceState(null, '', `${window.location.pathname}${pageToHash('funding')}`);
      } else if (queryParam) {
        setLandingSearchQuery(queryParam);
        setCurrentPageState('funding');
        window.history.replaceState(null, '', `${window.location.pathname}${pageToHash('funding')}`);
      } else {
        const initialHash = pageToHash(currentPage);
        if (window.location.hash !== initialHash) {
          window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${initialHash}`);
        }
      }
    } catch {
      // ignore URL parsing errors
    }
    hasSyncedInitialHash.current = true;

    const handleHistoryChange = () => {
      const parsed = parsePathToLegalPage(window.location.pathname) || parseHashToPage(window.location.hash) || 'landing';
      isHandlingPop.current = true;
      setCurrentPageState(parsed);
      window.setTimeout(() => {
        isHandlingPop.current = false;
      }, 0);
    };

    window.addEventListener('hashchange', handleHistoryChange);
    window.addEventListener('popstate', handleHistoryChange);
    return () => {
      window.removeEventListener('hashchange', handleHistoryChange);
      window.removeEventListener('popstate', handleHistoryChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const currentUserId = currentUser?.id;

  useEffect(() => {
    if (!currentUserId) {
      setUnreadCount(0);
      return;
    }
    try {
      const q = query(
        collection(db, 'users', currentUserId, 'notifications'),
        where('isRead', '==', false),
        limit(50)
      );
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
  }, [currentUserId]);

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

    // Eagerly preload the active route chunk in parallel with Firebase Auth
    const initial = getInitialPage();
    if (initial === 'landing') {
      void importLanding();
    } else if (initial === 'auth') {
      void importAuthPage();
    } else if (initial === 'funding') {
      void importFundingExplorer();
    } else if (initial === 'guide') {
      void importWhatStacFundDoes();
    } else if (initial === 'pricing') {
      void importPricingModal();
    } else if (LEGAL_PAGES.has(initial)) {
      void importLegalPage();
    } else {
      void importDashboard();
    }

    const initTimeout = window.setTimeout(() => {
      setIsInitializing(false);
    }, 1800);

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
          setCurrentPage((prev) => (GUEST_ALLOWED_PAGES.has(prev) ? prev : 'landing'));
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
    trackEvent('upgrade_completed', { plan, cycle });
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

  const triggerPricing = () => {
    trackEvent('pricing_viewed');
    setCurrentPage('pricing');
  };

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

  const renderLanding = () => (
    <Landing
      onGetStarted={() => navigateToAuth('signup')}
      onLogin={() => navigateToAuth('login')}
      onPricing={triggerPricing}
      onWhatStacFundDoes={() => setCurrentPage('guide')}
      onOpenLegal={(section) => setCurrentPage(section)}
      onSearchFunding={(initialQuery?: string) => {
        setLandingSearchQuery(initialQuery || '');
        setCurrentPage('funding');
      }}
    />
  );

  const renderPage = () => {
    switch (currentPage) {
      case 'landing':
        return renderLanding();
      case 'terms':
      case 'privacy':
      case 'refunds':
        return (
          <LegalPage
            section={currentPage}
            onSelectSection={(section) => setCurrentPage(section)}
            onBack={() => setCurrentPage(currentUser ? 'dashboard' : 'landing')}
          />
        );
      case 'guide':
        return (
          <WhatStacFundDoes
            user={currentUser}
            onGetStarted={() => navigateToAuth('signup')}
            onLogin={() => navigateToAuth('login')}
            onSearchFunding={(initialQuery?: string) => {
              setLandingSearchQuery(initialQuery || '');
              setCurrentPage('funding');
            }}
            onOpenPricing={triggerPricing}
            onOpenLegal={(section) => setCurrentPage(section)}
            onBack={() => setCurrentPage(currentUser ? 'dashboard' : 'landing')}
            onNavigateWorkspace={(target) => setCurrentPage(target)}
          />
        );
      case 'auth':
        return (
          <AuthPage
            initialMode={authInitialMode}
            onAuthSuccess={handleAuthSuccess}
            onBack={() => setCurrentPage('landing')}
            onOpenLegal={(section) => setCurrentPage(section)}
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
        return renderLanding();
    }
  };

  if (configError) {
    return (
      <>
        <div className="min-h-screen flex items-center justify-center p-6 text-center bg-[#f4f6fa] dark:bg-[#050510] text-slate-950 dark:text-white">
          <div className="max-w-md bg-white dark:bg-white/5 border border-red-300 dark:border-red-500/40 p-8 rounded-3xl shadow-sm dark:shadow-none">
            <AlertTriangle size={48} className="mx-auto text-red-600 dark:text-red-500 mb-4" />
            <h2 className="text-2xl font-bold text-slate-950 dark:text-white mb-2">Service Configuration Unavailable</h2>
            <p className="text-slate-600 dark:text-gray-400 text-sm">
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
        <div className="min-h-screen flex items-center justify-center flex-col gap-5 bg-[#f4f6fa] dark:bg-[#050510]">
          <img
            src="/icon.png?v=2"
            alt="StacFund Logo"
            className="w-[88px] h-[88px] object-contain animate-pulse"
            style={{ animationDuration: '2s' }}
          />
          <div className="text-slate-600 dark:text-gray-400 font-semibold text-sm tracking-wider">Loading StacFund...</div>
        </div>
        <FeedbackHost />
      </>
    );
  }

  // Landing, Auth, standalone Legal & guest Guide screens
  if (
    currentPage === 'landing' ||
    currentPage === 'auth' ||
    LEGAL_PAGES.has(currentPage) ||
    (!currentUser && currentPage === 'guide')
  ) {
    return (
      <>
        <Suspense fallback={<PageLoadingFallback />}>{renderPage()}</Suspense>
        {currentPage === 'landing' && <InstallPrompt />}
        <FeedbackHost />
      </>
    );
  }

  // Dedicated Guest Shell for public Funding Explorer & Pricing when logged out
  if (!currentUser) {
    return (
      <>
        <div className="min-h-screen text-slate-950 dark:text-white flex flex-col w-full max-w-full overflow-x-hidden relative isolate bg-[#f4f6fa] dark:bg-[#050510]">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[250] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-violet-700 focus:text-white focus:font-bold focus:text-sm focus:shadow-2xl focus:outline-none focus:ring-2 focus:ring-white"
          >
            Skip to main content
          </a>
          <div
            aria-hidden="true"
            className="hidden dark:block fixed inset-0 -z-10 pointer-events-none"
            style={{
              backgroundImage: `linear-gradient(rgba(5, 5, 10, 0.82), rgba(5, 5, 10, 0.88)), url(${astronautBackground})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              transform: 'translateZ(0)',
            }}
          />
          <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#050510]/85 backdrop-blur-xl border-b border-slate-200 dark:border-white/10 px-4 sm:px-8 py-3 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                aria-label="StacFund Home"
                onClick={() => setCurrentPage('landing')}
                className="flex items-center gap-2.5 text-left hover:opacity-90 transition-opacity shrink-0 min-h-[40px] min-w-[40px] justify-center sm:justify-start"
              >
                <StacFundLogo size={30} />
                <div className="hidden sm:block">
                  <span className="text-base font-black tracking-tight block leading-none whitespace-nowrap text-slate-950 dark:text-white">StacFund</span>
                  <span className="text-xs text-slate-600 dark:text-gray-400 uppercase tracking-widest font-bold whitespace-nowrap">SA SMME Funding</span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage('landing')}
                className="hidden sm:inline-flex items-center gap-1.5 ml-4 text-xs font-bold text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft size={14} /> Home
              </button>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                data-dither="off"
                onClick={() => setCurrentPage('guide')}
                className="hidden md:inline-flex items-center px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-950 dark:text-gray-300 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                What StacFund Does
              </button>
              <button
                type="button"
                data-dither="off"
                onClick={() => setCurrentPage('pricing')}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                  currentPage === 'pricing'
                    ? 'bg-violet-100 text-violet-800 dark:bg-purple-500/20 dark:text-purple-300'
                    : 'text-slate-700 hover:text-slate-950 dark:text-gray-300 dark:hover:text-white'
                }`}
              >
                Pricing
              </button>
              <ThemeToggle variant="compact" className="hidden sm:inline-flex" />
              <ThemeToggle variant="icon" className="sm:hidden" />
              <button
                type="button"
                onClick={() => navigateToAuth('login')}
                className="hidden sm:inline-flex items-center justify-center sf-dither-btn sf-dither-glass px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => navigateToAuth('signup')}
                className="sf-dither-btn sf-dither-primary px-4 py-2 text-xs font-black text-white whitespace-nowrap shrink-0 min-h-[40px]"
              >
                Get Started Free
              </button>
            </div>
          </header>

          <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 w-full pb-12 focus:outline-none">
            <Suspense fallback={<PageLoadingFallback />}>{renderPage()}</Suspense>
          </main>

          <footer className="py-8 border-t border-slate-200 dark:border-white/5 text-center text-slate-600 dark:text-gray-400 text-xs font-medium">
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
        <Suspense fallback={<PageLoadingFallback />}>
          <OnboardingWizard
            user={currentUser}
            onComplete={handleOnboardingComplete}
            onSkip={handleOnboardingSkip}
          />
        </Suspense>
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
      type="button"
      aria-current={isActive ? 'page' : undefined}
      onClick={() => {
        setCurrentPage(page);
        setIsMobileMenuOpen(false);
      }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold text-sm ${
        isActive
          ? 'bg-violet-100 text-violet-800 border border-violet-300 dark:bg-purple-600/20 dark:text-purple-400 dark:border-purple-500/30'
          : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-white/5 border border-transparent'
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
      className="w-full flex items-center gap-3 pl-4 pr-4 py-2.5 rounded-r-xl transition-all font-bold text-xs text-slate-600 hover:text-slate-950 hover:bg-slate-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-white/5 border border-transparent group"
    >
      <Icon size={16} />
      <span className="truncate">{label}</span>
      <ChevronRight size={14} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
    </button>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#050510]/95 md:bg-transparent custom-scrollbar overflow-y-auto w-full">
      <div className="p-6">
        <div className="flex items-center justify-between mb-8">
          <button
            type="button"
            className="flex items-center gap-3 cursor-pointer text-left rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:focus-visible:ring-purple-500"
            onClick={() => {
              setCurrentPage('dashboard');
              setIsMobileMenuOpen(false);
            }}
            aria-label="Go to StacFund Launchpad"
          >
            <div className="w-10 h-10 flex items-center justify-center">
              <StacFundLogo size={32} />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tighter text-slate-950 dark:text-white">StacFund</h1>
              <p className="text-xs text-slate-600 dark:text-gray-400 uppercase tracking-[0.2em] -mt-1 font-bold">Power Your Business</p>
            </div>
          </button>
          <button
            type="button"
            aria-label="Close navigation menu"
            className="md:hidden p-2 -mr-2 text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white transition-colors"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="space-y-2 mb-8">
          <div className="text-xs font-black text-slate-500 dark:text-gray-400 uppercase tracking-widest px-2 mb-3">Mission Control</div>
          <SidebarItem icon={LayoutDashboard} label="Launchpad" page="dashboard" isActive={currentPage === 'dashboard'} />
          <SidebarItem icon={Search} label="Funding Explorer" page="funding" isActive={currentPage === 'funding'} />
          <SidebarItem icon={FileText} label="Applications" page="applications" isActive={currentPage === 'applications'} />
          <SidebarItem icon={FolderOpen} label="Documents Vault" page="documents" isActive={currentPage === 'documents'} />
        </nav>

        <nav className="space-y-2 mb-8">
          <div className="text-xs font-black text-slate-500 dark:text-gray-400 uppercase tracking-widest px-2 mb-3">Growth Tools</div>
          <SidebarItem icon={ShieldCheck} label="Compliance & Needs" page="needs" isActive={currentPage === 'needs'} />
          <SidebarItem icon={Zap} label="Smart Tools Hub" page="tools" isActive={currentPage === 'tools'} />

          {currentPage === 'tools' && (
            <div className="mt-1 space-y-1 border-l-2 border-slate-200 dark:border-white/5 ml-6 py-1">
              <SidebarSubItem icon={BookOpen} label="Business Plan Studio" onClick={() => handleToolNavigation('business_plan')} />
              <SidebarSubItem icon={FileText} label="Proposal Studio" onClick={() => handleToolNavigation('proposal')} />
              <SidebarSubItem icon={Presentation} label="AI Pitch Deck" onClick={() => handleToolNavigation('presentation')} />
              <SidebarSubItem icon={ScanLine} label="Offline Form Auto-Fill" onClick={() => handleToolNavigation('digitizer')} />
              <SidebarSubItem icon={Wand2} label="AI Logo Generator" onClick={() => handleToolNavigation('logo')} />
              <SidebarSubItem icon={ImageIcon} label="AI Ad Visuals" onClick={() => handleToolNavigation('advert')} />
            </div>
          )}
          <SidebarItem icon={HelpCircle} label="What StacFund Does" page="guide" isActive={currentPage === 'guide'} />
        </nav>
      </div>

      <div className="mt-auto p-6 space-y-4">
        <div className="space-y-2">
          <div className="text-xs font-black text-slate-500 dark:text-gray-400 uppercase tracking-widest px-1">Appearance</div>
          <ThemeToggle variant="segmented" />
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold text-slate-600 dark:text-gray-400">Current Plan</span>
            <div className="flex items-center gap-1">
              <Crown size={12} className={currentUser.subscriptionPlan !== 'free' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-gray-400'} />
              <span
                className={`text-xs font-black uppercase tracking-widest ${
                  currentUser.subscriptionPlan !== 'free' ? 'text-slate-950 dark:text-white' : 'text-slate-600 dark:text-gray-400'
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
              className="sf-dither-btn sf-dither-upgrade w-full py-2.5 px-4 text-xs font-black uppercase tracking-wider"
            >
              Upgrade Plan
            </button>
          ) : (
            <button
              onClick={() => {
                setCurrentPage('pricing');
                setIsMobileMenuOpen(false);
              }}
              className="sf-dither-btn sf-dither-glass w-full py-2.5 px-4 text-xs font-bold"
            >
              Manage Plan
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-white/5">
          <button
            onClick={() => {
              setCurrentPage('profile');
              setIsMobileMenuOpen(false);
            }}
            className="flex items-center gap-3 flex-1 hover:opacity-80 transition-opacity text-left"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 overflow-hidden flex items-center justify-center shrink-0">
              {currentUser.logoUrl ? (
                <img src={currentUser.logoUrl} className="w-full h-full object-cover" alt="Logo" />
              ) : (
                <div className="text-white text-xs font-bold font-mono">
                  {(currentUser.businessName || 'U').charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold truncate text-slate-950 dark:text-white">{currentUser.businessName || 'My Account'}</p>
              <p className="text-xs text-slate-600 dark:text-gray-400 truncate">{currentUser.email}</p>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0 relative">
            <button
              type="button"
              onClick={() => setIsNotificationsOpen(true)}
              title="Notifications"
              aria-label={unreadCount > 0 ? `Open notifications (${unreadCount} unread)` : 'Open notifications'}
              className="relative p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 transition-colors text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-600 dark:bg-red-500 rounded-full border border-white dark:border-[#050510]"></span>
              )}
            </button>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="sf-dither-btn sf-dither-danger w-full px-4 py-2.5 font-extrabold text-xs uppercase tracking-widest"
        >
          <LogOut size={14} className="shrink-0" />
          Log Out
        </button>
      </div>
    </div>
  );

  const mobileMenuContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#050510]/98 custom-scrollbar overflow-y-auto w-full">
      <div className="p-5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 overflow-hidden flex items-center justify-center shrink-0">
            {currentUser.logoUrl ? (
              <img src={currentUser.logoUrl} className="w-full h-full object-cover" alt="Logo" />
            ) : (
              <span className="text-white text-xs font-bold font-mono">
                {(currentUser.businessName || 'U').charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-black text-slate-950 dark:text-white truncate">{currentUser.businessName || 'My Business'}</h2>
            <p className="text-xs text-slate-600 dark:text-gray-400 truncate">{currentUser.email}</p>
          </div>
        </div>
        <button
          className="p-2 text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white transition-colors"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-label="Close menu"
        >
          <X size={20} />
        </button>
      </div>

      <div className="p-5 space-y-5">
        <div className="space-y-2">
          <div className="text-xs font-black text-slate-500 dark:text-gray-400 uppercase tracking-widest px-1">Appearance</div>
          <ThemeToggle variant="segmented" />
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold text-slate-600 dark:text-gray-400">Membership Tier</span>
            <div className="flex items-center gap-1.5">
              <Crown size={14} className={currentUser.subscriptionPlan !== 'free' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-gray-400'} />
              <span
                className={`text-xs font-black uppercase tracking-wider ${
                  currentUser.subscriptionPlan !== 'free' ? 'text-amber-700 dark:text-amber-300' : 'text-slate-600 dark:text-gray-400'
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
            className={`sf-dither-btn w-full py-2.5 px-4 font-black text-xs uppercase tracking-wider ${
              currentUser.subscriptionPlan === 'free'
                ? 'sf-dither-upgrade'
                : 'sf-dither-glass'
            }`}
          >
            {currentUser.subscriptionPlan === 'free' ? 'Upgrade Plan' : 'Manage Subscription'}
          </button>
        </div>

        <div className="space-y-1.5" data-dither-scope="off">
          <div className="text-xs font-black text-slate-500 dark:text-gray-400 uppercase tracking-widest px-2 mb-2">Account Settings</div>

          <button
            onClick={() => {
              setCurrentPage('profile');
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-900 border border-slate-200 dark:bg-white/[0.03] dark:hover:bg-white/[0.08] dark:text-gray-200 dark:hover:text-white dark:border-white/5 font-bold text-xs transition-all text-left"
          >
            <UserCircle size={18} className="text-indigo-600 dark:text-indigo-400" />
            <span>Profile & Business Details</span>
            <ChevronRight size={16} className="ml-auto text-slate-500 dark:text-gray-400" />
          </button>

          <button
            onClick={() => {
              localStorage.setItem('stacfund_profile_active_tab', 'subscription');
              setCurrentPage('profile');
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-900 border border-slate-200 dark:bg-white/[0.03] dark:hover:bg-white/[0.08] dark:text-gray-200 dark:hover:text-white dark:border-white/5 font-bold text-xs transition-all text-left"
          >
            <CreditCard size={18} className="text-violet-600 dark:text-purple-400" />
            <span>Subscription & Billing</span>
            <ChevronRight size={16} className="ml-auto text-slate-500 dark:text-gray-400" />
          </button>

          <button
            onClick={() => {
              setIsMobileMenuOpen(false);
              setIsNotificationsOpen(true);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-900 border border-slate-200 dark:bg-white/[0.03] dark:hover:bg-white/[0.08] dark:text-gray-200 dark:hover:text-white dark:border-white/5 font-bold text-xs transition-all text-left"
          >
            <div className="relative">
              <Bell size={18} className="text-pink-600 dark:text-pink-400" />
              {unreadCount > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-600 dark:bg-red-500 rounded-full" />}
            </div>
            <span>Notifications & Deadlines</span>
            {unreadCount > 0 && (
              <span className="text-xs font-bold text-red-700 bg-red-100 border-red-300 dark:text-red-300 dark:bg-red-500/20 px-2 py-0.5 rounded-full border dark:border-red-500/30">
                {unreadCount} new
              </span>
            )}
            <ChevronRight size={16} className="ml-auto text-slate-500 dark:text-gray-400" />
          </button>
        </div>

        <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/5" data-dither-scope="off">
          <div className="text-xs font-black text-slate-500 dark:text-gray-400 uppercase tracking-widest px-2 mb-2">Vault & Records</div>
          <button
            onClick={() => {
              setCurrentPage('documents');
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-slate-100 text-slate-700 hover:text-slate-950 dark:hover:bg-white/5 dark:text-gray-400 dark:hover:text-white font-bold text-xs transition-all text-left"
          >
            <FolderOpen size={16} className="text-emerald-700 dark:text-emerald-400" />
            <span>Documents Vault</span>
          </button>
          <button
            onClick={() => {
              setCurrentPage('applications');
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-slate-100 text-slate-700 hover:text-slate-950 dark:hover:bg-white/5 dark:text-gray-400 dark:hover:text-white font-bold text-xs transition-all text-left"
          >
            <FileText size={16} className="text-blue-700 dark:text-blue-400" />
            <span>Applications Tracker</span>
          </button>
          <button
            onClick={() => {
              setCurrentPage('guide');
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-slate-100 text-slate-700 hover:text-slate-950 dark:hover:bg-white/5 dark:text-gray-400 dark:hover:text-white font-bold text-xs transition-all text-left"
          >
            <HelpCircle size={16} className="text-violet-700 dark:text-violet-400" />
            <span>What StacFund Does &amp; FAQ</span>
          </button>
        </div>
      </div>

      <div className="mt-auto p-5 border-t border-slate-200 dark:border-white/5">
        <button
          onClick={() => {
            setIsMobileMenuOpen(false);
            handleLogout();
          }}
          className="sf-dither-btn sf-dither-danger w-full px-4 py-3 font-extrabold text-xs uppercase tracking-widest"
        >
          <LogOut size={16} className="shrink-0" />
          Log Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="min-h-screen text-slate-950 dark:text-white relative isolate flex w-full max-w-full overflow-x-hidden bg-[#f4f6fa] dark:bg-[#050510]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[250] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-violet-700 focus:text-white focus:font-bold focus:text-sm focus:shadow-2xl focus:outline-none focus:ring-2 focus:ring-white"
        >
          Skip to main content
        </a>
        <div
          aria-hidden="true"
          className="hidden dark:block fixed inset-0 -z-10 pointer-events-none"
          style={{
            backgroundImage: `linear-gradient(rgba(5, 5, 10, 0.75), rgba(5, 5, 10, 0.75)), url(${astronautBackground})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            transform: 'translateZ(0)',
          }}
        />
        <aside className="w-64 border-r border-slate-200 dark:border-white/5 bg-white dark:bg-[#050510]/80 backdrop-blur-xl hidden md:flex flex-col h-screen sticky top-0 z-50 shrink-0">
          {sidebarContent}
        </aside>

        <div className="flex-1 min-w-0 flex flex-col h-screen hidden-scrollbar overflow-y-auto overflow-x-hidden relative z-10 w-full">
          <InstallPrompt />

          {quotaError && (
            <div className="mx-6 mt-4 p-5 rounded-3xl border border-amber-300 dark:border-amber-500/25 bg-amber-50 dark:bg-amber-950/25 backdrop-blur-md flex items-start gap-4 text-amber-950 dark:text-amber-100 text-xs shadow-sm dark:shadow-xl animate-in fade-in slide-in-from-top-4 duration-300">
              <AlertTriangle size={20} className="shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
              <div className="flex-1">
                <p className="font-extrabold text-amber-950 dark:text-white text-sm tracking-tight mb-1">AI Usage Notice</p>
                <p className="text-amber-900 dark:text-gray-300 mb-3 leading-relaxed">{quotaError}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => {
                      setQuotaError(null);
                      setCurrentPage('pricing');
                    }}
                    className="inline-flex items-center gap-1.5 font-bold text-amber-900 hover:text-amber-950 dark:text-amber-300 dark:hover:text-amber-200 transition-colors uppercase tracking-wider text-xs bg-amber-200/70 hover:bg-amber-200 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 px-3.5 py-2 rounded-xl border border-amber-400 dark:border-amber-500/30"
                  >
                    View Plans & Allowances <ChevronRight size={12} />
                  </button>
                  <button
                    onClick={() => setQuotaError(null)}
                    className="text-amber-800 hover:text-amber-950 dark:text-gray-400 dark:hover:text-white transition-colors underline uppercase tracking-wider text-xs font-bold px-2 py-2"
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
                className="absolute inset-0 bg-slate-950/45 dark:bg-black/60 backdrop-blur-sm md:hidden pointer-events-auto"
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

          <header className="md:hidden sticky top-0 z-40 bg-white/95 dark:bg-[#050510]/80 backdrop-blur-md border-b border-slate-200 dark:border-white/5 px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <button
                className="p-2 -ml-2 text-slate-700 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white transition-colors"
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Open account menu"
              >
                <Menu size={24} />
              </button>
              <button
                type="button"
                aria-label="Go to StacFund Launchpad"
                className="flex items-center gap-2 cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:focus-visible:ring-purple-500"
                onClick={() => setCurrentPage('dashboard')}
              >
                <StacFundLogo size={24} />
                <h1 className="text-base font-black tracking-tighter hidden sm:block text-slate-950 dark:text-white">StacFund</h1>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <ThemeToggle variant="icon" />
              <button
                onClick={() => setIsNotificationsOpen(true)}
                className="relative p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/5 transition-colors text-slate-700 dark:text-gray-400"
                aria-label="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-red-600 dark:bg-red-500 rounded-full"></span>}
              </button>
              <button
                onClick={() => setCurrentPage('profile')}
                className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 overflow-hidden shrink-0"
                aria-label="Profile"
              >
                {currentUser.logoUrl && <img src={currentUser.logoUrl} className="w-full h-full object-cover" alt="Logo" />}
              </button>
            </div>
          </header>

          {isMobileMenuOpen && (
            <div className="md:hidden fixed inset-0 z-[100] flex">
              <div
                className="absolute inset-0 bg-slate-950/45 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-300"
                onClick={() => setIsMobileMenuOpen(false)}
              />
              <div
                ref={mobileMenuDialogRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label="Account navigation menu"
                className="relative w-[300px] max-w-[85%] bg-white dark:bg-[#050510] h-full shadow-2xl flex flex-col border-r border-slate-200 dark:border-white/10 animate-in slide-in-from-left duration-300 focus:outline-none"
              >
                {mobileMenuContent}
              </div>
            </div>
          )}

          <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 w-full animate-in fade-in slide-in-from-bottom-2 duration-700 pb-24 md:pb-safe focus:outline-none">
            <Suspense fallback={<PageLoadingFallback />}>{renderPage()}</Suspense>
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

          <Suspense fallback={null}>
            <AIAssistant
              user={currentUser}
              onNavigate={(page) => setCurrentPage(page as Page)}
              onProfileUpdate={handleProfileUpdate}
            />
          </Suspense>

          <footer className="py-8 mb-16 md:mb-0 border-t border-slate-200 dark:border-white/5 text-center text-slate-600 dark:text-gray-400 text-xs font-medium">
            <p>© 2026 StacFund. Level up your business.</p>
          </footer>
        </div>
      </div>
      <FeedbackHost />
    </>
  );
};

export default App;