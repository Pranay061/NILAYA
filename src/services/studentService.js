import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { getDemoDb, subscribeDemoStore, updateDemoDb } from './demoStore';
import { generateShortId } from '../utils/formatters';
import { computeRoomStatus } from '../utils/feeStatus';

export function subscribeStudents(hostelId, isDemo, callback) {
  if (!hostelId) {
    callback([]);
    return () => {};
  }

  if (isDemo || !isFirebaseConfigured) {
    const read = () => getDemoDb().students.filter((s) => s.hostelId === hostelId);
    callback(read());
    return subscribeDemoStore(() => callback(read()));
  }

  const q = query(collection(db, 'students'), where('hostelId', '==', hostelId));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export function subscribeMyStudentProfile({ hostelId, userId, studentId, isDemo }, callback) {
  if (!hostelId || (!userId && !studentId)) {
    callback(null);
    return () => {};
  }

  if (isDemo || !isFirebaseConfigured) {
    const read = () =>
      getDemoDb().students.find(
        (s) => s.hostelId === hostelId && (s.id === studentId || s.userId === userId)
      ) || null;
    callback(read());
    return subscribeDemoStore(() => callback(read()));
  }

  if (studentId) {
    return onSnapshot(doc(db, 'students', studentId), (snap) => {
      callback(snap.exists() ? { id: snap.id, ...snap.data() } : null);
    });
  }

  const q = query(
    collection(db, 'students'),
    where('hostelId', '==', hostelId),
    where('userId', '==', userId)
  );
  return onSnapshot(q, (snap) => {
    callback(snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() });
  });
}

export async function createStudent(hostelId, hostelName, payload, isDemo = false) {
  const newStudent = {
    hostelId,
    hostelName,
    userId: payload.userId || generateShortId('USR').toLowerCase(),
    fullName: payload.fullName.trim(),
    registrationNumber: payload.registrationNumber.trim(),
    email: payload.email.trim().toLowerCase(),
    mobile: payload.mobile.trim(),
    gender: payload.gender || 'Male',
    courseOrOccupation: payload.courseOrOccupation?.trim() || '',
    institution: payload.institution?.trim() || '',
    parentName: payload.parentName?.trim() || '',
    parentMobile: payload.parentMobile?.trim() || '',
    emergencyContact: payload.emergencyContact?.trim() || '',
    joiningDate: payload.joiningDate || new Date().toISOString().slice(0, 10),
    roomId: payload.roomId || '',
    roomNumber: payload.roomNumber || '',
    bedNumber: payload.bedNumber || '',
    monthlyFee: Number(payload.monthlyFee || 0),
    avatarUrl: payload.avatarUrl || '',
    accountStatus: payload.accountStatus || 'Active',
  };

  if (isDemo || !isFirebaseConfigured) {
    const id = generateShortId('STU').toLowerCase();
    updateDemoDb((draft) => {
      // Check room availability if room allocated
      if (newStudent.roomId) {
        const room = draft.rooms.find((r) => r.id === newStudent.roomId);
        if (!room) throw new Error('Selected room not found.');
        if (room.occupiedBeds >= room.totalCapacity) {
          throw new Error(`Room ${room.roomNumber} is already at full capacity.`);
        }
        const dupBed = draft.students.some(
          (s) =>
            s.hostelId === hostelId &&
            s.roomId === room.id &&
            s.bedNumber === newStudent.bedNumber &&
            s.accountStatus === 'Active'
        );
        if (dupBed) {
          throw new Error(`${newStudent.bedNumber} in Room ${room.roomNumber} is already occupied.`);
        }
        room.occupiedBeds += 1;
        room.availableBeds = Math.max(0, room.totalCapacity - room.occupiedBeds);
        room.status = computeRoomStatus(room);
      }

      draft.students.unshift({
        id,
        ...newStudent,
        createdAt: new Date().toISOString(),
      });
      draft.activityLogs.unshift({
        id: generateShortId('ACT'),
        hostelId,
        actor: 'Warden',
        action: `Added student ${newStudent.fullName} (${newStudent.registrationNumber})`,
        category: 'student',
        createdAt: new Date().toISOString(),
      });
      return draft;
    });
    return { id, ...newStudent };
  }

  const ref = await addDoc(collection(db, 'students'), {
    ...newStudent,
    createdAt: serverTimestamp(),
  });
  return { id: ref.id, ...newStudent };
}

export async function updateStudent(studentId, updates, isDemo = false) {
  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      draft.students = draft.students.map((s) =>
        s.id === studentId ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s
      );
      return draft;
    });
    return;
  }
  await updateDoc(doc(db, 'students', studentId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function updateOwnStudentProfile(studentId, permittedUpdates, isDemo = false) {
  // Whitelist strictly permitted student-editable fields
  const sanitized = {
    mobile: permittedUpdates.mobile,
    courseOrOccupation: permittedUpdates.courseOrOccupation,
    institution: permittedUpdates.institution,
    parentName: permittedUpdates.parentName,
    parentMobile: permittedUpdates.parentMobile,
    emergencyContact: permittedUpdates.emergencyContact,
    ...(permittedUpdates.avatarUrl ? { avatarUrl: permittedUpdates.avatarUrl } : {}),
  };

  return updateStudent(studentId, sanitized, isDemo);
}

export async function deleteStudentRecord(studentId, isDemo = false) {
  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      const target = draft.students.find((s) => s.id === studentId);
      if (target?.roomId) {
        const room = draft.rooms.find((r) => r.id === target.roomId);
        if (room) {
          room.occupiedBeds = Math.max(0, room.occupiedBeds - 1);
          room.availableBeds = Math.max(0, room.totalCapacity - room.occupiedBeds);
          room.status = computeRoomStatus(room);
        }
      }
      draft.students = draft.students.filter((s) => s.id !== studentId);
      return draft;
    });
    return;
  }

  const stuSnap = await getDoc(doc(db, 'students', studentId));
  if (stuSnap.exists() && stuSnap.data().roomId) {
    const roomRef = doc(db, 'rooms', stuSnap.data().roomId);
    const roomSnap = await getDoc(roomRef);
    if (roomSnap.exists()) {
      const roomData = roomSnap.data();
      const occ = Math.max(0, Number(roomData.occupiedBeds || 0) - 1);
      const avail = Math.max(0, Number(roomData.totalCapacity || 0) - occ);
      await updateDoc(roomRef, {
        occupiedBeds: occ,
        availableBeds: avail,
        status: computeRoomStatus({ ...roomData, occupiedBeds: occ }),
      });
    }
  }
  await deleteDoc(doc(db, 'students', studentId));
}
