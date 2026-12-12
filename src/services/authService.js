import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  collection,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './firebase';
import { getDemoDb, getDemoSession, resetDemoDb, setDemoSession, updateDemoDb } from './demoStore';
import { DEFAULT_SLA_HOURS, DEFAULT_TIMEZONE, ROLES } from '../utils/constants';
import { generateShortId } from '../utils/formatters';

function friendlyAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists.';
  }
  if (code === 'auth/weak-password') {
    return 'Password should be at least 6 characters long.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed login attempts. Please wait a moment and try again.';
  }
  return err?.message || 'Authentication failed. Please try again.';
}

export async function loginWithEmail({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  if (!isFirebaseConfigured) {
    const demoDb = getDemoDb();
    const user = demoDb.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user) {
      throw new Error(
        'Demo mode: account not found. Use Demo Warden/Student shortcuts or register a new account.'
      );
    }
    if (user.password && user.password !== password) {
      throw new Error('Invalid email or password.');
    }
    const hostel = demoDb.hostels.find((h) => h.id === user.hostelId) || null;
    setDemoSession({ ...user, isDemo: true });
    return { user: { ...user, isDemo: true }, hostel };
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
    const userSnap = await getDoc(doc(db, 'users', cred.user.uid));
    if (!userSnap.exists()) {
      throw new Error('User profile not found in database.');
    }
    const user = { uid: cred.user.uid, ...userSnap.data(), isDemo: false };
    const hostelSnap = await getDoc(doc(db, 'hostels', user.hostelId));
    const hostel = hostelSnap.exists() ? { id: hostelSnap.id, ...hostelSnap.data() } : null;
    setDemoSession(null);
    return { user, hostel };
  } catch (err) {
    throw new Error(friendlyAuthError(err));
  }
}

export async function loginAsDemoRole(role) {
  const demoDb = getDemoDb();
  const targetEmail = role === ROLES.WARDEN ? 'warden@nilaya.demo' : 'aarav@nilaya.demo';
  const user =
    demoDb.users.find((u) => u.email === targetEmail) ||
    demoDb.users.find((u) => u.role === role);

  if (!user) {
    const fresh = resetDemoDb();
    const fallback = fresh.users.find((u) => u.role === role);
    const hostel = fresh.hostels.find((h) => h.id === fallback.hostelId) || null;
    setDemoSession({ ...fallback, isDemo: true });
    return { user: { ...fallback, isDemo: true }, hostel };
  }

  const hostel = demoDb.hostels.find((h) => h.id === user.hostelId) || null;
  setDemoSession({ ...user, isDemo: true });
  return { user: { ...user, isDemo: true }, hostel };
}

