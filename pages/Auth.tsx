// pages/Auth.tsx
import React, { useState, useRef, useEffect } from 'react';
import {
  Mail, Lock, Building2, ArrowRight, Loader2, CheckCircle2,
  Inbox, AlertTriangle, ShieldCheck, X, KeyRound, Eye, EyeOff,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
} from 'firebase/auth';
import { doc, collection, getDoc, runTransaction } from 'firebase/firestore';
import {
  auth, db, hasValidFirebaseConfig, handleFirestoreError,
  isFirebaseServiceUnavailable, OperationType,
} from '../services/firebase';
import { User } from '../types';
import { showToast } from '../components/FeedbackProvider';
import { useDialogAccessibility } from '../utils/useDialogAccessibility';
import { trackEvent } from '../utils/analytics';
import astronautBackground from '../src/assets/images/astronaut_background.webp';
import ThemeToggle from '../components/ThemeToggle';
import { CosmicCardBackdrop } from '../components/ui/CosmicCardBackdrop';

interface AuthProps {
  initialMode?: 'login' | 'signup';
  onAuthSuccess: (user: User) => void;
  onBack: () => void;
  onOpenLegal?: (section: 'terms' | 'privacy' | 'refunds') => void;
}

type AuthState = 'login' | 'signup' | 'forgot_password' | 'verification_pending' | 'verified_success';

const StacFundLogo = ({ size = 40 }: { size?: number }) => (
  <img
    src="/icon.png?v=2"
    alt="StacFund Logo"
    style={{ width: size, height: size, objectFit: 'contain' }}
  />
);

