import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  getDoc,
  serverTimestamp,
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

export function subscribeComplaints({ hostelId, studentUserId = null, isDemo = false }, callback) {
  if (!hostelId) {
    callback([]);
    return () => {};
  }

  if (isDemo || !isFirebaseConfigured) {
    const read = () =>
      sortByNewest(
        getDemoDb().complaints.filter(
          (c) => c.hostelId === hostelId && (!studentUserId || c.userId === studentUserId)
        )
      );
    callback(read());
    return subscribeDemoStore(() => callback(read()));
  }

  const q = studentUserId
    ? query(
        collection(db, 'complaints'),
        where('hostelId', '==', hostelId),
        where('userId', '==', studentUserId)
      )
    : query(collection(db, 'complaints'), where('hostelId', '==', hostelId));

  return onSnapshot(q, (snap) => {
    callback(sortByNewest(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
  });
}

export async function createComplaint(payload, isDemo = false) {
  const ticketId = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;
  const complaint = {
    ticketId,
    hostelId: payload.hostelId,
    studentId: payload.studentId || '',
    userId: payload.userId || '',
    studentName: payload.studentName,
    roomNumber: payload.roomNumber || 'N/A',
    category: payload.category,
    subject: payload.subject.trim(),
    description: payload.description.trim(),
    reportingChannel: payload.reportingChannel || 'Student Portal',
    priority: payload.priority || 'Medium',
    status: payload.status || 'Submitted',
    assignedTo: payload.assignedTo || '',
    wardenResponse: payload.wardenResponse || '',
    privateNotes: payload.privateNotes || '',
    attachments: payload.attachments || [],
  };

  if (isDemo || !isFirebaseConfigured) {
    const id = generateShortId('CMP').toLowerCase();
    updateDemoDb((draft) => {
      const hostel = draft.hostels.find((h) => h.id === payload.hostelId);
      draft.complaints.unshift({
        id,
        ...complaint,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      if (complaint.reportingChannel === 'Student Portal' && hostel?.ownerUid) {
        draft.notifications.unshift({
          id: generateShortId('NTF'),
          hostelId: payload.hostelId,
          recipientUid: hostel.ownerUid,
          recipientRole: 'warden',
          type: 'complaint_submitted',
          title: `New ${complaint.category} Complaint`,
          message: `${complaint.studentName} (Room ${complaint.roomNumber}) raised ${ticketId}.`,
          link: '/warden/complaints',
          relatedId: id,
          read: false,
          createdAt: new Date().toISOString(),
        });
      }

      draft.activityLogs.unshift({
        id: generateShortId('ACT'),
        hostelId: payload.hostelId,
        actor: complaint.reportingChannel === 'Student Portal' ? complaint.studentName : 'Warden',
        action: `Logged ${ticketId} (${complaint.category}) via ${complaint.reportingChannel}`,
        category: 'complaint',
        createdAt: new Date().toISOString(),
      });
      return draft;
    });
    return { id, ...complaint };
  }

  const ref = await addDoc(collection(db, 'complaints'), {
    ...complaint,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (complaint.reportingChannel === 'Student Portal') {
    const hostelSnap = await getDoc(doc(db, 'hostels', payload.hostelId));
    const ownerUid = hostelSnap.exists() ? hostelSnap.data().ownerUid : null;
    if (ownerUid) {
      await addDoc(collection(db, 'notifications'), {
        hostelId: payload.hostelId,
        recipientUid: ownerUid,
        recipientRole: 'warden',
        type: 'complaint_submitted',
        title: `New ${complaint.category} Complaint`,
        message: `${complaint.studentName} (Room ${complaint.roomNumber}) raised ${ticketId}.`,
        link: '/warden/complaints',
        relatedId: ref.id,
        read: false,
        createdAt: serverTimestamp(),
      });
    }
  }

  return { id: ref.id, ...complaint };
}

export async function updateComplaint(complaintId, updates, isDemo = false) {
  const isResolved = updates.status === 'Resolved';

  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      let updatedItem = null;
      draft.complaints = draft.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        updatedItem = {
          ...c,
          ...updates,
          updatedAt: new Date().toISOString(),
          ...(isResolved ? { resolvedAt: new Date().toISOString() } : {}),
        };
        return updatedItem;
      });

      if (updatedItem?.userId && (updates.status || updates.wardenResponse)) {
        draft.notifications.unshift({
          id: generateShortId('NTF'),
          hostelId: updatedItem.hostelId,
          recipientUid: updatedItem.userId,
          recipientRole: 'student',
          type: isResolved ? 'complaint_resolved' : 'complaint_updated',
          title: `Complaint ${updatedItem.ticketId} Updated`,
          message: `Status: ${updatedItem.status}.${updatedItem.wardenResponse ? ` Note: ${updatedItem.wardenResponse}` : ''}`,
          link: '/student/complaints',
          relatedId: updatedItem.id,
          read: false,
          createdAt: new Date().toISOString(),
        });
      }

      if (updatedItem) {
        draft.activityLogs.unshift({
          id: generateShortId('ACT'),
          hostelId: updatedItem.hostelId,
          actor: 'Warden',
          action: `Updated ${updatedItem.ticketId} to ${updatedItem.status}`,
          category: 'complaint',
          createdAt: new Date().toISOString(),
        });
      }
      return draft;
    });
    return;
  }

  const ref = doc(db, 'complaints', complaintId);
  await updateDoc(ref, {
    ...updates,
    updatedAt: serverTimestamp(),
    ...(isResolved ? { resolvedAt: serverTimestamp() } : {}),
  });

  const snap = await getDoc(ref);
  const item = snap.exists() ? snap.data() : null;
  if (item?.userId && (updates.status || updates.wardenResponse)) {
    await addDoc(collection(db, 'notifications'), {
      hostelId: item.hostelId,
      recipientUid: item.userId,
      recipientRole: 'student',
      type: isResolved ? 'complaint_resolved' : 'complaint_updated',
      title: `Complaint ${item.ticketId} Updated`,
      message: `Status: ${item.status}.${item.wardenResponse ? ` Note: ${item.wardenResponse}` : ''}`,
      link: '/student/complaints',
      relatedId: complaintId,
      read: false,
      createdAt: serverTimestamp(),
    });
  }
}
