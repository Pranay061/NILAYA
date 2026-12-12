import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { getDemoDb, subscribeDemoStore, updateDemoDb } from './demoStore';
import { computeRoomStatus } from '../utils/feeStatus';
import { generateShortId } from '../utils/formatters';

export function subscribeRooms(hostelId, isDemo, callback) {
  if (!hostelId) {
    callback([]);
    return () => {};
  }

  if (isDemo || !isFirebaseConfigured) {
    const read = () =>
      [...getDemoDb().rooms]
        .filter((r) => r.hostelId === hostelId)
        .sort((a, b) => String(a.roomNumber).localeCompare(String(b.roomNumber), undefined, { numeric: true }));
    callback(read());
    return subscribeDemoStore(() => callback(read()));
  }

  const q = query(collection(db, 'rooms'), where('hostelId', '==', hostelId));
  return onSnapshot(q, (snap) => {
    const rooms = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(a.roomNumber).localeCompare(String(b.roomNumber), undefined, { numeric: true }));
    callback(rooms);
  });
}

export async function createRoom(hostelId, payload, isDemo = false) {
  const cap = Number(payload.totalCapacity || 1);
  const manualMaint = payload.status === 'Maintenance' || Boolean(payload.manualMaintenance);
  const roomData = {
    hostelId,
    roomNumber: String(payload.roomNumber).trim(),
    floor: payload.floor.trim(),
    roomType: payload.roomType,
    totalCapacity: cap,
    occupiedBeds: 0,
    availableBeds: cap,
    monthlyRent: Number(payload.monthlyRent || 0),
    manualMaintenance: manualMaint,
    status: manualMaint ? 'Maintenance' : 'Available',
  };

  if (isDemo || !isFirebaseConfigured) {
    const existing = getDemoDb().rooms.find(
      (r) => r.hostelId === hostelId && r.roomNumber.toLowerCase() === roomData.roomNumber.toLowerCase()
    );
    if (existing) {
      throw new Error(`Room ${roomData.roomNumber} already exists.`);
    }
    const id = generateShortId('RM').toLowerCase();
    updateDemoDb((draft) => {
      draft.rooms.push({ id, ...roomData, createdAt: new Date().toISOString() });
      draft.activityLogs.unshift({
        id: generateShortId('ACT'),
        hostelId,
        actor: 'Warden',
        action: `Added Room ${roomData.roomNumber} (${roomData.roomType}, ${cap} beds)`,
        category: 'room',
        createdAt: new Date().toISOString(),
      });
      return draft;
    });
    return { id, ...roomData };
  }

  const ref = await addDoc(collection(db, 'rooms'), {
    ...roomData,
    createdAt: serverTimestamp(),
  });
  return { id: ref.id, ...roomData };
}

export async function updateRoom(roomId, updates, isDemo = false) {
  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      draft.rooms = draft.rooms.map((r) => {
        if (r.id !== roomId) return r;
        const cap = Number(updates.totalCapacity ?? r.totalCapacity);
        if (cap < r.occupiedBeds) {
          throw new Error(`Cannot reduce capacity below ${r.occupiedBeds} occupied beds.`);
        }
        const manualMaintenance =
          updates.status !== undefined
            ? updates.status === 'Maintenance'
            : updates.manualMaintenance ?? r.manualMaintenance;
        const next = {
          ...r,
          ...updates,
          totalCapacity: cap,
          availableBeds: Math.max(0, cap - r.occupiedBeds),
          manualMaintenance,
        };
        next.status = computeRoomStatus(next);
        return next;
      });
      return draft;
    });
    return;
  }

  await runTransaction(db, async (tx) => {
    const roomRef = doc(db, 'rooms', roomId);
    const snap = await tx.get(roomRef);
    if (!snap.exists()) throw new Error('Room not found.');
    const cur = snap.data();
    const cap = Number(updates.totalCapacity ?? cur.totalCapacity);
    if (cap < Number(cur.occupiedBeds || 0)) {
      throw new Error(`Cannot reduce capacity below ${cur.occupiedBeds} occupied beds.`);
    }
    const manualMaintenance =
      updates.status !== undefined
        ? updates.status === 'Maintenance'
        : updates.manualMaintenance ?? cur.manualMaintenance;
    const next = {
      ...updates,
      totalCapacity: cap,
      availableBeds: Math.max(0, cap - Number(cur.occupiedBeds || 0)),
      manualMaintenance,
    };
    next.status = computeRoomStatus({ ...cur, ...next });
    tx.update(roomRef, { ...next, updatedAt: serverTimestamp() });
  });
}

export async function deleteVacantRoom(roomId, isDemo = false) {
  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      const room = draft.rooms.find((r) => r.id === roomId);
      if (!room) throw new Error('Room not found.');
      if (room.occupiedBeds > 0) {
        throw new Error('Only vacant rooms can be deleted. Reassign students first.');
      }
      draft.rooms = draft.rooms.filter((r) => r.id !== roomId);
      return draft;
    });
    return;
  }

  await runTransaction(db, async (tx) => {
    const roomRef = doc(db, 'rooms', roomId);
    const snap = await tx.get(roomRef);
    if (!snap.exists()) throw new Error('Room not found.');
    if (Number(snap.data().occupiedBeds || 0) > 0) {
      throw new Error('Only vacant rooms can be deleted. Reassign students first.');
    }
    tx.delete(roomRef);
  });
}