export async function registerWardenAndHostel(payload) {
  const email = payload.email.trim().toLowerCase();
  const inviteCode = `NIL-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${new Date().getFullYear()}`;

  if (!isFirebaseConfigured) {
    const demoDb = getDemoDb();
    if (demoDb.users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error('An account with this email already exists.');
    }
    const hostelId = generateShortId('HST').toLowerCase();
    const uid = generateShortId('WRD').toLowerCase();

    const hostel = {
      id: hostelId,
      name: payload.hostelName.trim(),
      address: payload.hostelAddress.trim(),
      contactPhone: payload.phone.trim(),
      contactEmail: email,
      inviteCode,
      defaultMonthlyFee: Number(payload.defaultMonthlyFee || 7000),
      defaultDueDay: 10,
      timezone: DEFAULT_TIMEZONE,
      slaHours: { ...DEFAULT_SLA_HOURS },
      facilities: ['High-Speed Wi-Fi', '24x7 Power Backup', 'RO Drinking Water', 'CCTV Security'],
      ownerUid: uid,
      createdAt: new Date().toISOString(),
    };

    const user = {
      uid,
      name: payload.fullName.trim(),
      email,
      password: payload.password,
      role: ROLES.WARDEN,
      hostelId,
      phone: payload.phone.trim(),
      avatarUrl: '',
      createdAt: new Date().toISOString(),
    };

    updateDemoDb((draft) => {
      draft.hostels.push(hostel);
      draft.users.push(user);
      return draft;
    });

    const sessionUser = { ...user, isDemo: true };
    delete sessionUser.password;
    setDemoSession(sessionUser);
    return { user: sessionUser, hostel };
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, payload.password);
    const uid = cred.user.uid;
    const hostelId = `hst-${uid.slice(0, 8)}-${Date.now().toString(36)}`;

    const hostelData = {
      name: payload.hostelName.trim(),
      address: payload.hostelAddress.trim(),
      contactPhone: payload.phone.trim(),
      contactEmail: email,
      inviteCode,
      defaultMonthlyFee: Number(payload.defaultMonthlyFee || 7000),
      defaultDueDay: 10,
      timezone: DEFAULT_TIMEZONE,
      slaHours: { ...DEFAULT_SLA_HOURS },
      facilities: ['High-Speed Wi-Fi', '24x7 Power Backup', 'RO Drinking Water', 'CCTV Security'],
      ownerUid: uid,
      createdAt: serverTimestamp(),
    };

    const userData = {
      uid,
      name: payload.fullName.trim(),
      email,
      role: ROLES.WARDEN,
      hostelId,
      phone: payload.phone.trim(),
      avatarUrl: '',
      createdAt: serverTimestamp(),
    };

    // Write hostel first so Firestore rules getAfter() confirms ownership
    await setDoc(doc(db, 'hostels', hostelId), hostelData);
    await setDoc(doc(db, 'invitations', inviteCode), {
      code: inviteCode,
      hostelId,
      hostelName: hostelData.name,
      defaultMonthlyFee: hostelData.defaultMonthlyFee,
      active: true,
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'users', uid), userData);

    setDemoSession(null);
    return {
      user: { ...userData, isDemo: false },
      hostel: { id: hostelId, ...hostelData },
    };
  } catch (err) {
    throw new Error(friendlyAuthError(err));
  }
}