const Auth: React.FC<AuthProps> = ({ initialMode = 'login', onAuthSuccess, onBack, onOpenLegal }) => {
  const [authState, setAuthState] = useState<AuthState>(initialMode);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [pendingUserEmail, setPendingUserEmail] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);
  const [resendCooldown, setResendCooldown] = useState(60);
  const legalDialogRef = useDialogAccessibility<HTMLDivElement>({
    isOpen: Boolean(legalModal),
    onClose: () => setLegalModal(null),
  });

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    businessName: '',
  });

  const cancelledRef = useRef(false);
  useEffect(() => {
    return () => {
      cancelledRef.current = true;
    };
  }, []);

  useEffect(() => {
    setAuthState(initialMode);
    setError(null);
    setInfoMessage(null);
  }, [initialMode]);

  // Real 60-second countdown timer for email verification resend button
  useEffect(() => {
    if (authState !== 'verification_pending') return;
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [authState, resendCooldown]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setInfoMessage(null);

    if (!hasValidFirebaseConfig()) {
      setError('Authentication service is not configured yet. Please contact support.');
      setIsLoading(false);
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, formData.email.trim(), formData.password);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const message = err instanceof Error ? err.message : 'Unable to sign in.';
      if (isFirebaseServiceUnavailable(err)) {
        setError('Unable to reach StacFund authentication right now. Please check your internet connection and try again.');
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setError('Invalid email or password. Please check your details or reset your password.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many failed sign-in attempts. Please wait a few minutes or reset your password.');
      } else {
        setError('Login failed: ' + message);
      }
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = formData.email.trim();
    if (!targetEmail) {
      setError('Please enter your account email address.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setInfoMessage(null);
    try {
      await sendPasswordResetEmail(auth, targetEmail);
      setInfoMessage(`Password reset instructions have been sent to ${targetEmail}. Please check your inbox and spam folder.`);
      showToast('Password reset email sent.', 'success');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many reset requests. Please wait a few minutes and try again.');
      } else {
        setError('Could not send password reset email right now. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError(null);
    setInfoMessage(null);

    if (!hasValidFirebaseConfig()) {
      setError('Authentication service is not configured yet. Please contact support.');
      setIsLoading(false);
      return;
    }

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const userCredential = await signInWithPopup(auth, provider);

      const safeBusinessName = (userCredential.user.displayName || 'My Business').trim().slice(0, 200) || 'My Business';
      const safeEmail = (userCredential.user.email || '').trim().slice(0, 320);
      let resolvedProfile: Partial<User> = {
        businessName: safeBusinessName,
        subscriptionPlan: 'free',
        onboardingComplete: false,
      };

      try {
        const uid = userCredential.user.uid;
        const userDocRef = doc(db, 'users', uid);
        const statsRef = doc(db, 'metadata', 'stats');

        let createdNewAccount = false;
        await runTransaction(db, async (transaction) => {
          const userDoc = await transaction.get(userDocRef);

          if (!userDoc.exists()) {
            createdNewAccount = true;
            const statsDoc = await transaction.get(statsRef);
            let userCount = 1;
            if (statsDoc.exists()) {
              userCount = (statsDoc.data().userCount || 0) + 1;
            }

            transaction.set(statsRef, { userCount }, { merge: true });

            transaction.set(userDocRef, {
              businessName: safeBusinessName,
              email: safeEmail,
              createdAt: new Date(),
              subscriptionPlan: 'free',
              signupNumber: userCount,
              onboardingComplete: false,
              authProvider: 'google',
            });

            resolvedProfile = {
              businessName: safeBusinessName,
              subscriptionPlan: 'free',
              onboardingComplete: false,
              signupNumber: userCount,
            };

            if (userCount <= 1000) {
              const notifRef = doc(collection(db, 'users', uid, 'notifications'));
              const getOrdinal = (n: number) => {
                const s = ['th', 'st', 'nd', 'rd'];
                const v = n % 100;
                return v >= 11 && v <= 13 ? 'th' : s[n % 10] || 'th';
              };

              transaction.set(notifRef, {
                userId: uid,
                title: 'Welcome to StacFund!',
                message: `You are early adopter #${userCount}${getOrdinal(userCount)}. Complete your profile to unlock personalised South African funding matches.`,
                isRead: false,
                date: new Date().toISOString(),
                type: 'success',
                actionPage: 'profile',
              });
            }
          } else {
            const existingData = userDoc.data();
            resolvedProfile = {
              businessName: existingData.businessName || safeBusinessName,
              logoUrl: existingData.logoUrl,
              subscriptionPlan: existingData.subscriptionPlan || 'free',
              billingCycle: existingData.billingCycle || undefined,
              onboardingComplete: existingData.onboardingComplete !== false,
              signupNumber: existingData.signupNumber,
            };
          }
        });
        if (createdNewAccount) {
          trackEvent('signup', { method: 'google' });
        }
      } catch (fsErr) {
        if (!isFirebaseServiceUnavailable(fsErr)) {
          handleFirestoreError(fsErr, OperationType.CREATE, `users/${userCredential.user.uid}`, "We signed you in, but couldn't finish saving your workspace profile.");
        }
      }

      if (!userCredential.user.emailVerified) {
        if (!cancelledRef.current) {
          setPendingUserEmail(safeEmail);
          setResendCooldown(60);
          setAuthState('verification_pending');
        }
        try {
          await sendEmailVerification(userCredential.user);
        } catch {
          // Non-fatal; user can retry via resend button
        }
      } else {
        onAuthSuccess({
          id: userCredential.user.uid,
          email: safeEmail,
          businessName: resolvedProfile.businessName || safeBusinessName,
          logoUrl: resolvedProfile.logoUrl,
          isVerified: userCredential.user.emailVerified,
          subscriptionPlan: resolvedProfile.subscriptionPlan || 'free',
          billingCycle: resolvedProfile.billingCycle,
          onboardingComplete: resolvedProfile.onboardingComplete,
          signupNumber: resolvedProfile.signupNumber,
        });
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const message = err instanceof Error ? err.message : '';
      if (!cancelledRef.current) {
        if (code === 'auth/popup-blocked' || message.includes('popup-blocked')) {
          setError('Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.');
        } else if (code === 'auth/unauthorized-domain' || message.includes('unauthorized-domain')) {
          setError('This domain is not authorized for Google Sign-In yet. Add this domain under Firebase Console → Authentication → Settings → Authorized domains.');
        } else if (code === 'auth/popup-closed-by-user' || message.includes('popup-closed-by-user')) {
          setError('Sign-in cancelled. The Google sign-in window was closed before completion.');
        } else if (code === 'auth/cancelled-popup-request' || message.includes('cancelled-popup-request')) {
          setError('Another sign-in window was already open. Please click "Continue with Google" again.');
        } else if (code === 'auth/operation-not-allowed') {
          setError('Google Sign-In is not enabled in Firebase Authentication settings yet.');
        } else if (code === 'auth/account-exists-with-different-credential') {
          setError('An account with this email already exists using a different sign-in method. Try logging in with email and password.');
        } else if (isFirebaseServiceUnavailable(err)) {
          setError('Unable to reach Google Sign-In right now. Please check your connection and try again.');
        } else {
          setError('Google Sign-In failed: ' + (message || code || 'Unexpected error.'));
        }
      }
    } finally {
      if (!cancelledRef.current) {
        setIsLoading(false);
      }
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setInfoMessage(null);

    if (!acceptedTerms) {
      setError('You must accept the Terms of Service and Privacy Policy to continue.');
      setIsLoading(false);
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters.');
      setIsLoading(false);
      return;
    }

    if (!hasValidFirebaseConfig()) {
      setError('Authentication service is not configured yet. Please contact support.');
      setIsLoading(false);
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        formData.email.trim(),
        formData.password
      );
      trackEvent('signup', { method: 'email' });

      // Actually send the Firebase verification email!
      try {
        await sendEmailVerification(userCredential.user);
      } catch (verifyErr) {
        console.warn('Initial verification email send failed:', verifyErr);
      }

      try {
        const uid = userCredential.user.uid;
        const statsRef = doc(db, 'metadata', 'stats');

        await runTransaction(db, async (transaction) => {
          const statsDoc = await transaction.get(statsRef);
          let userCount = 1;
          if (statsDoc.exists()) {
            userCount = (statsDoc.data().userCount || 0) + 1;
          }

          transaction.set(statsRef, { userCount }, { merge: true });

          transaction.set(doc(db, 'users', uid), {
            businessName: formData.businessName.trim(),
            email: formData.email.trim(),
            createdAt: new Date(),
            subscriptionPlan: 'free',
            signupNumber: userCount,
            onboardingComplete: false,
            authProvider: 'password',
          });

          if (userCount <= 1000) {
            const notifRef = doc(collection(db, 'users', uid, 'notifications'));
            const getOrdinal = (n: number) => {
              const s = ['th', 'st', 'nd', 'rd'];
              const v = n % 100;
              return v >= 11 && v <= 13 ? 'th' : s[n % 10] || 'th';
            };

            transaction.set(notifRef, {
              userId: uid,
              title: 'Welcome to StacFund!',
              message: `You are early adopter #${userCount}${getOrdinal(userCount)}. Complete your profile to unlock personalised South African funding matches.`,
              isRead: false,
              date: new Date().toISOString(),
              type: 'success',
              actionPage: 'profile',
            });
          }
        });
      } catch (fsErr) {
        if (!isFirebaseServiceUnavailable(fsErr)) {
          handleFirestoreError(fsErr, OperationType.CREATE, `users/${userCredential.user.uid}`, "Your account was created, but we couldn't save your initial workspace details.");
        }
      }

      setPendingUserEmail(formData.email.trim());
      setResendCooldown(60);
      setAuthState('verification_pending');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const message = err instanceof Error ? err.message : '';
      if (isFirebaseServiceUnavailable(err)) {
        setError('Unable to reach StacFund right now. Please check your internet connection and try again.');
      } else if (code === 'auth/email-already-in-use') {
        setError('That email is already registered. Please switch to Log In.');
      } else if (code === 'auth/weak-password') {
        setError('Please choose a stronger password (at least 8 characters).');
      } else {
        setError('Signup failed: ' + message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const checkVerificationStatus = async () => {
    setIsLoading(true);
    setError(null);
    const maxAttempts = 20; // Poll up to 60 seconds per click
    for (let i = 0; i < maxAttempts; i++) {
      if (cancelledRef.current) return;
      try {
        await auth.currentUser?.reload();
        if (cancelledRef.current) return;
        if (auth.currentUser?.emailVerified) {
          setAuthState('verified_success');
          setIsLoading(false);
          return;
        }
      } catch (e) {
        console.warn('Verification check retry:', e);
      }
      await new Promise((r) => setTimeout(r, 3000));
    }
    if (cancelledRef.current) return;
    setError('We have not detected verification yet. Please click the link in your inbox (check Spam/Promotions), then tap the button again.');
    setIsLoading(false);
  };

  const resendVerificationEmail = async () => {
    if (resendCooldown > 0) return;
    setError(null);
    try {
      if (auth.currentUser) {
        await sendEmailVerification(auth.currentUser);
        setResendCooldown(60);
        showToast('Verification link resent to your email.', 'success');
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Please try again shortly.';
      setError('Could not resend verification email: ' + msg);
    }
  };

  const proceedToDashboard = async () => {
    if (!auth.currentUser) return;
    try {
      const userDocRef = doc(db, 'users', auth.currentUser.uid);
      const userDoc = await getDoc(userDocRef);
      const data = userDoc.exists() ? userDoc.data() : {};
      const u: User = {
        id: auth.currentUser.uid,
        email: auth.currentUser.email || '',
        businessName: data.businessName || formData.businessName || 'My Business',
        logoUrl: data.logoUrl,
        isVerified: auth.currentUser.emailVerified,
        subscriptionPlan: data.subscriptionPlan || 'free',
        billingCycle: data.billingCycle,
        onboardingComplete: data.onboardingComplete === true,
        signupNumber: data.signupNumber,
      };
      onAuthSuccess(u);
    } catch (e) {
      console.warn('Failed to fetch user doc on proceedToDashboard:', e);
      const u: User = {
        id: auth.currentUser.uid,
        email: auth.currentUser.email || '',
        businessName: formData.businessName || 'My Business',
        isVerified: auth.currentUser.emailVerified,
        subscriptionPlan: 'free',
        onboardingComplete: false,
      };
      onAuthSuccess(u);
    }
  };

  const darkBackdrop = (
    <div
      aria-hidden="true"
      className="hidden dark:block fixed inset-0 pointer-events-none z-0"
      style={{
        backgroundImage: `linear-gradient(rgba(5, 5, 10, 0.78), rgba(5, 5, 10, 0.85)), url(${astronautBackground})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    />
  );

  const authHeader = (
    <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-2 flex items-center justify-between gap-3 relative z-20 shrink-0">
      <motion.button
        type="button"
        data-dither="off"
        aria-label="Return to StacFund home"
        initial={{ y: -12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink-0 cursor-pointer group rounded-xl py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
        onClick={onBack}
      >
        <StacFundLogo size={34} />
        <span className="text-xl sm:text-2xl font-black tracking-tighter text-slate-950 dark:text-white whitespace-nowrap">
          StacFund
        </span>
      </motion.button>
      <ThemeToggle variant="compact" className="shrink-0" />
    </header>
  );

  if (authState === 'verification_pending') {
    return (
      <div className="min-h-screen flex flex-col relative overflow-x-clip bg-[#f4f6fa] dark:bg-[#050510] text-slate-950 dark:text-white">
        {darkBackdrop}
        {authHeader}
        <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-6 sm:py-8 relative z-10">
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            data-cosmic-scene="custom"
            className="w-full max-w-md relative z-10 glass-panel rounded-[2rem] p-8 sm:p-10 border border-slate-200 dark:border-white/10 shadow-xl dark:shadow-2xl text-center"
          >
            <CosmicCardBackdrop variant="comet-hush" intensity="balanced" scrim="center" phase={0} />
            <div className="w-20 h-20 bg-violet-100 dark:bg-purple-500/10 rounded-full flex items-center justify-center mx-auto mb-8 relative">
              <Inbox size={40} className="text-violet-700 dark:text-purple-400 relative z-10" />
            </div>
            <h2 className="text-3xl font-black mb-4 tracking-tight text-slate-950 dark:text-white">Check Your Email</h2>
            <p className="text-slate-700 dark:text-gray-300 mb-2 text-sm leading-relaxed">
              We sent a verification link to <span className="text-slate-950 dark:text-white font-bold">{pendingUserEmail}</span>.
            </p>
            <p className="text-slate-600 dark:text-gray-400 mb-6 text-xs leading-relaxed">
              Open the link in your email, then click the button below to enter Mission Control.
            </p>

            {error && (
              <div role="alert" aria-live="assertive" className="mb-4 p-3.5 bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs rounded-xl text-left flex items-start gap-2.5">
                <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                <span>{error}</span>
              </div>
            )}

            {isLoading && (
              <div className="mb-4 p-3 rounded-xl bg-violet-50 dark:bg-purple-500/10 border border-violet-200 dark:border-purple-500/20 flex items-center justify-center gap-2 text-xs text-violet-800 dark:text-purple-300">
                <Loader2 size={14} className="animate-spin" />
                <span className="font-bold">Checking verification status…</span>
              </div>
            )}

            <div className="space-y-3">
              <button
                type="button"
                onClick={checkVerificationStatus}
                disabled={isLoading}
                className="w-full bg-slate-950 dark:bg-white text-white dark:text-black font-black py-4 rounded-xl flex items-center justify-center gap-2 transition-all hover:bg-slate-800 dark:hover:bg-gray-200 active:scale-[0.98] disabled:opacity-50 shadow-lg dark:shadow-xl"
              >
                {isLoading ? <Loader2 size={20} className="animate-spin" /> : 'I have verified my email'}
              </button>
              <button
                type="button"
                onClick={resendVerificationEmail}
                disabled={isLoading || resendCooldown > 0}
                className="w-full text-slate-700 dark:text-gray-300 hover:text-slate-950 dark:hover:text-white text-xs font-bold uppercase tracking-widest py-2 transition-colors disabled:opacity-40"
              >
                {resendCooldown > 0 ? `Resend available in ${resendCooldown}s` : 'Resend verification email'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await signOut(auth);
                  } catch {
                    // ignore
                  }
                  setError(null);
                  setAuthState('login');
                }}
                className="w-full text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-gray-300 text-xs font-semibold py-1.5 transition-colors"
              >
                Use a different email
              </button>
            </div>
          </motion.div>
        </main>
      </div>
    );
  }

  if (authState === 'verified_success') {
    return (
      <div className="min-h-screen flex flex-col relative overflow-x-clip bg-[#f4f6fa] dark:bg-[#050510] text-slate-950 dark:text-white">
        {darkBackdrop}
        {authHeader}
        <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-6 sm:py-8 relative z-10">
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            data-cosmic-scene="custom"
            className="w-full max-w-md relative z-10 glass-panel rounded-[2rem] p-8 sm:p-10 border border-slate-200 dark:border-white/10 shadow-xl dark:shadow-2xl text-center"
          >
            <CosmicCardBackdrop variant="aurora-veil" intensity="balanced" scrim="center" phase={1} />
            <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-8 relative">
              <CheckCircle2 size={40} className="text-emerald-700 dark:text-emerald-400 relative z-10" />
            </div>
            <h2 className="text-3xl font-black mb-4 tracking-tight text-slate-950 dark:text-white">Account Verified!</h2>
            <p className="text-slate-700 dark:text-gray-300 mb-10 text-sm leading-relaxed">
              Your email is verified and your StacFund workspace is ready.
            </p>
            <button
              type="button"
              onClick={proceedToDashboard}
              className="sf-dither-btn sf-dither-success w-full py-4 px-6 font-black text-base"
            >
              Go to Mission Control <ArrowRight size={20} className="sf-dither-arrow" />
            </button>
          </motion.div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-clip bg-[#f4f6fa] dark:bg-[#050510] text-slate-950 dark:text-white">
      {darkBackdrop}
      {authHeader}

      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-6 sm:py-8 relative z-10">
        <div className="w-full max-w-md flex flex-col items-center">
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            data-cosmic-scene="custom"
            className="w-full glass-panel rounded-[2rem] p-8 sm:p-10 border border-slate-200 dark:border-white/10 shadow-[0_24px_50px_-15px_rgba(15,23,42,0.12)] dark:shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)] bg-white dark:bg-white/[0.02]"
          >
          <CosmicCardBackdrop variant="saturn-rings" intensity="balanced" scrim="top" phase={2} />
          <div className="mb-8 text-center">
            <h2 className="text-3xl font-black mb-2 text-slate-950 dark:text-white tracking-tight">
              {authState === 'login'
                ? 'Welcome Back'
                : authState === 'signup'
                  ? 'Create Account'
                  : 'Reset Password'}
            </h2>
            <p className="text-slate-600 dark:text-gray-400 text-sm font-medium">
              {authState === 'login'
                ? 'Log in to manage your funding applications'
                : authState === 'signup'
                  ? 'Start free on Cadet — upgrade anytime'
                  : 'Enter your email to receive a password reset link'}
            </p>
          </div>

          {error && (
            <div
              id="auth-error-alert"
              role="alert"
              aria-live="assertive"
              className="mb-6 p-4 bg-red-50 dark:bg-red-500/10 border border-red-300 dark:border-red-500/25 text-red-800 dark:text-red-300 text-xs font-semibold rounded-xl flex items-start gap-3"
            >
              <AlertTriangle size={16} className="shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              aria-live="polite"
              className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/25 text-emerald-900 dark:text-emerald-200 text-xs font-semibold rounded-xl flex items-start gap-3"
            >
              <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-700 dark:text-emerald-400" />
              <span>{infoMessage}</span>
            </div>
          )}

          {authState === 'forgot_password' ? (
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="auth-reset-email" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest ml-1 block">
                  Account Email Address
                </label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-gray-400 group-focus-within:text-violet-700 dark:group-focus-within:text-purple-400 transition-colors" size={18} />
                  <input
                    id="auth-reset-email"
                    required
                    type="email"
                    name="email"
                    autoComplete="email"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'auth-error-alert' : undefined}
                    placeholder="name@company.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-white dark:bg-black/40 border border-slate-300 dark:border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-600/40 dark:focus:ring-purple-500/50 focus:border-violet-600 dark:focus:border-purple-500/50 transition-all text-sm shadow-sm dark:shadow-inner"
                  />
                </div>
              </div>

              <button
                disabled={isLoading}
                type="submit"
                className="sf-dither-btn sf-dither-primary mt-4 w-full py-4 px-6 font-black text-sm"
              >
                {isLoading ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <>
                    <KeyRound size={18} />
                    <span>Send Reset Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthState('login');
                  setError(null);
                  setInfoMessage(null);
                }}
                className="w-full text-center text-xs font-bold text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white py-2 transition-colors"
              >
                Back to Log In
              </button>
            </form>
          ) : (
            <form onSubmit={authState === 'login' ? handleLogin : handleSignup} className="space-y-4">
              {authState === 'signup' && (
                <div className="space-y-2">
                  <label htmlFor="businessName" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest ml-1 block">
                    Business Name
                  </label>
                  <div className="relative group">
                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-gray-400 group-focus-within:text-violet-700 dark:group-focus-within:text-purple-400 transition-colors" size={18} />
                    <input
                      required
                      type="text"
                      name="businessName"
                      id="businessName"
                      autoComplete="org"
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? 'auth-error-alert' : undefined}
                      placeholder="e.g., Lerato Logistics (Pty) Ltd"
                      value={formData.businessName}
                      onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                      className="w-full bg-white dark:bg-black/40 border border-slate-300 dark:border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-600/40 dark:focus:ring-purple-500/50 focus:border-violet-600 dark:focus:border-purple-500/50 transition-all text-sm shadow-sm dark:shadow-inner"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label htmlFor="email" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest ml-1 block">
                  Email Address
                </label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-gray-400 group-focus-within:text-violet-700 dark:group-focus-within:text-purple-400 transition-colors" size={18} />
                  <input
                    required
                    type="email"
                    name="email"
                    id="email"
                    autoComplete="email"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'auth-error-alert' : undefined}
                    placeholder="name@company.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-white dark:bg-black/40 border border-slate-300 dark:border-white/10 rounded-xl py-3.5 pl-12 pr-4 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-600/40 dark:focus:ring-purple-500/50 focus:border-violet-600 dark:focus:border-purple-500/50 transition-all text-sm shadow-sm dark:shadow-inner"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label htmlFor="password" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest ml-1">
                    Password
                  </label>
                  {authState === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthState('forgot_password');
                        setError(null);
                        setInfoMessage(null);
                      }}
                      className="text-xs font-bold text-violet-700 dark:text-purple-400 hover:text-violet-900 dark:hover:text-purple-300 transition-colors"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-gray-400 group-focus-within:text-violet-700 dark:group-focus-within:text-purple-400 transition-colors" size={18} />
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    id="password"
                    autoComplete={authState === 'signup' ? 'new-password' : 'current-password'}
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                      [
                        error ? 'auth-error-alert' : null,
                        authState === 'signup' ? 'auth-password-hint' : null,
                      ]
                        .filter(Boolean)
                        .join(' ') || undefined
                    }
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full bg-white dark:bg-black/40 border border-slate-300 dark:border-white/10 rounded-xl py-3.5 pl-12 pr-12 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-600/40 dark:focus:ring-purple-500/50 focus:border-violet-600 dark:focus:border-purple-500/50 transition-all text-sm shadow-sm dark:shadow-inner"
                  />
                  <button
                    type="button"
                    data-dither="off"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-500 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {authState === 'signup' && (() => {
                  const pwd = formData.password;
                  const hasLen = pwd.length >= 8;
                  const hasUpper = /[A-Z]/.test(pwd);
                  const hasNumber = /\d/.test(pwd);
                  const hasSymbol = /[^A-Za-z0-9]/.test(pwd);
                  const score = [hasLen, hasUpper, hasNumber, hasSymbol].filter(Boolean).length;
                  const label =
                    pwd.length === 0
                      ? 'Use at least 8 characters with a mix of letters and numbers'
                      : !hasLen
                        ? `Too short (${pwd.length}/8 characters minimum)`
                        : score <= 2
                          ? 'Fair password — add an uppercase letter or number to strengthen'
                          : score === 3
                            ? 'Good password'
                            : 'Strong password';
                  const barColor =
                    pwd.length === 0
                      ? 'bg-slate-200 dark:bg-white/10'
                      : !hasLen
                        ? 'bg-rose-600 dark:bg-rose-500'
                        : score <= 2
                          ? 'bg-amber-500 dark:bg-amber-400'
                          : score === 3
                            ? 'bg-indigo-600 dark:bg-indigo-400'
                            : 'bg-emerald-600 dark:bg-emerald-400';
                  const textColor =
                    pwd.length === 0
                      ? 'text-slate-600 dark:text-gray-400'
                      : !hasLen
                        ? 'text-rose-700 dark:text-rose-300'
                        : score <= 2
                          ? 'text-amber-700 dark:text-amber-300'
                          : score === 3
                            ? 'text-indigo-700 dark:text-indigo-300'
                            : 'text-emerald-700 dark:text-emerald-300';
                  return (
                    <div id="auth-password-hint" className="pt-1 space-y-1.5" aria-live="polite">
                      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                        {[1, 2, 3, 4].map((segment) => (
                          <div
                            key={segment}
                            className={`h-1 rounded-full transition-colors ${
                              pwd.length > 0 && (hasLen ? score >= segment : segment === 1)
                                ? barColor
                                : 'bg-slate-200 dark:bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                      <p className={`text-xs font-medium ${textColor}`}>{label}</p>
                    </div>
                  );
                })()}
              </div>

              {authState === 'signup' && (
                <div className="flex items-start gap-3 mt-4 mb-2">
                  <div className="relative flex items-center mt-0.5">
                    <input
                      type="checkbox"
                      id="terms"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="peer h-4 w-4 cursor-pointer appearance-none rounded-md border border-slate-400 dark:border-white/20 bg-white dark:bg-black/40 checked:bg-purple-600 checked:border-purple-600 dark:checked:border-purple-500 transition-all"
                    />
                    <ShieldCheck className="pointer-events-none absolute left-[1px] top-[1px] opacity-0 peer-checked:opacity-100 text-white" size={14} />
                  </div>
                  <label htmlFor="terms" className="text-xs text-slate-600 dark:text-gray-400 select-none leading-relaxed">
                    I agree to the{' '}
                    <button
                      type="button"
                      onClick={() => setLegalModal('terms')}
                      className="text-slate-950 dark:text-white font-semibold underline hover:text-violet-700 dark:hover:text-purple-400 transition-colors"
                    >
                      Terms of Service
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => setLegalModal('privacy')}
                      className="text-slate-950 dark:text-white font-semibold underline hover:text-violet-700 dark:hover:text-purple-400 transition-colors"
                    >
                      Privacy Policy
                    </button>
                    .
                  </label>
                </div>
              )}

              <button
                disabled={isLoading}
                type="submit"
                className="sf-dither-btn sf-dither-primary mt-6 w-full py-4 px-6 font-black text-sm group"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    <span>{authState === 'login' ? 'Signing In…' : 'Creating Account…'}</span>
                  </>
                ) : (
                  <>
                    <span>{authState === 'login' ? 'Log In' : 'Create Free Account'}</span>
                    <ArrowRight size={18} className="sf-dither-arrow" />
                  </>
                )}
              </button>

              <div className="relative flex items-center py-4">
                <div className="flex-grow border-t border-slate-200 dark:border-white/10"></div>
                <span className="flex-shrink-0 mx-4 text-slate-500 dark:text-gray-400 text-xs font-bold uppercase tracking-widest">Or</span>
                <div className="flex-grow border-t border-slate-200 dark:border-white/10"></div>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="sf-dither-btn sf-dither-glass w-full py-3.5 px-5 font-bold text-sm gap-3"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <span className="text-sm">Continue with Google</span>
              </button>
            </form>
          )}

          {authState !== 'forgot_password' && (
            <div className="mt-8 text-center bg-slate-50 dark:bg-white/[0.02] -mx-8 sm:-mx-10 -mb-8 sm:-mb-10 p-6 border-t border-slate-200 dark:border-white/5 rounded-b-[2rem]">
              <p className="text-sm text-slate-600 dark:text-gray-400">
                {authState === 'login' ? 'New to StacFund?' : 'Already have an account?'}
                <button
                  type="button"
                  onClick={() => {
                    setAuthState(authState === 'login' ? 'signup' : 'login');
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className="ml-2 text-slate-950 dark:text-white font-bold hover:text-violet-700 dark:hover:text-purple-400 transition-colors"
                >
                  {authState === 'login' ? 'Create Account' : 'Log In'}
                </button>
              </p>
            </div>
          )}
        </motion.div>

        <button
          type="button"
          onClick={onBack}
          className="mt-8 py-2 px-6 rounded-full font-black text-xs uppercase tracking-[0.2em] text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5 transition-colors"
        >
          Return Home
        </button>
        </div>
      </main>

      {/* Terms of Service & Privacy Policy Dialog */}
      {legalModal && (
        <div
          className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-slate-950/60 dark:bg-black/80 backdrop-blur-md"
          onClick={() => setLegalModal(null)}
        >
          <div
            ref={legalDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-legal-modal-title"
            tabIndex={-1}
            data-cosmic-scene="custom"
            className="sf-cosmic-card w-full max-w-lg max-h-[80vh] flex flex-col rounded-3xl bg-white dark:bg-[#0a0a1a] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <CosmicCardBackdrop variant="lunar-arc" intensity="subtle" scrim="top" phase={3} />
            <div className="p-6 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <h3 id="auth-legal-modal-title" className="text-lg font-black text-slate-950 dark:text-white">
                {legalModal === 'terms' ? 'StacFund Terms of Service' : 'StacFund Privacy Policy (POPIA)'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Close legal dialog"
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto custom-scrollbar space-y-4 text-xs text-slate-700 dark:text-gray-300 leading-relaxed">
              {legalModal === 'terms' ? (
                <>
                  <p>
                    StacFund provides South African SMME funding discovery, compliance tracking, and AI-assisted document preparation tools. StacFund is not a bank, registered credit provider, or government funding agency, and does not guarantee funding approval.
                  </p>
                  <p>
                    You remain responsible for reviewing all AI-drafted business plans, proposals, pitch decks, and financial projections for factual accuracy before submitting them to any funder (including NYDA, SEFA, IDC, NEF, or commercial institutions).
                  </p>
                  <p>
                    Paid subscriptions (Orbital and Constellation) are billed in South African Rand (ZAR) via Paystack. You may cancel or downgrade to Cadet at any time from your Profile Subscription settings.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    StacFund processes your business profile, director information, and uploaded compliance documents strictly to deliver funding matching, readiness scoring, and document generation in alignment with South Africa&apos;s Protection of Personal Information Act (POPIA).
                  </p>
                  <p>
                    Your uploaded vault documents and saved drafts are scoped privately to your authenticated account. Payment card details are handled directly by Paystack and are never stored on StacFund servers.
                  </p>
                  <p>
                    You may delete uploaded documents, funding needs, or saved drafts from your account at any time.
                  </p>
                </>
              )}
            </div>
            <div className="p-5 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
              <a
                href={legalModal === 'terms' ? '/terms' : '/privacy'}
                onClick={(e) => {
                  if (onOpenLegal && legalModal) {
                    e.preventDefault();
                    const target = legalModal;
                    setLegalModal(null);
                    onOpenLegal(target);
                  }
                }}
                className="text-xs font-semibold text-violet-700 dark:text-purple-400 hover:text-violet-900 dark:hover:text-purple-300 underline"
              >
                Open full page
              </a>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase tracking-wider transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Auth;