export async function allocateStudentToRoom({ hostelId, studentId, roomId, bedNumber }, isDemo = false) {
  const cleanBed = bedNumber.trim();
  if (!cleanBed) throw new Error('Please choose a bed label (e.g., Bed A).');

  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      const student = draft.students.find((s) => s.id === studentId && s.hostelId === hostelId);
      if (!student) throw new Error('Student not found.');

      const targetRoom = draft.rooms.find((r) => r.id === roomId && r.hostelId === hostelId);
      if (!targetRoom) throw new Error('Target room not found.');
      if (targetRoom.status === 'Maintenance') {
        throw new Error(`Room ${targetRoom.roomNumber} is currently under maintenance.`);
      }

      const duplicateBed = draft.students.some(
        (s) =>
          s.hostelId === hostelId &&
          s.id !== studentId &&
          s.roomId === roomId &&
          s.bedNumber?.toLowerCase() === cleanBed.toLowerCase() &&
          s.accountStatus === 'Active'
      );
      if (duplicateBed) {
        throw new Error(`${cleanBed} in Room ${targetRoom.roomNumber} is already assigned.`);
      }

      const sameRoom = student.roomId === roomId;
      if (!sameRoom && targetRoom.occupiedBeds >= targetRoom.totalCapacity) {
        throw new Error(`Room ${targetRoom.roomNumber} has no available beds.`);
      }

      // Decrement old room if transferring
      if (student.roomId && !sameRoom) {
        const oldRoom = draft.rooms.find((r) => r.id === student.roomId);
        if (oldRoom) {
          oldRoom.occupiedBeds = Math.max(0, oldRoom.occupiedBeds - 1);
          oldRoom.availableBeds = Math.max(0, oldRoom.totalCapacity - oldRoom.occupiedBeds);
          oldRoom.status = computeRoomStatus(oldRoom);
        }
      }

      if (!sameRoom) {
        targetRoom.occupiedBeds += 1;
        targetRoom.availableBeds = Math.max(0, targetRoom.totalCapacity - targetRoom.occupiedBeds);
        targetRoom.status = computeRoomStatus(targetRoom);
      }

      student.roomId = targetRoom.id;
      student.roomNumber = targetRoom.roomNumber;
      student.bedNumber = cleanBed;
      if (!student.monthlyFee) {
        student.monthlyFee = targetRoom.monthlyRent;
      }

      draft.activityLogs.unshift({
        id: generateShortId('ACT'),
        hostelId,
        actor: 'Warden',
        action: `Allocated ${student.fullName} to Room ${targetRoom.roomNumber} (${cleanBed})`,
        category: 'room',
        createdAt: new Date().toISOString(),
      });
      return draft;
    });
    return;
  }

  await runTransaction(db, async (tx) => {
    const stuRef = doc(db, 'students', studentId);
    const targetRef = doc(db, 'rooms', roomId);
    const stuSnap = await tx.get(stuRef);
    const targetSnap = await tx.get(targetRef);

    if (!stuSnap.exists()) throw new Error('Student not found.');
    if (!targetSnap.exists()) throw new Error('Target room not found.');

    const stu = stuSnap.data();
    const target = targetSnap.data();
    if (target.status === 'Maintenance') {
      throw new Error(`Room ${target.roomNumber} is under maintenance.`);
    }

    const sameRoom = stu.roomId === roomId;
    if (!sameRoom && Number(target.occupiedBeds || 0) >= Number(target.totalCapacity || 0)) {
      throw new Error(`Room ${target.roomNumber} is already full.`);
    }

    if (stu.roomId && !sameRoom) {
      const oldRef = doc(db, 'rooms', stu.roomId);
      const oldSnap = await tx.get(oldRef);
      if (oldSnap.exists()) {
        const oldData = oldSnap.data();
        const occ = Math.max(0, Number(oldData.occupiedBeds || 0) - 1);
        tx.update(oldRef, {
          occupiedBeds: occ,
          availableBeds: Math.max(0, Number(oldData.totalCapacity || 0) - occ),
          status: computeRoomStatus({ ...oldData, occupiedBeds: occ }),
        });
      }
    }

    if (!sameRoom) {
      const nextOcc = Number(target.occupiedBeds || 0) + 1;
      tx.update(targetRef, {
        occupiedBeds: nextOcc,
        availableBeds: Math.max(0, Number(target.totalCapacity || 0) - nextOcc),
        status: computeRoomStatus({ ...target, occupiedBeds: nextOcc }),
      });
    }

    tx.update(stuRef, {
      roomId,
      roomNumber: target.roomNumber,
      bedNumber: cleanBed,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function removeStudentFromRoom({ hostelId, studentId }, isDemo = false) {
  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      const student = draft.students.find((s) => s.id === studentId && s.hostelId === hostelId);
      if (!student || !student.roomId) return draft;
      const room = draft.rooms.find((r) => r.id === student.roomId);
      if (room) {
        room.occupiedBeds = Math.max(0, room.occupiedBeds - 1);
        room.availableBeds = Math.max(0, room.totalCapacity - room.occupiedBeds);
        room.status = computeRoomStatus(room);
      }
      student.roomId = '';
      student.roomNumber = '';
      student.bedNumber = '';
      return draft;
    });
    return;
  }

  await runTransaction(db, async (tx) => {
    const stuRef = doc(db, 'students', studentId);
    const stuSnap = await tx.get(stuRef);
    if (!stuSnap.exists() || !stuSnap.data().roomId) return;
    const oldRef = doc(db, 'rooms', stuSnap.data().roomId);
    const oldSnap = await tx.get(oldRef);
    if (oldSnap.exists()) {
      const oldData = oldSnap.data();
      const occ = Math.max(0, Number(oldData.occupiedBeds || 0) - 1);
      tx.update(oldRef, {
        occupiedBeds: occ,
        availableBeds: Math.max(0, Number(oldData.totalCapacity || 0) - occ),
        status: computeRoomStatus({ ...oldData, occupiedBeds: occ }),
      });
    }
    tx.update(stuRef, { roomId: '', roomNumber: '', bedNumber: '', updatedAt: serverTimestamp() });
  });
}
