import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_AD_PLACEMENTS,
  DEFAULT_SETTINGS,
  DEMO_EVENTS,
  DEMO_HOSTELS,
  DEMO_RESTAURANTS,
  DEMO_REVIEWS,
  DEMO_RIDES,
  DEMO_SERVICES,
} from '../data/demoSeed';
import type {
  AdPlacement,
  ConversationRecord,
  EventItem,
  Hostel,
  PlatformSettings,
  Restaurant,
  ReviewContact,
  ReviewItem,
  RideShare,
  ServiceListing,
  UserProfile,
} from '../shared/types';
import { FIELD_LIMITS, sanitizeText, truncateArray } from '../shared/validation';
import { OperationType, db, handleFirestoreError } from './firebase';

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

// --- Public Read Queries (Always bounded + strictly match Firestore rules) ---
export async function fetchPublicCatalog() {
  try {
    const [hostelsSnap, restsSnap, servicesSnap, ridesSnap, eventsSnap, reviewsSnap, adsSnap, settingsSnap] =
      await Promise.all([
        getDocs(query(collection(db, 'hostels'), where('status', '==', 'approved'), limit(60))),
        getDocs(query(collection(db, 'restaurants'), where('status', '==', 'approved'), limit(60))),
        getDocs(query(collection(db, 'services'), where('status', '==', 'approved'), limit(60))),
        getDocs(query(collection(db, 'rides'), where('status', 'in', ['active', 'full', 'closed']), limit(60))),
        getDocs(
          query(
            collection(db, 'events'),
            where('approvalStatus', '==', 'approved'),
            where('isPublished', '==', true),
            limit(60)
          )
        ),
        getDocs(query(collection(db, 'reviews'), where('status', '==', 'approved'), limit(80))),
        getDocs(query(collection(db, 'advertisements'), limit(12))),
        getDoc(doc(db, 'platform_settings', 'global')),
      ]);

    const hostels = hostelsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Hostel, 'id'>) }));
    const restaurants = restsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Restaurant, 'id'>) }));
    const services = servicesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceListing, 'id'>) }));
    const rides = ridesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RideShare, 'id'>) }));
    const events = eventsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EventItem, 'id'>) }));
    const reviews = reviewsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewItem, 'id'>) }));
    const advertisements = adsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdPlacement, 'id'>) }));
    const settings = settingsSnap.exists()
      ? ({ id: settingsSnap.id, ...(settingsSnap.data() as Omit<PlatformSettings, 'id'>) } as PlatformSettings)
      : null;

    return { hostels, restaurants, services, rides, events, reviews, advertisements, settings };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'public_catalog');
  }
}

export async function fetchUserOwnedItems(uid: string) {
  try {
    const [hostelsSnap, restsSnap, servicesSnap, ridesSnap, eventsSnap, reviewsSnap, convsSnap] =
      await Promise.all([
        getDocs(query(collection(db, 'hostels'), where('ownerId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'restaurants'), where('ownerId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'services'), where('ownerId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'rides'), where('ownerId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'events'), where('ownerId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'reviews'), where('authorId', '==', uid), limit(40))),
        getDocs(query(collection(db, 'conversations'), where('userId', '==', uid), limit(20))),
      ]);

    return {
      hostels: hostelsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Hostel, 'id'>) })),
      restaurants: restsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Restaurant, 'id'>) })),
      services: servicesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceListing, 'id'>) })),
      rides: ridesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RideShare, 'id'>) })),
      events: eventsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EventItem, 'id'>) })),
      reviews: reviewsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewItem, 'id'>) })),
      conversations: convsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ConversationRecord, 'id'>) })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'user_owned');
  }
}

