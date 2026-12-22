
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { showToast } from '../components/FeedbackProvider';

// In browser environments inside iframes, using window.location.host as authDomain
// combined with the /__/auth server proxy eliminates cross-origin iframe storage blocks
// that cause FirebaseError: auth/network-request-failed
const effectiveAuthDomain =
  typeof window !== 'undefined' && window.location?.host
    ? window.location.host
    : firebaseConfig.authDomain;

const clientConfig = {
  ...firebaseConfig,
  authDomain: effectiveAuthDomain,
};

// Initialize Firebase using a singleton pattern
const app = getApps().length > 0 ? getApp() : initializeApp(clientConfig);

const auth = getAuth(app);

// Force long-polling only inside embedded iframes (where duplex WebChannel streams can time out).
// In top-level browsers and installed PWAs, let Firestore use fast default streaming with auto-detect fallback.
const isEmbeddedIframe = (() => {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

const db = (() => {
  try {
    return initializeFirestore(
      app,
      isEmbeddedIframe
        ? { experimentalForceLongPolling: true }
        : { experimentalAutoDetectLongPolling: true },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
})();

export function isFirebaseServiceUnavailable(error: unknown): boolean {
  if (!error) return false;
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  const code = String((error as { code?: string })?.code || '').toLowerCase();
  return (
    msg.includes('consumer_suspended') ||
    msg.includes('has been suspended') ||
    msg.includes('permission-denied-on-the-service') ||
    msg.includes('the client is offline') ||
    msg.includes('offline') ||
    msg.includes('unavailable') ||
    msg.includes('network-request-failed') ||
    code.includes('unavailable') ||
    code.includes('permission-denied-on-the-service') ||
    code.includes('network-request-failed')
  );
}

// Validate connection to Firestore on initial boot
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (isFirebaseServiceUnavailable(error)) {
      console.warn("Firestore operating in resilient local-first mode:", error instanceof Error ? error.message : String(error));
    }
  }
}
testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

let lastFirestoreErrorToastAt = 0;
let lastFirestoreErrorMessage = '';

function defaultFirestoreUserMessage(operationType: OperationType, unavailable: boolean): string {
  if (unavailable) {
    switch (operationType) {
      case OperationType.CREATE:
      case OperationType.UPDATE:
      case OperationType.WRITE:
        return "You're offline or the database is temporarily unreachable. Your changes could not be saved — check your connection and try again.";
      case OperationType.DELETE:
        return "You're offline or the database is temporarily unreachable. That item could not be deleted — please try again.";
      default:
        return "You're offline or the database is temporarily unreachable. Some live data may be out of date.";
    }
  }
  switch (operationType) {
    case OperationType.CREATE:
    case OperationType.UPDATE:
    case OperationType.WRITE:
      return 'We could not save your changes. Please check your connection and try again.';
    case OperationType.DELETE:
      return 'We could not delete that item. Please try again.';
    default:
      return 'We had trouble loading your data. Please refresh or try again.';
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  userContext?: string
) {
  const unavailable = isFirebaseServiceUnavailable(error);
  const baseMessage = userContext
    ? `${userContext} ${unavailable ? 'Check your internet connection and try again.' : 'Please try again.'}`
    : defaultFirestoreUserMessage(operationType, unavailable);

  const now = Date.now();
  const isDuplicateBurst =
    baseMessage === lastFirestoreErrorMessage && now - lastFirestoreErrorToastAt < 4000;
  if (!isDuplicateBurst) {
    lastFirestoreErrorToastAt = now;
    lastFirestoreErrorMessage = baseMessage;
    showToast(baseMessage, unavailable ? 'warning' : 'error');
  }

  if (unavailable) {
    console.warn(`[Firestore Local-First Fallback] (${operationType} ${path || ''}):`, error instanceof Error ? error.message : String(error));
    return;
  }
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.warn('Firestore Operation Warning: ', JSON.stringify(errInfo));
}

// Helper to check if config is technically present (allows UI to render)
export const isConfigured = () => {
  return true; 
};

// Helper to check if the keys are actually valid (prevents network calls that would hang)
export const hasValidFirebaseConfig = () => {
  return firebaseConfig.apiKey && firebaseConfig.apiKey !== "AIzaSyD-YOUR-REAL-API-KEY-HERE";
}

export { app, auth, db };
export default app;