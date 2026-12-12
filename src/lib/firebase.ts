import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  disableNetwork,
  doc,
  enableNetwork,
  Firestore,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  setLogLevel,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const BOOTSTRAP_ADMIN_EMAIL = 'tkokula8@gmail.com';

export const app = initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  const isBrowser = typeof window !== 'undefined';
  const canUseIndexedDb = isBrowser && typeof window.indexedDB !== 'undefined';
  if (isBrowser) {
    // Suppress noisy internal OnlineStateTracker console.error logs during transient
    // offline-first reconnects; real operation/permission errors are still logged and
    // thrown via handleFirestoreError() with structured FirestoreErrorInfo.
    setLogLevel('silent');
  }
  // Force short-lived long-polling in browsers to bypass buffering proxies and sandboxed
  // iframe WebChannel stream drops ([code=unavailable]: The operation could not be completed).
  const transportSettings = isBrowser
    ? {
        experimentalForceLongPolling: true,
        experimentalLongPollingOptions: { timeoutSeconds: 20 },
      }
    : {};

  if (canUseIndexedDb) {
    try {
      return initializeFirestore(
        app,
        {
          ...transportSettings,
          localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
        },
        firebaseConfig.firestoreDatabaseId
      );
    } catch {
      // Fall through to memory cache if persistent multi-tab IndexedDB is restricted
    }
  }

  try {
    return initializeFirestore(
      app,
      {
        ...transportSettings,
        localCache: memoryLocalCache(),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    // Fallback if Firestore was already initialized on this app instance
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);

export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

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
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export function isBootstrapAdminUser(
  email: string | null | undefined,
  emailVerified: boolean | undefined
): boolean {
  return Boolean(
    email &&
      email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL &&
      emailVerified === true
  );
}

export function isFirestoreOfflineError(error: unknown): boolean {
  const code = (error as { code?: string })?.code ?? '';
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return (
    code === 'unavailable' ||
    msg.includes('the client is offline') ||
    msg.includes('client is offline') ||
    msg.includes('Could not reach Cloud Firestore backend')
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function handleFirestoreSnapshotError(
  error: unknown,
  path: string | null
): void {
  if (isFirestoreOfflineError(error)) {
    return;
  }
  handleFirestoreError(error, OperationType.LIST, path);
}

export async function testFirestoreConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn(
        'Cloud Firestore is temporarily unreachable; operating in offline-first IndexedDB mode.'
      );
      return false;
    }
    // Permission-denied or not-found confirms Firestore server is reachable.
    return true;
  }
}

if (typeof window !== 'undefined' && typeof navigator !== 'undefined') {
  if (navigator.onLine === false) {
    void disableNetwork(db).catch(() => {});
  } else {
    void testFirestoreConnection();
  }

  window.addEventListener('offline', () => {
    void disableNetwork(db).catch(() => {});
  });
  window.addEventListener('online', () => {
    void enableNetwork(db)
      .then(() => testFirestoreConnection())
      .catch(() => {});
  });
}