export async function fetchAdminAllData() {
  try {
    const [hostelsSnap, restsSnap, servicesSnap, ridesSnap, eventsSnap, reviewsSnap, reviewContactsSnap, usersSnap, adsSnap, convsSnap, settingsSnap] =
      await Promise.all([
        getDocs(query(collection(db, 'hostels'), limit(150))),
        getDocs(query(collection(db, 'restaurants'), limit(150))),
        getDocs(query(collection(db, 'services'), limit(150))),
        getDocs(query(collection(db, 'rides'), limit(150))),
        getDocs(query(collection(db, 'events'), limit(150))),
        getDocs(query(collection(db, 'reviews'), limit(150))),
        getDocs(query(collection(db, 'review_contacts'), limit(150))),
        getDocs(query(collection(db, 'users'), limit(150))),
        getDocs(query(collection(db, 'advertisements'), limit(20))),
        getDocs(query(collection(db, 'conversations'), limit(50))),
        getDoc(doc(db, 'platform_settings', 'global')),
      ]);

    return {
      hostels: hostelsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Hostel, 'id'>) })),
      restaurants: restsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Restaurant, 'id'>) })),
      services: servicesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceListing, 'id'>) })),
      rides: ridesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RideShare, 'id'>) })),
      events: eventsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EventItem, 'id'>) })),
      reviews: reviewsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewItem, 'id'>) })),
      reviewContacts: reviewContactsSnap.docs.map((d) => ({ reviewId: d.id, ...(d.data() as Omit<ReviewContact, 'reviewId'>) })),
      users: usersSnap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<UserProfile, 'uid'>) })),
      advertisements: adsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdPlacement, 'id'>) })),
      conversations: convsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ConversationRecord, 'id'>) })),
      settings: settingsSnap.exists()
        ? ({ id: settingsSnap.id, ...(settingsSnap.data() as Omit<PlatformSettings, 'id'>) } as PlatformSettings)
        : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_all');
  }
}

