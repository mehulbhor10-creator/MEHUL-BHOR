import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  increment,
  query,
  where,
  limit,
  onSnapshot
} from 'firebase/firestore';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  setPersistence,
  browserSessionPersistence
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { Flat, NewFlatInput, SubscriptionPlan, UpiPaymentDetails, User, UserSubscription } from '../types';
import { MOCK_FLATS } from '../data/mockFlats';

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Specify the custom database ID if specified in config, else default
export const db = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

export const auth = getAuth(app);

// Keep Firebase Auth strictly session-scoped so opening the app never auto-logs in a previous user
setPersistence(auth, browserSessionPersistence).catch((err) => {
  console.warn('Firebase Auth session persistence note:', err);
});

// Verify Firestore connection on boot
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export async function logoutFirebase(): Promise<void> {
  try {
    await signOut(auth);
  } catch (err) {
    console.warn('Firebase signOut note:', err);
  }
}

// Seed initial mock flats into Firestore if empty
export async function seedInitialFlatsIfEmpty(): Promise<Flat[]> {
  try {
    const flatsCol = collection(db, 'flats');
    const snapshot = await getDocs(query(flatsCol, limit(100)));

    if (snapshot.empty) {
      const seededFlats: Flat[] = [];
      for (const flat of MOCK_FLATS) {
        const docRef = doc(flatsCol, flat.id);
        await setDoc(docRef, {
          ...flat,
          createdAt: new Date().toISOString()
        });
        seededFlats.push(flat);
      }
      return seededFlats;
    } else {
      return snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ...data
        } as Flat;
      });
    }
  } catch (err) {
    console.error('Error seeding/fetching flats from Firestore:', err);
    return MOCK_FLATS;
  }
}

// Add a new flat to Firestore database
export async function addFlatToDatabase(newFlat: NewFlatInput, currentUser?: User | null): Promise<Flat> {
  const isMemberActive = Boolean(currentUser?.role === 'owner' && currentUser?.subscription?.isActive);
  const memberTier = isMemberActive
    ? (currentUser?.subscription?.plan === 'elite' ? 'elite' : 'pro')
    : undefined;
  const initialViews = isMemberActive
    ? (memberTier === 'elite' ? 2850 : 1450)
    : 45;

  const flatData: Omit<Flat, 'id'> = {
    title: newFlat.title,
    city: newFlat.city,
    neighborhood: newFlat.neighborhood,
    fullAddress: newFlat.fullAddress,
    pricePerMonth: Number(newFlat.pricePerMonth),
    securityDeposit: Number(newFlat.securityDeposit),
    maintenanceFee: Number(newFlat.maintenanceFee),
    bedrooms: Number(newFlat.bedrooms),
    bathrooms: Number(newFlat.bathrooms),
    areaSqFt: Number(newFlat.areaSqFt),
    propertyType: newFlat.propertyType,
    amenities: newFlat.amenities,
    images: newFlat.images.length > 0 ? newFlat.images : ['https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80'],
    rating: 5.0,
    reviewsCount: 1,
    description: newFlat.description,
    host: {
      name: newFlat.ownerName || currentUser?.name || 'Aashiyana Host',
      phone: newFlat.ownerPhone || currentUser?.phone || '+91 98765 43210',
      email: newFlat.ownerEmail || currentUser?.email || 'owner@aashiyana.in',
      avatar: currentUser?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
      isSuperhost: memberTier === 'elite',
      isMember: isMemberActive
    },
    availableFrom: newFlat.availableFrom || new Date().toISOString().split('T')[0],
    floor: newFlat.floor || '1st Floor',
    isFeatured: isMemberActive || true,
    isMemberListing: isMemberActive,
    ...(memberTier ? { memberTier } : {}),
    viewsCount: initialViews,
    ...(currentUser?.id ? { ownerId: currentUser.id } : {})
  };

  try {
    const docRef = await addDoc(collection(db, 'flats'), {
      ...flatData,
      createdAt: new Date().toISOString()
    });
    return {
      id: docRef.id,
      ...flatData
    };
  } catch (err) {
    console.error('Failed to add flat to Firestore:', err);
    return {
      id: `flat-db-${Date.now()}`,
      ...flatData
    };
  }
}

// Delete flat listing from Firestore database
export async function deleteFlatFromDatabase(flatId: string): Promise<boolean> {
  try {
    const flatDocRef = doc(db, 'flats', flatId);
    await deleteDoc(flatDocRef);
    return true;
  } catch (err) {
    console.error('Failed to delete flat from Firestore:', err);
    return false;
  }
}

