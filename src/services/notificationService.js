import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  serverTimestamp,
  writeBatch,
  arrayUnion,
} from 'firebase/firestore';
import { getToken } from 'firebase/messaging';
import { db, getMessagingInstance, isFirebaseConfigured } from './firebase';
import { getDemoDb, subscribeDemoStore, updateDemoDb } from './demoStore';
import { generateShortId, toDate } from '../utils/formatters';

function sortByCreatedDesc(items) {
  return [...items].sort((a, b) => {
    const da = toDate(a.createdAt)?.getTime() || 0;
    const dbTime = toDate(b.createdAt)?.getTime() || 0;
    return dbTime - da;
  });
}

export function subscribeNotifications({ hostelId, recipientUid, role, isDemo }, callback) {
  if (!hostelId || !recipientUid) {
    callback([]);
    return () => {};
  }

  const filterFn = (list) =>
    sortByCreatedDesc(
      list.filter(
        (n) =>
          n.hostelId === hostelId &&
          (n.recipientUid === recipientUid || (role === 'warden' && n.recipientRole === 'warden'))
      )
    );

  if (isDemo || !isFirebaseConfigured) {
    callback(filterFn(getDemoDb().notifications));
    return subscribeDemoStore(() => {
      callback(filterFn(getDemoDb().notifications));
    });
  }

  const q =
    role === 'warden'
      ? query(
          collection(db, 'notifications'),
          where('hostelId', '==', hostelId),
          where('recipientRole', '==', 'warden')
        )
      : query(
          collection(db, 'notifications'),
          where('hostelId', '==', hostelId),
          where('recipientUid', '==', recipientUid)
        );

  return onSnapshot(q, (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(sortByCreatedDesc(items));
  });
}

export async function markNotificationRead(notifId, isDemo = false) {
  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      draft.notifications = draft.notifications.map((n) =>
        n.id === notifId ? { ...n, read: true } : n
      );
      return draft;
    });
    return;
  }
  await updateDoc(doc(db, 'notifications', notifId), { read: true });
}

export async function markAllNotificationsRead(notifications, isDemo = false) {
  const unread = notifications.filter((n) => !n.read);
  if (unread.length === 0) return;

  if (isDemo || !isFirebaseConfigured) {
    const unreadIds = new Set(unread.map((n) => n.id));
    updateDemoDb((draft) => {
      draft.notifications = draft.notifications.map((n) =>
        unreadIds.has(n.id) ? { ...n, read: true } : n
      );
      return draft;
    });
    return;
  }

  const batch = writeBatch(db);
  unread.forEach((n) => {
    batch.update(doc(db, 'notifications', n.id), { read: true });
  });
  await batch.commit();
}

export async function createNotification(payload, isDemo = false) {
  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      draft.notifications.unshift({
        id: generateShortId('NTF'),
        read: false,
        createdAt: new Date().toISOString(),
        ...payload,
      });
      return draft;
    });
    return;
  }

  await addDoc(collection(db, 'notifications'), {
    ...payload,
    read: false,
    createdAt: serverTimestamp(),
  });
}

export async function enableBrowserPushNotifications(uid) {
  if (!isFirebaseConfigured || typeof Notification === 'undefined') {
    return { supported: false, message: 'Browser push notifications are unavailable in this environment.' };
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return { supported: false, message: 'Notification permission was denied.' };
  }
  const messaging = await getMessagingInstance();
  if (!messaging || !import.meta.env.VITE_FIREBASE_VAPID_KEY) {
    return { supported: false, message: 'FCM VAPID key not configured; in-app notifications remain active.' };
  }
  const token = await getToken(messaging, { vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY });
  if (token && uid) {
    await updateDoc(doc(db, 'users', uid), { fcmTokens: arrayUnion(token) });
  }
  return { supported: true, token };
}