export async function ensureUserProfile(user: { uid: string; displayName: string | null; email: string | null }) {
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return { uid: snap.id, ...(snap.data() as Omit<UserProfile, 'uid'>) } as UserProfile;
    }
    const profile: UserProfile = {
      uid: user.uid,
      displayName: sanitizeText(user.displayName || 'Student User', FIELD_LIMITS.nameMax),
      email: sanitizeText(user.email || '', 160),
      university: '',
      sector: 'Hostel City (Park Road)',
      role: 'user',
    };
    await setDoc(ref, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function updateUserProfile(uid: string, updates: Pick<UserProfile, 'displayName' | 'university' | 'sector'>) {
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: sanitizeText(updates.displayName, FIELD_LIMITS.nameMax),
      university: sanitizeText(updates.university, FIELD_LIMITS.nameMax),
      sector: sanitizeText(updates.sector, FIELD_LIMITS.sectorMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// --- Create / Update / Delete Operations ---
export async function saveHostel(data: Omit<Hostel, 'id' | 'createdAt' | 'updatedAt'>, id?: string) {
  const docId = id || makeDocId('hostel');
  const clean = {
    name: sanitizeText(data.name, FIELD_LIMITS.nameMax),
    sector: sanitizeText(data.sector, FIELD_LIMITS.sectorMax),
    address: sanitizeText(data.address, FIELD_LIMITS.addressMax),
    mapsUrl: sanitizeText(data.mapsUrl, FIELD_LIMITS.urlMax),
    monthlyRent: Math.max(0, Math.min(500000, Number(data.monthlyRent) || 0)),
    roomTypes: truncateArray(data.roomTypes.map((r) => sanitizeText(r, 40))),
    facilities: truncateArray(data.facilities.map((f) => sanitizeText(f, 50))),
    messAvailable: Boolean(data.messAvailable),
    availableBeds: Math.max(0, Math.min(500, Number(data.availableBeds) || 0)),
    genderType: data.genderType,
    contact: sanitizeText(data.contact, FIELD_LIMITS.contactMax),
    description: sanitizeText(data.description, FIELD_LIMITS.descriptionMax),
    ownerId: data.ownerId,
    status: data.status,
    isDemo: Boolean(data.isDemo),
  };
  try {
    if (id) {
      await updateDoc(doc(db, 'hostels', docId), { ...clean, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'hostels', docId), { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, `hostels/${docId}`);
  }
}

export async function saveRestaurant(data: Omit<Restaurant, 'id' | 'createdAt' | 'updatedAt'>, id?: string) {
  const docId = id || makeDocId('rest');
  const clean = {
    name: sanitizeText(data.name, FIELD_LIMITS.nameMax),
    sector: sanitizeText(data.sector, FIELD_LIMITS.sectorMax),
    address: sanitizeText(data.address, FIELD_LIMITS.addressMax),
    mapsUrl: sanitizeText(data.mapsUrl, FIELD_LIMITS.urlMax),
    cuisine: sanitizeText(data.cuisine, 80),
    priceRange: data.priceRange,
    averageMealCost: Math.max(0, Math.min(50000, Number(data.averageMealCost) || 0)),
    menuHighlights: truncateArray(data.menuHighlights.map((m) => sanitizeText(m, 60))),
    contact: sanitizeText(data.contact, FIELD_LIMITS.contactMax),
    description: sanitizeText(data.description, FIELD_LIMITS.descriptionMax),
    ratingAvg: Math.max(0, Math.min(5, Number(data.ratingAvg) || 0)),
    ownerId: data.ownerId,
    status: data.status,
    isDemo: Boolean(data.isDemo),
  };
  try {
    if (id) {
      await updateDoc(doc(db, 'restaurants', docId), { ...clean, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'restaurants', docId), { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, `restaurants/${docId}`);
  }
}

export async function saveService(data: Omit<ServiceListing, 'id' | 'createdAt' | 'updatedAt'>, id?: string) {
  const docId = id || makeDocId('service');
  const clean = {
    name: sanitizeText(data.name, FIELD_LIMITS.nameMax),
    category: sanitizeText(data.category, 80),
    sector: sanitizeText(data.sector, FIELD_LIMITS.sectorMax),
    address: sanitizeText(data.address, FIELD_LIMITS.addressMax),
    description: sanitizeText(data.description, FIELD_LIMITS.descriptionMax),
    priceInfo: sanitizeText(data.priceInfo, FIELD_LIMITS.shortTextMax),
    contact: sanitizeText(data.contact, FIELD_LIMITS.contactMax),
    ownerId: data.ownerId,
    status: data.status,
    isDemo: Boolean(data.isDemo),
  };
  try {
    if (id) {
      await updateDoc(doc(db, 'services', docId), { ...clean, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'services', docId), { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, `services/${docId}`);
  }
}

export async function saveRide(data: Omit<RideShare, 'id' | 'createdAt' | 'updatedAt'>, id?: string) {
  const docId = id || makeDocId('ride');
  const clean = {
    type: data.type,
    origin: sanitizeText(data.origin, FIELD_LIMITS.nameMax),
    destination: sanitizeText(data.destination, FIELD_LIMITS.nameMax),
    travelDate: sanitizeText(data.travelDate, 20),
    travelTime: sanitizeText(data.travelTime, 20),
    seats: Math.max(1, Math.min(12, Math.round(Number(data.seats) || 1))),
    contribution: Math.max(0, Math.min(50000, Number(data.contribution) || 0)),
    contact: sanitizeText(data.contact, FIELD_LIMITS.contactMax),
    driverOrRiderName: sanitizeText(data.driverOrRiderName, 100),
    notes: sanitizeText(data.notes, FIELD_LIMITS.commentMax),
    ownerId: data.ownerId,
    status: data.status,
    isDemo: Boolean(data.isDemo),
  };
  try {
    if (id) {
      await updateDoc(doc(db, 'rides', docId), { ...clean, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'rides', docId), { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, `rides/${docId}`);
  }
}

export async function saveEvent(data: Omit<EventItem, 'id' | 'createdAt' | 'updatedAt'>, id?: string) {
  const docId = id || makeDocId('event');
  const clean = {
    title: sanitizeText(data.title, FIELD_LIMITS.titleMax),
    category: sanitizeText(data.category, 80),
    description: sanitizeText(data.description, FIELD_LIMITS.descriptionMax),
    organizer: sanitizeText(data.organizer, FIELD_LIMITS.nameMax),
    venue: sanitizeText(data.venue, FIELD_LIMITS.titleMax),
    address: sanitizeText(data.address, FIELD_LIMITS.addressMax),
    mapsUrl: sanitizeText(data.mapsUrl, FIELD_LIMITS.urlMax),
    eventDate: sanitizeText(data.eventDate, 20),
    startTime: sanitizeText(data.startTime, 20),
    endTime: sanitizeText(data.endTime, 20),
    entryFeeType: data.entryFeeType,
    entryFeeAmount: data.entryFeeType === 'Free' ? 0 : Math.max(0, Math.min(500000, Number(data.entryFeeAmount) || 0)),
    registrationContact: sanitizeText(data.registrationContact, 140),
    registrationUrl: sanitizeText(data.registrationUrl, FIELD_LIMITS.urlMax),
    eventStatus: data.eventStatus,
    approvalStatus: data.approvalStatus,
    isPublished: Boolean(data.isPublished),
    reviewedBy: sanitizeText(data.reviewedBy, 128),
    reviewedAt: sanitizeText(data.reviewedAt, 64),
    adminNote: sanitizeText(data.adminNote, 500),
    ownerId: data.ownerId,
    isDemo: Boolean(data.isDemo),
  };
  try {
    if (id) {
      await updateDoc(doc(db, 'events', docId), { ...clean, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'events', docId), { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, `events/${docId}`);
  }
}

export async function saveReview(data: Omit<ReviewItem, 'id' | 'createdAt' | 'updatedAt'>, id?: string) {
  const docId = id || makeDocId('review');
  const clean = {
    targetType: data.targetType,
    targetId: sanitizeText(data.targetId, FIELD_LIMITS.idMax),
    targetName: sanitizeText(data.targetName, FIELD_LIMITS.titleMax),
    rating: Math.max(1, Math.min(5, Math.round(Number(data.rating) || 1))),
    comment: sanitizeText(data.comment, FIELD_LIMITS.commentMax),
    authorId: data.authorId,
    authorName: sanitizeText(data.authorName, 100),
    status: data.status,
    isDemo: Boolean(data.isDemo),
  };
  try {
    if (id) {
      await updateDoc(doc(db, 'reviews', docId), { ...clean, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'reviews', docId), { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, `reviews/${docId}`);
  }
}

export async function submitReviewWithContact(
  data: Omit<ReviewItem, 'id' | 'createdAt' | 'updatedAt'>,
  contact: { contactType: 'email' | 'phone'; contactValue: string }
) {
  const docId = makeDocId('review');
  const cleanAuthorName = sanitizeText(data.authorName, 100);
  const cleanTargetName = sanitizeText(data.targetName, FIELD_LIMITS.titleMax);
  const cleanReview = {
    targetType: data.targetType,
    targetId: sanitizeText(data.targetId, FIELD_LIMITS.idMax),
    targetName: cleanTargetName,
    rating: Math.max(1, Math.min(5, Math.round(Number(data.rating) || 1))),
    comment: sanitizeText(data.comment, FIELD_LIMITS.commentMax),
    authorId: data.authorId || 'guest',
    authorName: cleanAuthorName,
    status: data.status,
    isDemo: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const cleanContact = {
    reviewId: docId,
    authorName: cleanAuthorName,
    contactType: contact.contactType,
    contactValue: sanitizeText(contact.contactValue, 160),
    targetName: cleanTargetName,
    createdAt: serverTimestamp(),
  };
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'reviews', docId), cleanReview);
    batch.set(doc(db, 'review_contacts', docId), cleanContact);
    await batch.commit();
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${docId}`);
  }
}

export async function deleteReviewWithContact(id: string) {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'reviews', id));
    batch.delete(doc(db, 'review_contacts', id));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${id}`);
  }
}

export async function deleteRecord(collectionName: string, id: string) {
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${collectionName}/${id}`);
  }
}

export async function updateAdPlacement(ad: Omit<AdPlacement, 'updatedAt'>) {
  try {
    await setDoc(doc(db, 'advertisements', ad.id), {
      slotKey: sanitizeText(ad.slotKey, 64),
      label: sanitizeText(ad.label, 100),
      location: sanitizeText(ad.location, 160),
      format: ad.format,
      enabled: Boolean(ad.enabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `advertisements/${ad.id}`);
  }
}

export async function updatePlatformSettings(settings: Omit<PlatformSettings, 'id' | 'updatedAt'>) {
  try {
    await setDoc(doc(db, 'platform_settings', 'global'), {
      adsensePublisherId: sanitizeText(settings.adsensePublisherId, 80),
      announcement: sanitizeText(settings.announcement, 300),
      rideShareAppUrl: sanitizeText(settings.rideShareAppUrl || '', FIELD_LIMITS.urlMax),
      faqs: settings.faqs.slice(0, FIELD_LIMITS.faqMax).map((f) => ({
        question: sanitizeText(f.question, 200),
        answer: sanitizeText(f.answer, 500),
      })),
      lastBackupAt: sanitizeText(settings.lastBackupAt, 64),
      demoSeeded: Boolean(settings.demoSeeded),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'platform_settings/global');
  }
}

export async function saveConversation(conv: Omit<ConversationRecord, 'id' | 'createdAt' | 'updatedAt'>, id?: string) {
  const docId = id || makeDocId('conv');
  const trimmedMessages = conv.messages.slice(-FIELD_LIMITS.messagesMax).map((m) => ({
    id: m.id,
    role: m.role,
    content: sanitizeText(m.content, 1800),
    timestamp: m.timestamp,
    references: m.references?.slice(0, 6) ?? [],
    followUpQuestions: m.followUpQuestions?.slice(0, 3) ?? [],
  }));
  try {
    if (id) {
      await updateDoc(doc(db, 'conversations', docId), {
        title: sanitizeText(conv.title, FIELD_LIMITS.nameMax),
        messages: trimmedMessages,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'conversations', docId), {
        userId: conv.userId,
        scope: conv.scope,
        title: sanitizeText(conv.title, FIELD_LIMITS.nameMax),
        messages: trimmedMessages,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, `conversations/${docId}`);
  }
}

// Explicit admin-triggered demo seeder (strictly <= 10 docs per writeBatch).
export async function seedDemoRecordsToFirestore(): Promise<number> {
  const entries: Array<{ col: string; id: string; data: Record<string, unknown> }> = [
    ...DEMO_HOSTELS.map(({ id, ...rest }) => ({ col: 'hostels', id, data: { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } })),
    ...DEMO_RESTAURANTS.map(({ id, ...rest }) => ({ col: 'restaurants', id, data: { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } })),
    ...DEMO_SERVICES.map(({ id, ...rest }) => ({ col: 'services', id, data: { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } })),
    ...DEMO_RIDES.map(({ id, ...rest }) => ({ col: 'rides', id, data: { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } })),
    ...DEMO_EVENTS.map(({ id, ...rest }) => ({ col: 'events', id, data: { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } })),
    ...DEMO_REVIEWS.map(({ id, ...rest }) => ({ col: 'reviews', id, data: { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } })),
    ...DEFAULT_AD_PLACEMENTS.map(({ id, ...rest }) => ({ col: 'advertisements', id, data: { ...rest, updatedAt: serverTimestamp() } })),
    { col: 'platform_settings', id: 'global', data: { ...DEFAULT_SETTINGS, updatedAt: serverTimestamp() } },
  ];

  try {
    for (let i = 0; i < entries.length; i += 10) {
      const batch = writeBatch(db);
      for (const item of entries.slice(i, i + 10)) {
        const ref = doc(db, item.col, item.id);
        batch.set(ref, item.data, { merge: false });
      }
      await batch.commit();
    }
    return entries.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_demo_records');
  }
}
