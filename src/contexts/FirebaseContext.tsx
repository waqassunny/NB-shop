import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';
import {
  AccountType,
  BookOrder,
  BulkQuotation,
  ContactInquiry,
  UserProfile,
  VALIDATION_LIMITS,
} from '../types/books';

interface RegistrationInput {
  displayName: string;
  accountType: AccountType;
  institutionName?: string;
  phone?: string;
}

function getTimestampMillis(ts: unknown): number {
  if (!ts || typeof ts !== 'object') return 0;
  const maybe = ts as { toMillis?: () => number; seconds?: number };
  if (typeof maybe.toMillis === 'function') return maybe.toMillis();
  if (typeof maybe.seconds === 'number') return maybe.seconds * 1000;
  return 0;
}

interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
  userProfile: UserProfile | null;
  profileLoading: boolean;
  isAdmin: boolean;
  needsRegistration: boolean;
  authError: string | null;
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
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [needsRegistration, setNeedsRegistration] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [adminOrders, setAdminOrders] = useState<BookOrder[]>([]);
  const [adminQuotes, setAdminQuotes] = useState<BulkQuotation[]>([]);
  const [adminInquiries, setAdminInquiries] = useState<ContactInquiry[]>([]);
  const [adminAlertMessage, setAdminAlertMessage] = useState<string | null>(null);
  const initialOrdersLoadedRef = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        setUserProfile(null);
        setNeedsRegistration(false);
        setAdminOrders([]);
        setAdminQuotes([]);
        setAdminInquiries([]);
        setAdminAlertMessage(null);
        initialOrdersLoadedRef.current = false;
        return;
      }

      setProfileLoading(true);
      const userPath = `users/${firebaseUser.uid}`;
      try {
        const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
          setNeedsRegistration(false);
        } else {
          setUserProfile(null);
          setNeedsRegistration(true);
        }
      } catch (err) {
        console.error('Error loading user profile:', err);
        setUserProfile(null);
        setNeedsRegistration(false);
        if (err instanceof Error && err.message.includes('Missing or insufficient permissions')) {
          try {
            handleFirestoreError(err, OperationType.GET, userPath);
          } catch (formatted) {
            setAuthError(formatted instanceof Error ? formatted.message : 'Profile load failed');
          }
        }
      } finally {
        setProfileLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const isAdmin =
    Boolean(user?.emailVerified) &&
    (user?.email === ADMIN_EMAIL || userProfile?.role === 'admin');

  // Real-time admin listeners for instant on-screen order/quote/inquiry intimation
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setAdminOrders([]);
      setAdminQuotes([]);
      setAdminInquiries([]);
      return;
    }

    initialOrdersLoadedRef.current = false;

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), limit(50)),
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

    const unsubQuotes = onSnapshot(
      query(collection(db, 'bulkQuotes'), limit(50)),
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

    const unsubInquiries = onSnapshot(
      query(collection(db, 'contactInquiries'), limit(50)),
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

    return () => {
      unsubOrders();
      unsubQuotes();
      unsubInquiries();
    };
  }, [authReady, user, isAdmin]);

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
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      return credential.user;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
      return null;
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    await signOut(auth);
    setUserProfile(null);
    setNeedsRegistration(false);
    setAdminOrders([]);
    setAdminQuotes([]);
    setAdminInquiries([]);
    setAdminAlertMessage(null);
  };

  const saveUserProfile = async (input: RegistrationInput): Promise<UserProfile> => {
    if (!auth.currentUser) {
      throw new Error('You must be signed in with Google to save your registration.');
    }
    const uid = auth.currentUser.uid;
    const email = (auth.currentUser.email || '').trim().slice(0, VALIDATION_LIMITS.EMAIL_MAX);
    const displayName = input.displayName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX);
    const institutionName = input.institutionName?.trim().slice(0, VALIDATION_LIMITS.INSTITUTION_MAX);
    const phone = input.phone?.trim().slice(0, VALIDATION_LIMITS.PHONE_MAX);

    if (displayName.length < 1) {
      throw new Error('Please enter your full name.');
    }

    const userRef = doc(db, 'users', uid);
    const path = `users/${uid}`;

    try {
      const existingSnap = await getDoc(userRef);
      if (existingSnap.exists()) {
        const updatePayload: Record<string, unknown> = {
          displayName,
          accountType: input.accountType,
          updatedAt: serverTimestamp(),
        };
        if (institutionName) {
          updatePayload.institutionName = institutionName;
        }
        if (phone) {
          updatePayload.phone = phone;
        }
        await updateDoc(userRef, updatePayload);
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
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (institutionName) {
          newProfile.institutionName = institutionName;
        }
        if (phone) {
          newProfile.phone = phone;
        }
        await setDoc(userRef, newProfile);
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
      handleFirestoreError(err, OperationType.WRITE, path);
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
