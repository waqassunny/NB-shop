import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { User } from 'firebase/auth';
import {
  AccountType,
  BookOrder,
  BulkQuotation,
  ContactInquiry,
  UserProfile,
  VALIDATION_LIMITS,
} from '../types/books';

const AUTH_SESSION_FLAG_KEY = 'nbs_auth_active';

interface RegistrationInput {
  displayName: string;
  accountType: AccountType;
  institutionName?: string;
  phone?: string;
}

interface FirebaseModules {
  fb: typeof import('../lib/firebase');
  authMod: typeof import('firebase/auth');
  fsMod: typeof import('firebase/firestore');
}

let cachedModulesPromise: Promise<FirebaseModules> | null = null;

function loadFirebaseModules(): Promise<FirebaseModules> {
  if (!cachedModulesPromise) {
    cachedModulesPromise = Promise.all([
      import('../lib/firebase'),
      import('firebase/auth'),
      import('firebase/firestore'),
    ]).then(([fb, authMod, fsMod]) => ({ fb, authMod, fsMod }));
  }
  return cachedModulesPromise;
}

function getTimestampMillis(ts: unknown): number {
  if (!ts || typeof ts !== 'object') return 0;
  const maybe = ts as { toMillis?: () => number; seconds?: number };
  if (typeof maybe.toMillis === 'function') return maybe.toMillis();
  if (typeof maybe.seconds === 'number') return maybe.seconds * 1000;
  return 0;
}

