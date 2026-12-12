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
  writeBatch,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions, isFirebaseConfigured } from './firebase';
import { getDemoDb, subscribeDemoStore, updateDemoDb } from './demoStore';
import { computeFeeState } from '../utils/feeStatus';
import { generateShortId, getMonthLabel, toDate } from '../utils/formatters';
import { DEFAULT_TIMEZONE } from '../utils/constants';

function sortByNewest(items) {
  return [...items].sort((a, b) => {
    const da = toDate(a.createdAt)?.getTime() || 0;
    const dbTime = toDate(b.createdAt)?.getTime() || 0;
    return dbTime - da;
  });
}

export function subscribeFeeRecords({ hostelId, studentUserId = null, isDemo = false }, callback) {
  if (!hostelId) {
    callback([]);
    return () => {};
  }

  if (isDemo || !isFirebaseConfigured) {
    const read = () =>
      sortByNewest(
        getDemoDb().feeRecords.filter(
          (f) => f.hostelId === hostelId && (!studentUserId || f.userId === studentUserId)
        )
      );
    callback(read());
    return subscribeDemoStore(() => callback(read()));
  }

  const q = studentUserId
    ? query(
        collection(db, 'feeRecords'),
        where('hostelId', '==', hostelId),
        where('userId', '==', studentUserId)
      )
    : query(collection(db, 'feeRecords'), where('hostelId', '==', hostelId));

  return onSnapshot(q, (snap) => {
    callback(sortByNewest(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
  });
}

export function subscribePayments({ hostelId, studentUserId = null, isDemo = false }, callback) {
  if (!hostelId) {
    callback([]);
    return () => {};
  }

  if (isDemo || !isFirebaseConfigured) {
    const read = () =>
      sortByNewest(
        getDemoDb().payments.filter(
          (p) => p.hostelId === hostelId && (!studentUserId || p.userId === studentUserId)
        )
      );
    callback(read());
    return subscribeDemoStore(() => callback(read()));
  }

  const q = studentUserId
    ? query(
        collection(db, 'payments'),
        where('hostelId', '==', hostelId),
        where('userId', '==', studentUserId)
      )
    : query(collection(db, 'payments'), where('hostelId', '==', hostelId));

  return onSnapshot(q, (snap) => {
    callback(sortByNewest(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
  });
}

export function subscribeActivityLogs(hostelId, isDemo, callback) {
  if (!hostelId) {
    callback([]);
    return () => {};
  }

  if (isDemo || !isFirebaseConfigured) {
    const read = () =>
      sortByNewest(getDemoDb().activityLogs.filter((a) => a.hostelId === hostelId)).slice(0, 12);
    callback(read());
    return subscribeDemoStore(() => callback(read()));
  }

  const q = query(collection(db, 'activityLogs'), where('hostelId', '==', hostelId));
  return onSnapshot(q, (snap) => {
    callback(sortByNewest(snap.docs.map((d) => ({ id: d.id, ...d.data() }))).slice(0, 12));
  });
}

export async function generateMonthlyFeeRecords(
  { hostelId, monthKey, dueDate, students, customAmount = null, timeZone = DEFAULT_TIMEZONE },
  isDemo = false
) {
  const monthLabel = getMonthLabel(monthKey);
  const activeStudents = students.filter((s) => s.accountStatus !== 'Inactive');
  if (activeStudents.length === 0) {
    throw new Error('No active students selected to generate fee records.');
  }

  if (isDemo || !isFirebaseConfigured) {
    let createdCount = 0;
    updateDemoDb((draft) => {
      activeStudents.forEach((stu) => {
        const exists = draft.feeRecords.some(
          (f) => f.hostelId === hostelId && f.studentId === stu.id && f.monthKey === monthKey
        );
        if (exists) return;

        const amount = Number(customAmount || stu.monthlyFee || 7500);
        const base = {
          id: `fee-${stu.id}-${monthKey}`,
          hostelId,
          studentId: stu.id,
          userId: stu.userId,
          studentName: stu.fullName,
          registrationNumber: stu.registrationNumber,
          roomNumber: stu.roomNumber || 'Unassigned',
          monthKey,
          monthLabel,
          totalAmount: amount,
          amountPaid: 0,
          dueDate,
          paymentMethod: '',
          receiptRef: '',
          createdAt: new Date().toISOString(),
        };
        const state = computeFeeState(base, { timeZone });
        draft.feeRecords.unshift({ ...base, ...state });
        createdCount += 1;
      });

      if (createdCount > 0) {
        draft.activityLogs.unshift({
          id: generateShortId('ACT'),
          hostelId,
          actor: 'Warden',
          action: `Generated ${createdCount} fee record(s) for ${monthLabel}`,
          category: 'fee',
          createdAt: new Date().toISOString(),
        });
      }
      return draft;
    });
    return createdCount;
  }

  const batch = writeBatch(db);
  let createdCount = 0;
  for (const stu of activeStudents) {
    const docId = `fee-${stu.id}-${monthKey}`;
    const ref = doc(db, 'feeRecords', docId);
    const existing = await getDoc(ref);
    if (existing.exists()) continue;

    const amount = Number(customAmount || stu.monthlyFee || 7500);
    const base = {
      hostelId,
      studentId: stu.id,
      userId: stu.userId,
      studentName: stu.fullName,
      registrationNumber: stu.registrationNumber,
      roomNumber: stu.roomNumber || 'Unassigned',
      monthKey,
      monthLabel,
      totalAmount: amount,
      amountPaid: 0,
      dueDate,
      paymentMethod: '',
      receiptRef: '',
    };
    const state = computeFeeState(base, { timeZone });
    batch.set(ref, { ...base, ...state, createdAt: serverTimestamp() });
    createdCount += 1;
  }
  await batch.commit();
  return createdCount;
}

export async function recordManualPayment(
  { hostelId, feeRecord, amount, method, transactionRef, notes = '', timeZone = DEFAULT_TIMEZONE },
  isDemo = false
) {
  const paidAdd = Number(amount);
  if (!paidAdd || paidAdd <= 0) throw new Error('Payment amount must be greater than zero.');
  if (paidAdd > Number(feeRecord.remainingBalance || 0)) {
    throw new Error(`Amount cannot exceed remaining balance of ₹${feeRecord.remainingBalance}.`);
  }

  const nextPaid = Number(feeRecord.amountPaid || 0) + paidAdd;
  const computed = computeFeeState({ ...feeRecord, amountPaid: nextPaid }, { timeZone });
  const refCode = transactionRef?.trim() || generateShortId('RCP');

  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      draft.feeRecords = draft.feeRecords.map((f) =>
        f.id === feeRecord.id
          ? {
              ...f,
              amountPaid: nextPaid,
              remainingBalance: computed.remainingBalance,
              status: computed.status,
              paymentMethod: method,
              receiptRef: refCode,
              updatedAt: new Date().toISOString(),
            }
          : f
      );

      draft.payments.unshift({
        id: generateShortId('PAY'),
        hostelId,
        feeRecordId: feeRecord.id,
        studentId: feeRecord.studentId,
        userId: feeRecord.userId,
        studentName: feeRecord.studentName,
        monthLabel: feeRecord.monthLabel,
        amount: paidAdd,
        method,
        transactionRef: refCode,
        receiptUrl: '',
        notes,
        verificationStatus: 'verified',
        submittedBy: 'warden',
        verifiedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      });

      draft.notifications.unshift({
        id: generateShortId('NTF'),
        hostelId,
        recipientUid: feeRecord.userId,
        recipientRole: 'student',
        type: 'payment_verified',
        title: 'Payment Recorded & Verified',
        message: `Your ${method} payment of ₹${paidAdd} for ${feeRecord.monthLabel} has been recorded (Ref: ${refCode}).`,
        link: '/student/fees',
        relatedId: feeRecord.id,
        read: false,
        createdAt: new Date().toISOString(),
      });

      draft.activityLogs.unshift({
        id: generateShortId('ACT'),
        hostelId,
        actor: 'Warden',
        action: `Recorded ₹${paidAdd} (${method}) from ${feeRecord.studentName}`,
        category: 'fee',
        createdAt: new Date().toISOString(),
      });

      return draft;
    });
    return;
  }

  await updateDoc(doc(db, 'feeRecords', feeRecord.id), {
    amountPaid: nextPaid,
    remainingBalance: computed.remainingBalance,
    status: computed.status,
    paymentMethod: method,
    receiptRef: refCode,
    updatedAt: serverTimestamp(),
  });

  await addDoc(collection(db, 'payments'), {
    hostelId,
    feeRecordId: feeRecord.id,
    studentId: feeRecord.studentId,
    userId: feeRecord.userId,
    studentName: feeRecord.studentName,
    monthLabel: feeRecord.monthLabel,
    amount: paidAdd,
    method,
    transactionRef: refCode,
    receiptUrl: '',
    notes,
    verificationStatus: 'verified',
    submittedBy: 'warden',
    verifiedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
  });

  await addDoc(collection(db, 'notifications'), {
    hostelId,
    recipientUid: feeRecord.userId,
    recipientRole: 'student',
    type: 'payment_verified',
    title: 'Payment Recorded & Verified',
    message: `Your ${method} payment of ₹${paidAdd} for ${feeRecord.monthLabel} has been recorded.`,
    link: '/student/fees',
    relatedId: feeRecord.id,
    read: false,
    createdAt: serverTimestamp(),
  });
}

export async function submitStudentPaymentProof(
  { hostelId, feeRecord, amount, method, transactionRef, receiptUrl, notes = '' },
  isDemo = false
) {
  const paidAmount = Number(amount);
  if (!paidAmount || paidAmount <= 0) throw new Error('Enter a valid payment amount.');
  if (paidAmount > Number(feeRecord.remainingBalance || 0)) {
    throw new Error(`Amount cannot exceed remaining balance of ₹${feeRecord.remainingBalance}.`);
  }

  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      const hostel = draft.hostels.find((h) => h.id === hostelId);
      const payId = generateShortId('PAY');
      draft.payments.unshift({
        id: payId,
        hostelId,
        feeRecordId: feeRecord.id,
        studentId: feeRecord.studentId,
        userId: feeRecord.userId,
        studentName: feeRecord.studentName,
        monthLabel: feeRecord.monthLabel,
        amount: paidAmount,
        method,
        transactionRef: transactionRef.trim(),
        receiptUrl: receiptUrl || '',
        notes,
        verificationStatus: 'pending',
        submittedBy: 'student',
        createdAt: new Date().toISOString(),
      });

      if (hostel?.ownerUid) {
        draft.notifications.unshift({
          id: generateShortId('NTF'),
          hostelId,
          recipientUid: hostel.ownerUid,
          recipientRole: 'warden',
          type: 'payment_submitted',
          title: 'Payment Proof Awaiting Verification',
          message: `${feeRecord.studentName} uploaded ₹${paidAmount} (${method}) proof for ${feeRecord.monthLabel}.`,
          link: '/warden/fees',
          relatedId: payId,
          read: false,
          createdAt: new Date().toISOString(),
        });
      }

      draft.activityLogs.unshift({
        id: generateShortId('ACT'),
        hostelId,
        actor: feeRecord.studentName,
        action: `Submitted ₹${paidAmount} payment proof for ${feeRecord.monthLabel}`,
        category: 'fee',
        createdAt: new Date().toISOString(),
      });
      return draft;
    });
    return;
  }

  const payRef = await addDoc(collection(db, 'payments'), {
    hostelId,
    feeRecordId: feeRecord.id,
    studentId: feeRecord.studentId,
    userId: feeRecord.userId,
    studentName: feeRecord.studentName,
    monthLabel: feeRecord.monthLabel,
    amount: paidAmount,
    method,
    transactionRef: transactionRef.trim(),
    receiptUrl: receiptUrl || '',
    notes,
    verificationStatus: 'pending',
    submittedBy: 'student',
    createdAt: serverTimestamp(),
  });

  const hostelSnap = await getDoc(doc(db, 'hostels', hostelId));
  const ownerUid = hostelSnap.exists() ? hostelSnap.data().ownerUid : null;
  if (ownerUid) {
    await addDoc(collection(db, 'notifications'), {
      hostelId,
      recipientUid: ownerUid,
      recipientRole: 'warden',
      type: 'payment_submitted',
      title: 'Payment Proof Awaiting Verification',
      message: `${feeRecord.studentName} uploaded ₹${paidAmount} (${method}) proof for ${feeRecord.monthLabel}.`,
      link: '/warden/fees',
      relatedId: payRef.id,
      read: false,
      createdAt: serverTimestamp(),
    });
  }
}