// Increment flat views count when opened
export async function incrementFlatViews(flatId: string): Promise<void> {
  try {
    const flatDocRef = doc(db, 'flats', flatId);
    await updateDoc(flatDocRef, {
      viewsCount: increment(1)
    });
  } catch (err) {
    // Ignore if flat is local-only or offline
  }
}

// Subscribe to real-time flats list from Firestore (read-only inside onSnapshot)
export function subscribeToFlats(onUpdate: (flats: Flat[]) => void) {
  const flatsQuery = query(collection(db, 'flats'), limit(100));
  return onSnapshot(flatsQuery, (snapshot) => {
    if (!snapshot.empty) {
      const items: Flat[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Omit<Flat, 'id'>;
        const mockFallback = MOCK_FLATS.find((m) => m.id === docSnap.id);
        return {
          id: docSnap.id,
          ...data,
          viewsCount: data.viewsCount ?? mockFallback?.viewsCount ?? 180,
          isMemberListing: data.isMemberListing ?? mockFallback?.isMemberListing ?? false,
          memberTier: data.memberTier ?? mockFallback?.memberTier,
          host: {
            ...data.host,
            isMember: data.host?.isMember ?? mockFallback?.host?.isMember ?? false
          }
        } as Flat;
      });
      const existingIds = new Set(items.map((f) => f.id));
      const missingMockFlats = MOCK_FLATS.filter((f) => !existingIds.has(f.id));
      onUpdate([...items, ...missingMockFlats]);
    } else {
      onUpdate(MOCK_FLATS);
    }
  }, (err) => {
    console.error('Firestore flats snapshot listener error:', err);
  });
}