function setAuthSessionFlag(active: boolean) {
  try {
    if (active) {
      localStorage.setItem(AUTH_SESSION_FLAG_KEY, '1');
    } else {
      localStorage.removeItem(AUTH_SESSION_FLAG_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

function shouldAutoHydrateAuth(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location.hash.toLowerCase() === '#admin-dashboard') return true;
  try {
    return localStorage.getItem(AUTH_SESSION_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
  userProfile: UserProfile | null;
  profileLoading: boolean;
  isAdmin: boolean;
  needsRegistration: boolean;
  authError: string | null;
  signingIn: boolean;
  clearAuthError: () => void;
  adminOrders: BookOrder[];
  adminQuotes: BulkQuotation[];
  adminInquiries: ContactInquiry[];
  pendingOrdersCount: number;
  pendingQuotesCount: number;
  newInquiriesCount: number;
  totalPendingAdminCount: number;
  adminAlertMessage: string | null;
  dismissAdminAlert: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  saveUserProfile: (input: RegistrationInput) => Promise<UserProfile>;
  dismissRegistrationPrompt: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(true);
  const [firebaseInitialized, setFirebaseInitialized] = useState(false);
  const [adminEmail, setAdminEmail] = useState('naimalenterprices2026@gmail.com');
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [needsRegistration, setNeedsRegistration] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [adminOrders, setAdminOrders] = useState<BookOrder[]>([]);
  const [adminQuotes, setAdminQuotes] = useState<BulkQuotation[]>([]);
  const [adminInquiries, setAdminInquiries] = useState<ContactInquiry[]>([]);
  const [adminAlertMessage, setAdminAlertMessage] = useState<string | null>(null);

  const initialOrdersLoadedRef = useRef(false);
  const authUnsubRef = useRef<(() => void) | null>(null);
  const initInFlightRef = useRef<Promise<FirebaseModules> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (authUnsubRef.current) {
        authUnsubRef.current();
        authUnsubRef.current = null;
      }
    };
  }, []);

  const ensureFirebaseReady = useCallback(async (): Promise<FirebaseModules> => {
    if (initInFlightRef.current) {
      return initInFlightRef.current;
    }

    const promise = (async () => {
      const mods = await loadFirebaseModules();
      if (!mountedRef.current) return mods;

      setAdminEmail(mods.fb.ADMIN_EMAIL);

      if (!authUnsubRef.current) {
        authUnsubRef.current = mods.authMod.onAuthStateChanged(
          mods.fb.auth,
          async (firebaseUser) => {
            if (!mountedRef.current) return;
            setUser(firebaseUser);
            setAuthReady(true);

            if (!firebaseUser) {
              setAuthSessionFlag(false);
              setUserProfile(null);
              setNeedsRegistration(false);
              setAdminOrders([]);
              setAdminQuotes([]);
              setAdminInquiries([]);
              setAdminAlertMessage(null);
              initialOrdersLoadedRef.current = false;
              return;
            }

            setAuthSessionFlag(true);
            setProfileLoading(true);
            const userPath = `users/${firebaseUser.uid}`;
            try {
              const snap = await mods.fsMod.getDoc(
                mods.fsMod.doc(mods.fb.db, 'users', firebaseUser.uid)
              );
              if (!mountedRef.current) return;
              if (snap.exists()) {
                setUserProfile(snap.data() as UserProfile);
                setNeedsRegistration(false);
              } else {
                setUserProfile(null);
                setNeedsRegistration(true);
              }
            } catch (err) {
              console.error('Error loading user profile:', err);
              if (!mountedRef.current) return;
              setUserProfile(null);
              setNeedsRegistration(false);
              if (
                err instanceof Error &&
                err.message.includes('Missing or insufficient permissions')
              ) {
                try {
                  mods.fb.handleFirestoreError(err, mods.fb.OperationType.GET, userPath);
                } catch (formatted) {
                  setAuthError(
                    formatted instanceof Error ? formatted.message : 'Profile load failed'
                  );
                }
              }
            } finally {
              if (mountedRef.current) {
                setProfileLoading(false);
              }
            }
          }
        );
      }

      setFirebaseInitialized(true);
      return mods;
    })();

    initInFlightRef.current = promise;
    return promise;
  }, []);

  // Only load Firebase automatically for returning signed-in sessions or the Admin route
  useEffect(() => {
    if (shouldAutoHydrateAuth()) {
      setAuthReady(false);
      void ensureFirebaseReady();
      return;
    }

    const onHashChange = () => {
      if (window.location.hash.toLowerCase() === '#admin-dashboard') {
        void ensureFirebaseReady();
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [ensureFirebaseReady]);

  const isAdmin =
    Boolean(user?.emailVerified) &&
    (user?.email === adminEmail || userProfile?.role === 'admin');

  // Real-time admin listeners for instant on-screen order/quote/inquiry intimation
  useEffect(() => {
    if (!firebaseInitialized || !authReady || !user || !isAdmin) {
      setAdminOrders([]);
      setAdminQuotes([]);
      setAdminInquiries([]);
      return;
    }

    let cancelled = false;
    let unsubOrders: (() => void) | null = null;
    let unsubQuotes: (() => void) | null = null;
    let unsubInquiries: (() => void) | null = null;

    initialOrdersLoadedRef.current = false;

    void loadFirebaseModules().then(({ fb, fsMod }) => {
      if (cancelled) return;

      unsubOrders = fsMod.onSnapshot(
        fsMod.query(fsMod.collection(fb.db, 'orders'), fsMod.limit(50)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as BookOrder)
            .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));

          setAdminOrders(list);

          if (!initialOrdersLoadedRef.current) {
            initialOrdersLoadedRef.current = true;
            const pending = list.filter((o) => o.status === 'pending');
            if (pending.length > 0) {
              setAdminAlertMessage(
                `You have ${pending.length} pending customer ${
                  pending.length === 1 ? 'order' : 'orders'
                } waiting in Fulfillment Desk.`
              );
            }
          } else {
            const addedOrders = snap
              .docChanges()
              .filter((c) => c.type === 'added')
              .map((c) => c.doc.data() as BookOrder);
            if (addedOrders.length > 0) {
              const newest = addedOrders[0];
              setAdminAlertMessage(
                `New Order Received: ${newest.customerName} (Rs. ${newest.totalAmount.toLocaleString()})`
              );
            }
          }
        },
        (err) => {
          console.error('Admin orders listener error:', err);
        }
      );

      unsubQuotes = fsMod.onSnapshot(
        fsMod.query(fsMod.collection(fb.db, 'bulkQuotes'), fsMod.limit(50)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as BulkQuotation)
            .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
          setAdminQuotes(list);
        },
        (err) => {
          console.error('Admin quotes listener error:', err);
        }
      );

      unsubInquiries = fsMod.onSnapshot(
        fsMod.query(fsMod.collection(fb.db, 'contactInquiries'), fsMod.limit(50)),
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as ContactInquiry)
            .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
          setAdminInquiries(list);
        },
        (err) => {
          console.error('Admin inquiries listener error:', err);
        }
      );
    });

    return () => {
      cancelled = true;
      unsubOrders?.();
      unsubQuotes?.();
      unsubInquiries?.();
    };
  }, [firebaseInitialized, authReady, user, isAdmin]);

  const pendingOrdersCount = useMemo(
    () => adminOrders.filter((o) => o.status === 'pending').length,
    [adminOrders]
  );
  const pendingQuotesCount = useMemo(
    () => adminQuotes.filter((q) => q.status === 'submitted').length,
    [adminQuotes]
  );
  const newInquiriesCount = useMemo(
    () => adminInquiries.filter((i) => i.status === 'new').length,
    [adminInquiries]
  );
  const totalPendingAdminCount = pendingOrdersCount + pendingQuotesCount + newInquiriesCount;

  const signInWithGoogle = async (): Promise<User | null> => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const { fb, authMod } = await ensureFirebaseReady();
      const credential = await authMod.signInWithPopup(fb.auth, fb.googleProvider);
      setAuthSessionFlag(true);
      return credential.user;
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const rawMsg = err instanceof Error ? err.message : 'Unable to sign in with Google.';

      if (code === 'auth/popup-closed-by-user' || rawMsg.includes('popup-closed-by-user')) {
        return null;
      }
      if (code === 'auth/cancelled-popup-request') {
        return null;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the Google Sign-In popup. Please allow popups for this site and click "Continue with Google Sign-In" again.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          'This website domain is not yet authorized for Google Sign-In in Firebase Console (Authentication → Settings → Authorized domains). Please add this domain and try again.'
        );
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Google Sign-In is currently disabled in Firebase Console. Please enable the Google sign-in provider and retry.'
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError(
          'Network error while connecting to Google Sign-In. Please check your internet connection and try again.'
        );
      } else {
        setAuthError(rawMsg);
      }
      return null;
    } finally {
      setSigningIn(false);
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    const { fb, authMod } = await ensureFirebaseReady();
    await authMod.signOut(fb.auth);
    setAuthSessionFlag(false);
    setUserProfile(null);
    setNeedsRegistration(false);
    setAdminOrders([]);
    setAdminQuotes([]);
    setAdminInquiries([]);
    setAdminAlertMessage(null);
  };

  const saveUserProfile = async (input: RegistrationInput): Promise<UserProfile> => {
    const { fb, fsMod } = await ensureFirebaseReady();
    if (!fb.auth.currentUser) {
      throw new Error('You must be signed in with Google to save your registration.');
    }
    const uid = fb.auth.currentUser.uid;
    const email = (fb.auth.currentUser.email || '').trim().slice(0, VALIDATION_LIMITS.EMAIL_MAX);
    const displayName = input.displayName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX);
    const institutionName = input.institutionName
      ?.trim()
      .slice(0, VALIDATION_LIMITS.INSTITUTION_MAX);
    const phone = input.phone?.trim().slice(0, VALIDATION_LIMITS.PHONE_MAX);

    if (displayName.length < 1) {
      throw new Error('Please enter your full name.');
    }

    const userRef = fsMod.doc(fb.db, 'users', uid);
    const path = `users/${uid}`;

    try {
      const existingSnap = await fsMod.getDoc(userRef);
      if (existingSnap.exists()) {
        const updatePayload: Record<string, unknown> = {
          displayName,
          accountType: input.accountType,
          updatedAt: fsMod.serverTimestamp(),
        };
        if (institutionName) {
          updatePayload.institutionName = institutionName;
        }
        if (phone) {
          updatePayload.phone = phone;
        }
        await fsMod.updateDoc(userRef, updatePayload);
        const updatedProfile: UserProfile = {
          ...(existingSnap.data() as UserProfile),
          displayName,
          accountType: input.accountType,
          ...(institutionName ? { institutionName } : {}),
          ...(phone ? { phone } : {}),
        };
        setUserProfile(updatedProfile);
        setNeedsRegistration(false);
        return updatedProfile;
      } else {
        const newProfile: Record<string, unknown> = {
          uid,
          displayName,
          email,
          accountType: input.accountType,
          role: 'customer',
          createdAt: fsMod.serverTimestamp(),
          updatedAt: fsMod.serverTimestamp(),
        };
        if (institutionName) {
          newProfile.institutionName = institutionName;
        }
        if (phone) {
          newProfile.phone = phone;
        }
        await fsMod.setDoc(userRef, newProfile);
        const savedProfile: UserProfile = {
          uid,
          displayName,
          email,
          accountType: input.accountType,
          role: 'customer',
          ...(institutionName ? { institutionName } : {}),
          ...(phone ? { phone } : {}),
        };
        setUserProfile(savedProfile);
        setNeedsRegistration(false);
        return savedProfile;
      }
    } catch (err) {
      fb.handleFirestoreError(err, fb.OperationType.WRITE, path);
      throw err;
    }
  };

  return (
    <FirebaseContext.Provider
      value={{
        authReady,
        user,
        userProfile,
        profileLoading,
        isAdmin,
        needsRegistration,
        authError,
        signingIn,
        clearAuthError: () => setAuthError(null),
        adminOrders,
        adminQuotes,
        adminInquiries,
        pendingOrdersCount,
        pendingQuotesCount,
        newInquiriesCount,
        totalPendingAdminCount,
        adminAlertMessage,
        dismissAdminAlert: () => setAdminAlertMessage(null),
        signInWithGoogle,
        signOutUser,
        saveUserProfile,
        dismissRegistrationPrompt: () => setNeedsRegistration(false),
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