export async function registerStudentWithInvite(payload) {
  const email = payload.email.trim().toLowerCase();
  const inviteCode = payload.inviteCode.trim().toUpperCase();

  if (!isFirebaseConfigured) {
    const demoDb = getDemoDb();
    if (demoDb.users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error('An account with this email already exists.');
    }
    const hostel = demoDb.hostels.find((h) => h.inviteCode?.toUpperCase() === inviteCode);
    if (!hostel) {
      throw new Error('Invalid hostel invitation code. Please verify the code from your warden.');
    }

    const uid = generateShortId('USR').toLowerCase();
    const studentId = generateShortId('STU').toLowerCase();
    const regNo =
      payload.registrationNumber?.trim() ||
      `NIL-${new Date().getFullYear()}-${String(demoDb.students.length + 1).padStart(3, '0')}`;

    const studentRecord = {
      id: studentId,
      userId: uid,
      hostelId: hostel.id,
      hostelName: hostel.name,
      fullName: payload.fullName.trim(),
      registrationNumber: regNo,
      email,
      mobile: payload.mobile.trim(),
      gender: payload.gender || 'Male',
      courseOrOccupation: payload.courseOrOccupation?.trim() || '',
      institution: payload.institution?.trim() || '',
      parentName: payload.parentName?.trim() || '',
      parentMobile: payload.parentMobile?.trim() || '',
      emergencyContact: payload.emergencyContact?.trim() || payload.parentMobile?.trim() || '',
      joiningDate: new Date().toISOString().slice(0, 10),
      roomId: '',
      roomNumber: '',
      bedNumber: '',
      monthlyFee: Number(hostel.defaultMonthlyFee || 7500),
      avatarUrl: '',
      accountStatus: 'Active',
      createdAt: new Date().toISOString(),
    };

    const user = {
      uid,
      name: payload.fullName.trim(),
      email,
      password: payload.password,
      role: ROLES.STUDENT, // Enforced strictly as student
      hostelId: hostel.id,
      studentId,
      phone: payload.mobile.trim(),
      avatarUrl: '',
      createdAt: new Date().toISOString(),
    };

    updateDemoDb((draft) => {
      draft.students.unshift(studentRecord);
      draft.users.push(user);
      draft.notifications.unshift({
        id: generateShortId('NTF'),
        hostelId: hostel.id,
        recipientUid: hostel.ownerUid,
        recipientRole: 'warden',
        type: 'student_registered',
        title: 'New Student Registered',
        message: `${studentRecord.fullName} joined ${hostel.name} using invite code ${inviteCode}.`,
        link: `/warden/students/${studentId}`,
        relatedId: studentId,
        read: false,
        createdAt: new Date().toISOString(),
      });
      draft.activityLogs.unshift({
        id: generateShortId('ACT'),
        hostelId: hostel.id,
        actor: studentRecord.fullName,
        action: `Joined hostel via invite code ${inviteCode}`,
        category: 'student',
        createdAt: new Date().toISOString(),
      });
      return draft;
    });

    const sessionUser = { ...user, isDemo: true };
    delete sessionUser.password;
    setDemoSession(sessionUser);
    return { user: sessionUser, hostel };
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, payload.password);
    const uid = cred.user.uid;

    const inviteSnap = await getDoc(doc(db, 'invitations', inviteCode));
    if (!inviteSnap.exists() || inviteSnap.data().active === false) {
      await cred.user.delete().catch(() => {});
      throw new Error('Invalid or expired hostel invitation code.');
    }

    const invite = inviteSnap.data();
    const hostelId = invite.hostelId;
    const studentId = `stu-${uid}`;
    const regNo = payload.registrationNumber?.trim() || `NIL-${Date.now().toString().slice(-5)}`;

    // Enforce role: 'student' — never allow self-elevation
    const userData = {
      uid,
      name: payload.fullName.trim(),
      email,
      role: ROLES.STUDENT,
      hostelId,
      studentId,
      phone: payload.mobile.trim(),
      avatarUrl: '',
      createdAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'users', uid), userData);

    await setDoc(doc(db, 'students', studentId), {
      userId: uid,
      hostelId,
      hostelName: invite.hostelName || '',
      fullName: payload.fullName.trim(),
      registrationNumber: regNo,
      email,
      mobile: payload.mobile.trim(),
      gender: payload.gender || 'Male',
      courseOrOccupation: payload.courseOrOccupation?.trim() || '',
      institution: payload.institution?.trim() || '',
      parentName: payload.parentName?.trim() || '',
      parentMobile: payload.parentMobile?.trim() || '',
      emergencyContact: payload.emergencyContact?.trim() || payload.parentMobile?.trim() || '',
      joiningDate: new Date().toISOString().slice(0, 10),
      roomId: '',
      roomNumber: '',
      bedNumber: '',
      monthlyFee: Number(invite.defaultMonthlyFee || 7500),
      avatarUrl: '',
      accountStatus: 'Active',
      createdAt: serverTimestamp(),
    });

    const hostelSnap = await getDoc(doc(db, 'hostels', hostelId));
    const hostel = hostelSnap.exists() ? { id: hostelSnap.id, ...hostelSnap.data() } : null;

    if (hostel?.ownerUid) {
      await setDoc(doc(collection(db, 'notifications')), {
        hostelId,
        recipientUid: hostel.ownerUid,
        recipientRole: 'warden',
        type: 'student_registered',
        title: 'New Student Registered',
        message: `${payload.fullName.trim()} joined via invite code ${inviteCode}.`,
        link: `/warden/students/${studentId}`,
        relatedId: studentId,
        read: false,
        createdAt: serverTimestamp(),
      });
    }

    setDemoSession(null);
    return { user: { ...userData, isDemo: false }, hostel };
  } catch (err) {
    throw new Error(friendlyAuthError(err));
  }
}

