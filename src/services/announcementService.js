import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  arrayUnion,
  serverTimestamp,
  getDocs,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { getDemoDb, subscribeDemoStore, updateDemoDb } from './demoStore';
import { generateShortId, toDate } from '../utils/formatters';

function sortByNewest(items) {
  return [...items].sort((a, b) => {
    const da = toDate(a.createdAt)?.getTime() || 0;
    const dbTime = toDate(b.createdAt)?.getTime() || 0;
    return dbTime - da;
  });
}

export function isAnnouncementForStudent(announcement, student, rooms = []) {
  if (!announcement.published) return false;
  if (announcement.expiryDate) {
    const today = new Date().toISOString().slice(0, 10);
    if (announcement.expiryDate < today) return false;
  }

  const type = announcement.audienceType || 'All students';
  const targets = announcement.audienceTargets || [];
  if (type === 'All students' || targets.length === 0) return true;
  if (!student) return false;

  if (type === 'Specific rooms') {
    return targets.includes(student.roomNumber);
  }
  if (type === 'Specific floors') {
    const room = rooms.find((r) => r.id === student.roomId || r.roomNumber === student.roomNumber);
    return room ? targets.includes(room.floor) : false;
  }
  if (type === 'Selected students') {
    return targets.includes(student.id) || targets.includes(student.userId);
  }
  return true;
}

export function subscribeAnnouncements(hostelId, isDemo, callback) {
  if (!hostelId) {
    callback([]);
    return () => {};
  }

  if (isDemo || !isFirebaseConfigured) {
    const read = () => sortByNewest(getDemoDb().announcements.filter((a) => a.hostelId === hostelId));
    callback(read());
    return subscribeDemoStore(() => callback(read()));
  }

  const q = query(collection(db, 'announcements'), where('hostelId', '==', hostelId));
  return onSnapshot(q, (snap) => {
    callback(sortByNewest(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
  });
}

export async function createAnnouncement(payload, students = [], isDemo = false) {
  const announcement = {
    hostelId: payload.hostelId,
    title: payload.title.trim(),
    message: payload.message.trim(),
    category: payload.category,
    priority: payload.priority || 'Normal',
    audienceType: payload.audienceType || 'All students',
    audienceTargets: payload.audienceTargets || [],
    expiryDate: payload.expiryDate || '',
    attachmentUrl: payload.attachmentUrl || '',
    published: payload.published !== false,
    readBy: [],
    createdBy: payload.createdBy || 'Warden',
  };

  if (isDemo || !isFirebaseConfigured) {
    const id = generateShortId('ANN').toLowerCase();
    updateDemoDb((draft) => {
      draft.announcements.unshift({
        id,
        ...announcement,
        createdAt: new Date().toISOString(),
      });

      if (announcement.published) {
        const hostelRooms = draft.rooms.filter((r) => r.hostelId === payload.hostelId);
        const recipients = draft.students.filter(
          (s) =>
            s.hostelId === payload.hostelId &&
            s.accountStatus === 'Active' &&
            isAnnouncementForStudent({ ...announcement, id }, s, hostelRooms)
        );
        recipients.forEach((stu) => {
          draft.notifications.unshift({
            id: generateShortId('NTF'),
            hostelId: payload.hostelId,
            recipientUid: stu.userId,
            recipientRole: 'student',
            type: 'announcement',
            title: `Announcement: ${announcement.title}`,
            message: announcement.message.slice(0, 120),
            link: '/student/announcements',
            relatedId: id,
            read: false,
            createdAt: new Date().toISOString(),
          });
        });
      }

      draft.activityLogs.unshift({
        id: generateShortId('ACT'),
        hostelId: payload.hostelId,
        actor: announcement.createdBy,
        action: `Published announcement: ${announcement.title}`,
        category: 'announcement',
        createdAt: new Date().toISOString(),
      });
      return draft;
    });
    return { id, ...announcement };
  }

  const ref = await addDoc(collection(db, 'announcements'), {
    ...announcement,
    createdAt: serverTimestamp(),
  });

  if (announcement.published) {
    const roomsSnap = await getDocs(query(collection(db, 'rooms'), where('hostelId', '==', payload.hostelId)));
    const hostelRooms = roomsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const recipients = students.filter(
      (s) => s.accountStatus === 'Active' && isAnnouncementForStudent(announcement, s, hostelRooms)
    );
    await Promise.all(
      recipients.map((stu) =>
        addDoc(collection(db, 'notifications'), {
          hostelId: payload.hostelId,
          recipientUid: stu.userId,
          recipientRole: 'student',
          type: 'announcement',
          title: `Announcement: ${announcement.title}`,
          message: announcement.message.slice(0, 120),
          link: '/student/announcements',
          relatedId: ref.id,
          read: false,
          createdAt: serverTimestamp(),
        })
      )
    );
  }

  return { id: ref.id, ...announcement };
}

export async function updateAnnouncement(announcementId, updates, isDemo = false) {
  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      draft.announcements = draft.announcements.map((a) =>
        a.id === announcementId ? { ...a, ...updates, updatedAt: new Date().toISOString() } : a
      );
      return draft;
    });
    return;
  }
  await updateDoc(doc(db, 'announcements', announcementId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteAnnouncement(announcementId, isDemo = false) {
  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      draft.announcements = draft.announcements.filter((a) => a.id !== announcementId);
      return draft;
    });
    return;
  }
  await deleteDoc(doc(db, 'announcements', announcementId));
}

export async function markAnnouncementRead(announcementId, uid, isDemo = false) {
  if (!uid) return;
  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      draft.announcements = draft.announcements.map((a) => {
        if (a.id !== announcementId) return a;
        const set = new Set(a.readBy || []);
        set.add(uid);
        return { ...a, readBy: Array.from(set) };
      });
      return draft;
    });
    return;
  }
  await updateDoc(doc(db, 'announcements', announcementId), {
    readBy: arrayUnion(uid),
  });
}