// Save or sync user profile to Firestore
export async function syncUserProfile(user: User): Promise<void> {
  try {
    const userDocRef = doc(db, 'users', user.id);
    await setDoc(userDocRef, {
      ...user,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    console.error('Failed to sync user profile:', err);
  }
}

// Fetch user profile from Firestore if existing
export async function fetchUserProfile(userId: string): Promise<User | null> {
  try {
    const userDocRef = doc(db, 'users', userId);
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      return snap.data() as User;
    }
    return null;
  } catch (err) {
    console.error('Failed to fetch user profile:', err);
    return null;
  }
}

export const MERCHANT_UPI_ID = 'mehulbhor10@okicici';
export const MERCHANT_UPI_NAME = 'Aashiyana Rentals';

export const SUBSCRIPTION_PLAN_PRICES: Record<SubscriptionPlan, number> = {
  free: 0,
  pro: 499,
  elite: 999
};

export const PRIME_MEMBER_BENEFITS: string[] = [
  'Top #1 Front Page Placement — your flats appear first in search & browse',
  'Gold Prime Member & Highly Viewed badges on all your listings',
  'Up to +3,200 instant visibility & tenant reach boost',
  'Verified Member & Superhost Owner trust tags for faster tenant calls'
];

export function getUpiDeepLink(amount: number, planName: string): string {
  const note = `Aashiyana ${planName} Membership`;
  return `upi://pay?pa=${encodeURIComponent(MERCHANT_UPI_ID)}&pn=${encodeURIComponent(MERCHANT_UPI_NAME)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;
}

export function isValidUtr(utr: string): boolean {
  const cleaned = (utr || '').replace(/[^a-zA-Z0-9]/g, '');
  return cleaned.length >= 6;
}

// Update owner subscription & promote/unpromote their flats
export function buildSubscriptionObject(
  plan: SubscriptionPlan,
  paymentDetails?: Partial<UpiPaymentDetails>
): UserSubscription {
  const now = new Date();
  const expires = new Date(now);
  expires.setDate(expires.getDate() + 30);

  if (plan === 'pro') {
    return {
      isActive: true,
      plan: 'pro',
      planName: 'Member Pro',
      activatedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      amountPaid: paymentDetails?.amountPaid ?? SUBSCRIPTION_PLAN_PRICES.pro,
      upiId: paymentDetails?.upiId || MERCHANT_UPI_ID,
      transactionId: paymentDetails?.transactionId?.trim() || undefined,
      paymentMethod: 'upi',
      paymentStatus: 'paid'
    };
  }
  if (plan === 'elite') {
    return {
      isActive: true,
      plan: 'elite',
      planName: 'Prime Elite',
      activatedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      amountPaid: paymentDetails?.amountPaid ?? SUBSCRIPTION_PLAN_PRICES.elite,
      upiId: paymentDetails?.upiId || MERCHANT_UPI_ID,
      transactionId: paymentDetails?.transactionId?.trim() || undefined,
      paymentMethod: 'upi',
      paymentStatus: 'paid'
    };
  }
  return {
    isActive: false,
    plan: 'free',
    planName: 'Standard Free',
    amountPaid: 0,
    paymentMethod: 'free',
    paymentStatus: 'free'
  };
}

export async function updateOwnerSubscription(
  user: User,
  plan: SubscriptionPlan,
  allFlats: Flat[],
  paymentDetails?: Partial<UpiPaymentDetails>
): Promise<{ updatedUser: User; updatedFlats: Flat[] }> {
  const alreadyPaidSamePlan = Boolean(
    user.subscription?.isActive &&
    user.subscription.plan === plan &&
    user.subscription.paymentStatus === 'paid' &&
    user.subscription.transactionId
  );

  if (plan !== 'free' && !alreadyPaidSamePlan) {
    if (!paymentDetails?.transactionId || !isValidUtr(paymentDetails.transactionId)) {
      throw new Error(
        `Please complete UPI payment of ₹${SUBSCRIPTION_PLAN_PRICES[plan]} to ${MERCHANT_UPI_ID} and enter a valid UPI Transaction / UTR ID (minimum 6 characters).`
      );
    }
  }

  const subscription =
    alreadyPaidSamePlan && !paymentDetails?.transactionId
      ? user.subscription!
      : buildSubscriptionObject(plan, paymentDetails);

  const updatedUser: User = {
    ...user,
    subscription
  };

  // Persist user subscription in local accounts & Firestore
  const localAccounts = getLocalAccounts();
  const existingAccount = localAccounts[user.email.toLowerCase().trim()] || {};
  saveLocalAccount({
    ...existingAccount,
    ...updatedUser,
    phoneDigits: normalizeMobileNumber(updatedUser.phone || '')
  });
  await syncUserProfile(updatedUser);

  const isMember = subscription.isActive;
  const userEmailLower = user.email.toLowerCase().trim();
  const minViewsForPlan = plan === 'elite' ? 3200 : plan === 'pro' ? 1650 : 0;

  const updatedFlats = allFlats.map((flat) => {
    const isOwnersFlat =
      (flat.ownerId && flat.ownerId === user.id) ||
      flat.host.email.toLowerCase().trim() === userEmailLower;

    if (!isOwnersFlat) return flat;

    const currentViews = flat.viewsCount ?? 150;
    const boostedViews = isMember ? Math.max(currentViews, minViewsForPlan) : currentViews;

    const nextFlat: Flat = {
      ...flat,
      isFeatured: isMember ? true : flat.isFeatured,
      isMemberListing: isMember,
      memberTier: plan === 'free' ? undefined : plan,
      viewsCount: boostedViews,
      ownerId: flat.ownerId || user.id,
      host: {
        ...flat.host,
        isMember,
        isSuperhost: plan === 'elite' ? true : flat.host.isSuperhost
      }
    };

    // Sync update to Firestore
    const flatDocRef = doc(db, 'flats', flat.id);
    setDoc(
      flatDocRef,
      {
        isFeatured: nextFlat.isFeatured,
        isMemberListing: isMember,
        memberTier: plan === 'free' ? deleteField() : plan,
        viewsCount: boostedViews,
        ownerId: nextFlat.ownerId,
        host: nextFlat.host
      },
      { merge: true }
    ).catch((err) => {
      console.warn('Flat subscription sync note:', err);
    });

    return nextFlat;
  });

  return { updatedUser, updatedFlats };
}

// Send rent inquiry request to Firestore database
export async function submitRentInquiry(params: {
  flatId: string;
  tenantName: string;
  tenantEmail: string;
  tenantPhone: string;
  message: string;
}): Promise<boolean> {
  try {
    await addDoc(collection(db, 'rent_requests'), {
      ...params,
      status: 'pending',
      createdAt: new Date().toISOString()
    });
    return true;
  } catch (err) {
    console.error('Failed to submit rent inquiry:', err);
    return false;
  }
}

// Clean and validate 10-digit Indian mobile number
export function normalizeMobileNumber(raw: string): string {
  if (!raw) return '';
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

export function isValid10DigitMobile(phone: string): boolean {
  const digits = normalizeMobileNumber(phone);
  return digits.length === 10;
}

const LOCAL_ACCOUNTS_KEY = 'aashiyana_registered_accounts';

export function getLocalAccounts(): Record<string, any> {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    const accounts: Record<string, any> = raw ? JSON.parse(raw) : {};

    // Purge any legacy hardcoded seed entries so only real registered accounts remain
    let modified = false;
    for (const [key, acc] of Object.entries(accounts)) {
      if (acc && (acc.id === 'user-mehul-1' || acc.id === 'user-rohit-2')) {
        delete accounts[key];
        modified = true;
      }
    }
    if (modified) {
      localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
    }

    return accounts;
  } catch (e) {
    return {};
  }
}

export function saveLocalAccount(account: any) {
  try {
    const accounts = getLocalAccounts();
    if (account.email) {
      accounts[account.email.toLowerCase().trim()] = account;
    }
    const cleanDigits = account.phoneDigits || normalizeMobileNumber(account.phone || '');
    if (cleanDigits && cleanDigits.length === 10) {
      accounts[cleanDigits] = account;
    }
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch (e) {
    console.error('Failed to store account locally', e);
  }
}

// Sign Up with Email, 10-digit Phone and Password
export async function signUpWithEmail(params: {
  email: string;
  password: string;
  name: string;
  phone: string;
  role: 'tenant' | 'owner';
  plan?: SubscriptionPlan;
  paymentDetails?: Partial<UpiPaymentDetails>;
}): Promise<User> {
  const cleanEmail = params.email.toLowerCase().trim();
  const phoneDigits = normalizeMobileNumber(params.phone);

  // Strict 10-digit mobile verification
  if (phoneDigits.length !== 10) {
    throw new Error(
      `Mobile number must be exactly 10 digits. Currently entered: ${phoneDigits.length} digit${phoneDigits.length === 1 ? '' : 's'}.`
    );
  }

  // Check email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(cleanEmail)) {
    throw new Error('Please enter a valid email address (e.g. name@example.com).');
  }

  if (params.password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const chosenPlan: SubscriptionPlan =
    params.role === 'owner' && params.plan ? params.plan : 'free';

  if (params.role === 'owner' && chosenPlan !== 'free') {
    if (!params.paymentDetails?.transactionId || !isValidUtr(params.paymentDetails.transactionId)) {
      throw new Error(
        `To become a Prime Member during signup, please pay ₹${SUBSCRIPTION_PLAN_PRICES[chosenPlan]} to UPI ID ${MERCHANT_UPI_ID} and enter your valid UPI Transaction / UTR ID.`
      );
    }
  }

  const localAccounts = getLocalAccounts();
  const existingAccount = localAccounts[cleanEmail] || localAccounts[phoneDigits];
  let uid = existingAccount?.id || `usr-${Date.now()}`;

  try {
    const userCred = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
    uid = userCred.user.uid;
    if (userCred.user) {
      await updateProfile(userCred.user, { displayName: params.name });
    }
  } catch (err: any) {
    if (err.code === 'auth/email-already-in-use') {
      try {
        const loginCred = await signInWithEmailAndPassword(auth, cleanEmail, params.password);
        uid = loginCred.user.uid;
      } catch (loginErr) {
        console.warn('Firebase existing email login note:', loginErr);
      }
    } else {
      console.warn('Firebase Auth note:', err.message);
    }
  }

  const formattedPhone = `+91 ${phoneDigits}`;
  const initialSubscription =
    params.role === 'owner' && chosenPlan !== 'free'
      ? buildSubscriptionObject(chosenPlan, {
          ...params.paymentDetails,
          upiId: params.paymentDetails?.upiId || MERCHANT_UPI_ID,
          amountPaid: params.paymentDetails?.amountPaid ?? SUBSCRIPTION_PLAN_PRICES[chosenPlan]
        })
      : existingAccount?.subscription || buildSubscriptionObject('free');

  const newUser: User = {
    id: uid,
    name: params.name.trim(),
    email: cleanEmail,
    phone: formattedPhone,
    role: params.role,
    avatar: existingAccount?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
    subscription: initialSubscription
  };

  const accountRecord = {
    ...newUser,
    password: params.password,
    phoneDigits: phoneDigits,
    updatedAt: new Date().toISOString()
  };

  saveLocalAccount(accountRecord);
  await syncUserProfile(accountRecord);

  return newUser;
}

// Sign In with Email OR 10-digit Phone and Password
export async function signInWithEmail(params: {
  email: string; // Accepts email OR 10-digit mobile number
  password: string;
}): Promise<User> {
  const identifier = (params.email || '').trim();
  if (!identifier) {
    throw new Error('Please enter your 10-digit mobile number or email address.');
  }

  if (!params.password) {
    throw new Error('Please enter your password.');
  }

  const digits = normalizeMobileNumber(identifier);
  const isMobileAttempt = !identifier.includes('@');

  let phoneDigits = '';
  let cleanEmail = '';

  if (isMobileAttempt) {
    if (digits.length !== 10) {
      throw new Error(
        `Mobile number must be exactly 10 digits. Currently entered: ${digits.length} digit${digits.length === 1 ? '' : 's'}.`
      );
    }
    phoneDigits = digits;
  } else {
    cleanEmail = identifier.toLowerCase();
  }

  const localAccounts = getLocalAccounts();
  let matchedLocal: any = null;

  if (phoneDigits) {
    matchedLocal = localAccounts[phoneDigits] || Object.values(localAccounts).find((a: any) => {
      const pDigits = a.phoneDigits || normalizeMobileNumber(a.phone || '');
      return pDigits === phoneDigits;
    });
  } else if (cleanEmail) {
    matchedLocal = localAccounts[cleanEmail] || Object.values(localAccounts).find((a: any) => {
      return a.email && a.email.toLowerCase() === cleanEmail;
    });
  }

  // 1. If found in local accounts registry, check password
  if (matchedLocal) {
    if (matchedLocal.password && matchedLocal.password !== params.password) {
      throw new Error('Incorrect password. Please verify your password and try again.');
    }
    return {
      id: matchedLocal.id,
      name: matchedLocal.name,
      email: matchedLocal.email,
      phone: matchedLocal.phone,
      role: matchedLocal.role || 'tenant',
      avatar: matchedLocal.avatar,
      subscription: matchedLocal.subscription || buildSubscriptionObject('free')
    };
  }

  // 2. If email format, try Firebase Auth
  if (cleanEmail) {
    try {
      const userCred = await signInWithEmailAndPassword(auth, cleanEmail, params.password);
      const uid = userCred.user.uid;
      const profile = await fetchUserProfile(uid);
      if (profile) return profile;

      return {
        id: uid,
        name: userCred.user.displayName || cleanEmail.split('@')[0],
        email: cleanEmail,
        phone: userCred.user.phoneNumber || '+91 98765 43210',
        role: 'tenant',
        avatar: userCred.user.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        subscription: buildSubscriptionObject('free')
      };
    } catch (err: any) {
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        throw new Error('Incorrect password. Please verify and try again.');
      }
      if (err.code === 'auth/user-not-found') {
        throw new Error(`No account found with email "${cleanEmail}". Please click Sign Up to register.`);
      }
      console.warn('Firebase Auth fallback:', err.message);
    }
  }

  // 3. Query Firestore users collection
  try {
    const usersCol = collection(db, 'users');
    let q;
    if (phoneDigits) {
      q = query(usersCol, where('phoneDigits', '==', phoneDigits));
      let snap = await getDocs(q);
      if (snap.empty) {
        q = query(usersCol, where('phone', '==', `+91 ${phoneDigits}`));
        snap = await getDocs(q);
      }
      if (!snap.empty) {
        const docData = snap.docs[0].data() as any;
        if (docData.password && docData.password !== params.password) {
          throw new Error('Incorrect password. Please verify your password and try again.');
        }
        return {
          id: snap.docs[0].id,
          name: docData.name,
          email: docData.email,
          phone: docData.phone,
          role: docData.role || 'tenant',
          avatar: docData.avatar,
          subscription: docData.subscription || buildSubscriptionObject('free')
        };
      }
    } else if (cleanEmail) {
      q = query(usersCol, where('email', '==', cleanEmail));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const docData = snap.docs[0].data() as any;
        if (docData.password && docData.password !== params.password) {
          throw new Error('Incorrect password. Please verify your password and try again.');
        }
        return {
          id: snap.docs[0].id,
          name: docData.name,
          email: docData.email,
          phone: docData.phone,
          role: docData.role || 'tenant',
          avatar: docData.avatar,
          subscription: docData.subscription || buildSubscriptionObject('free')
        };
      }
    }
  } catch (err: any) {
    if (err.message && err.message.includes('Incorrect password')) {
      throw err;
    }
  }

  throw new Error(
    phoneDigits
      ? `No registered account found with mobile number "${phoneDigits}". Please click Sign Up to create an account.`
      : `No registered account found with email "${cleanEmail}". Please click Sign Up to create an account.`
  );
}