export async function sendPasswordReset(email) {
  if (!isFirebaseConfigured) {
    const demoDb = getDemoDb();
    const exists = demoDb.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!exists) {
      throw new Error('No demo account found for this email address.');
    }
    return { ok: true, demo: true };
  }
  try {
    await sendPasswordResetEmail(auth, email.trim().toLowerCase());
    return { ok: true, demo: false };
  } catch (err) {
    throw new Error(friendlyAuthError(err));
  }
}

export async function logoutUser() {
  setDemoSession(null);
  if (isFirebaseConfigured && auth?.currentUser) {
    await signOut(auth);
  }
}

export async function updateHostelSettings(hostelId, updates, isDemo = false) {
  if (isDemo || !isFirebaseConfigured) {
    let updated = null;
    updateDemoDb((draft) => {
      draft.hostels = draft.hostels.map((h) => {
        if (h.id === hostelId) {
          updated = { ...h, ...updates };
          return updated;
        }
        return h;
      });
      return draft;
    });
    return updated;
  }

  const ref = doc(db, 'hostels', hostelId);
  await updateDoc(ref, { ...updates, updatedAt: serverTimestamp() });
  const snap = await getDoc(ref);
  return { id: snap.id, ...snap.data() };
}

export async function regenerateInviteCode(hostelId, hostelName, defaultMonthlyFee, isDemo = false) {
  const newCode = `NIL-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${new Date().getFullYear()}`;
  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      draft.hostels = draft.hostels.map((h) =>
        h.id === hostelId ? { ...h, inviteCode: newCode } : h
      );
      return draft;
    });
    return newCode;
  }

  await updateDoc(doc(db, 'hostels', hostelId), { inviteCode: newCode });
  await setDoc(doc(db, 'invitations', newCode), {
    code: newCode,
    hostelId,
    hostelName,
    defaultMonthlyFee: Number(defaultMonthlyFee || 7500),
    active: true,
    createdAt: serverTimestamp(),
  });
  return newCode;
}

export function subscribeAuthSession(callback) {
  const demoSession = getDemoSession();
  if (!isFirebaseConfigured || demoSession?.isDemo) {
    if (demoSession) {
      const demoDb = getDemoDb();
      const freshUser = demoDb.users.find((u) => u.uid === demoSession.uid) || demoSession;
      const hostel = demoDb.hostels.find((h) => h.id === freshUser.hostelId) || null;
      callback({ user: { ...freshUser, isDemo: true }, hostel });
    } else {
      callback({ user: null, hostel: null });
    }
    return () => {};
  }

  return onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      const fallbackDemo = getDemoSession();
      if (fallbackDemo?.isDemo) {
        const demoDb = getDemoDb();
        const hostel = demoDb.hostels.find((h) => h.id === fallbackDemo.hostelId) || null;
        callback({ user: fallbackDemo, hostel });
        return;
      }
      callback({ user: null, hostel: null });
      return;
    }

    try {
      const userSnap = await getDoc(doc(db, 'users', fbUser.uid));
      if (!userSnap.exists()) {
        callback({ user: null, hostel: null });
        return;
      }
      const user = { uid: fbUser.uid, ...userSnap.data(), isDemo: false };
      const hostelSnap = await getDoc(doc(db, 'hostels', user.hostelId));
      const hostel = hostelSnap.exists() ? { id: hostelSnap.id, ...hostelSnap.data() } : null;
      callback({ user, hostel });
    } catch {
      callback({ user: null, hostel: null });
    }
  });
}

export async function fetchHostelUsers(hostelId, isDemo = false) {
  if (isDemo || !isFirebaseConfigured) {
    return getDemoDb().users.filter((u) => u.hostelId === hostelId);
  }
  const snap = await getDocs(query(collection(db, 'users'), where('hostelId', '==', hostelId)));
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
}