export async function verifyStudentPayment(
  { payment, approved, rejectionReason = '', timeZone = DEFAULT_TIMEZONE },
  isDemo = false
) {
  if (isDemo || !isFirebaseConfigured) {
    updateDemoDb((draft) => {
      draft.payments = draft.payments.map((p) =>
        p.id === payment.id
          ? {
              ...p,
              verificationStatus: approved ? 'verified' : 'rejected',
              rejectionReason: approved ? '' : rejectionReason,
              verifiedAt: new Date().toISOString(),
            }
          : p
      );

      if (approved) {
        draft.feeRecords = draft.feeRecords.map((f) => {
          if (f.id !== payment.feeRecordId) return f;
          const nextPaid = Math.min(Number(f.totalAmount), Number(f.amountPaid || 0) + Number(payment.amount));
          const computed = computeFeeState({ ...f, amountPaid: nextPaid }, { timeZone });
          return {
            ...f,
            amountPaid: nextPaid,
            remainingBalance: computed.remainingBalance,
            status: computed.status,
            paymentMethod: payment.method,
            receiptRef: payment.transactionRef,
            updatedAt: new Date().toISOString(),
          };
        });
      }

      draft.notifications.unshift({
        id: generateShortId('NTF'),
        hostelId: payment.hostelId,
        recipientUid: payment.userId,
        recipientRole: 'student',
        type: approved ? 'payment_verified' : 'payment_rejected',
        title: approved ? 'Payment Receipt Verified' : 'Payment Receipt Rejected',
        message: approved
          ? `Your ₹${payment.amount} payment for ${payment.monthLabel} has been verified.`
          : `Your ₹${payment.amount} receipt was rejected.${rejectionReason ? ` Reason: ${rejectionReason}` : ''}`,
        link: '/student/fees',
        relatedId: payment.feeRecordId,
        read: false,
        createdAt: new Date().toISOString(),
      });

      draft.activityLogs.unshift({
        id: generateShortId('ACT'),
        hostelId: payment.hostelId,
        actor: 'Warden',
        action: `${approved ? 'Verified' : 'Rejected'} ₹${payment.amount} receipt from ${payment.studentName}`,
        category: 'fee',
        createdAt: new Date().toISOString(),
      });

      return draft;
    });
    return;
  }

  await updateDoc(doc(db, 'payments', payment.id), {
    verificationStatus: approved ? 'verified' : 'rejected',
    rejectionReason: approved ? '' : rejectionReason,
    verifiedAt: serverTimestamp(),
  });

  if (approved) {
    const feeRef = doc(db, 'feeRecords', payment.feeRecordId);
    const feeSnap = await getDoc(feeRef);
    if (feeSnap.exists()) {
      const f = feeSnap.data();
      const nextPaid = Math.min(Number(f.totalAmount), Number(f.amountPaid || 0) + Number(payment.amount));
      const computed = computeFeeState({ ...f, amountPaid: nextPaid }, { timeZone });
      await updateDoc(feeRef, {
        amountPaid: nextPaid,
        remainingBalance: computed.remainingBalance,
        status: computed.status,
        paymentMethod: payment.method,
        receiptRef: payment.transactionRef,
        updatedAt: serverTimestamp(),
      });
    }
  }

  await addDoc(collection(db, 'notifications'), {
    hostelId: payment.hostelId,
    recipientUid: payment.userId,
    recipientRole: 'student',
    type: approved ? 'payment_verified' : 'payment_rejected',
    title: approved ? 'Payment Receipt Verified' : 'Payment Receipt Rejected',
    message: approved
      ? `Your ₹${payment.amount} payment for ${payment.monthLabel} has been verified.`
      : `Your ₹${payment.amount} receipt was rejected.${rejectionReason ? ` Reason: ${rejectionReason}` : ''}`,
    link: '/student/fees',
    relatedId: payment.feeRecordId,
    read: false,
    createdAt: serverTimestamp(),
  });
}

export async function runAutomatedFeeDeadlineCheck(hostelId, timeZone = DEFAULT_TIMEZONE, isDemo = false) {
  if (!isDemo && isFirebaseConfigured && functions) {
    const fn = httpsCallable(functions, 'runFeeDeadlineCheck');
    const res = await fn();
    return res.data;
  }

  let updatedCount = 0;
  let remindersSent = 0;

  updateDemoDb((draft) => {
    const hostel = draft.hostels.find((h) => h.id === hostelId);
    const tz = hostel?.timezone || timeZone || DEFAULT_TIMEZONE;

    draft.feeRecords = draft.feeRecords.map((fee) => {
      if (fee.hostelId !== hostelId) return fee;
      const computed = computeFeeState(fee, { timeZone: tz });
      if (computed.status !== fee.status || computed.remainingBalance !== fee.remainingBalance) {
        if (computed.status === 'Overdue' && fee.status !== 'Overdue') {
          updatedCount += 1;
        }
      }

      if (computed.reminderStage && computed.remainingBalance > 0) {
        const logId = `${fee.id}_${computed.reminderStage}`;
        const alreadyLogged = draft.reminderLogs.some((l) => l.id === logId);
        if (!alreadyLogged) {
          remindersSent += 1;
          draft.reminderLogs.push({
            id: logId,
            hostelId,
            feeRecordId: fee.id,
            studentId: fee.studentId,
            userId: fee.userId,
            reminderType: computed.reminderStage,
            sentAt: new Date().toISOString(),
            timezone: tz,
          });

          const titleMap = {
            overdue: 'Hostel Fee Overdue',
            due_today: 'Hostel Fee Due Today',
            due_2d: 'Fee Deadline Approaching',
            due_5d: 'Upcoming Hostel Fee Reminder',
          };

          draft.notifications.unshift({
            id: generateShortId('NTF'),
            hostelId,
            recipientUid: fee.userId,
            recipientRole: 'student',
            type: computed.reminderStage === 'overdue' ? 'fee_overdue' : 'fee_reminder',
            title: titleMap[computed.reminderStage],
            message: `Your ${fee.monthLabel} balance of ₹${computed.remainingBalance} (Due: ${fee.dueDate}).`,
            link: '/student/fees',
            relatedId: fee.id,
            read: false,
            createdAt: new Date().toISOString(),
          });
        }
      }

      return {
        ...fee,
        status: computed.status,
        remainingBalance: computed.remainingBalance,
      };
    });

    return draft;
  });

  return { updatedCount, remindersSent };
}
