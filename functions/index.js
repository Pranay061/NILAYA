const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();

const DEFAULT_TIMEZONE = 'Asia/Kolkata';

/**
 * Format a Date object into YYYY-MM-DD in a specific IANA timezone.
 */
function formatDateInTimezone(date, timeZone = DEFAULT_TIMEZONE) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

/**
 * Difference in calendar days between two YYYY-MM-DD strings (target - base).
 */
function calendarDayDiff(baseYmd, targetYmd) {
  const [by, bm, bd] = baseYmd.split('-').map(Number);
  const [ty, tm, td] = targetYmd.split('-').map(Number);
  const baseUtc = Date.UTC(by, bm - 1, bd);
  const targetUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((targetUtc - baseUtc) / (1000 * 60 * 60 * 24));
}

/**
 * Send push notification via FCM if the user has registered browser tokens.
 */
async function sendPushToUser(uid, title, body, link = '/') {
  if (!uid) return;
  const userSnap = await db.collection('users').doc(uid).get();
  if (!userSnap.exists) return;
  const tokens = userSnap.data().fcmTokens || [];
  if (!Array.isArray(tokens) || tokens.length === 0) return;

  try {
    await admin.messaging().sendEachForMulticast({
      tokens,
      notification: { title, body },
      data: { link },
    });
  } catch (err) {
    console.warn('FCM send warning:', err.message);
  }
}

/**
 * Create a deduplicated notification + reminderLog entry inside a transaction/batch.
 */
async function dispatchFeeReminder({ fee, hostel, reminderType, title, message }) {
  const logId = `${fee.id}_${reminderType}`;
  const logRef = db.collection('reminderLogs').doc(logId);
  const existing = await logRef.get();
  if (existing.exists) return false;

  const batch = db.batch();
  const notifRef = db.collection('notifications').doc();

  batch.set(logRef, {
    id: logId,
    hostelId: fee.hostelId,
    feeRecordId: fee.id,
    studentId: fee.studentId,
    userId: fee.userId || null,
    reminderType,
    sentAt: admin.firestore.FieldValue.serverTimestamp(),
    timezone: hostel?.timezone || DEFAULT_TIMEZONE,
  });

  batch.set(notifRef, {
    hostelId: fee.hostelId,
    recipientUid: fee.userId || fee.studentId,
    recipientRole: 'student',
    type: reminderType === 'overdue' ? 'fee_overdue' : 'fee_reminder',
    title,
    message,
    link: '/student/fees',
    relatedId: fee.id,
    read: false,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  // Also alert warden when fee transitions to overdue
  if (reminderType === 'overdue' && hostel?.ownerUid) {
    const wardenNotifRef = db.collection('notifications').doc();
    batch.set(wardenNotifRef, {
      hostelId: fee.hostelId,
      recipientUid: hostel.ownerUid,
      recipientRole: 'warden',
      type: 'fee_overdue',
      title: 'Student Fee Marked Overdue',
      message: `${fee.studentName} (${fee.monthLabel}) has an overdue balance of ₹${fee.remainingBalance}.`,
      link: '/warden/fees',
      relatedId: fee.id,
      read: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  await batch.commit();
  await sendPushToUser(fee.userId, title, message, '/student/fees');
  return true;
}

/**
 * Core due-date evaluation shared between scheduled cron and callable manual check.
 */
async function evaluateHostelFeeDeadlines(targetHostelId = null) {
  const now = new Date();
  const hostelsQuery = targetHostelId
    ? await db.collection('hostels').where(admin.firestore.FieldPath.documentId(), '==', targetHostelId).get()
    : await db.collection('hostels').get();

  let updatedCount = 0;
  let remindersSent = 0;

  for (const hostelDoc of hostelsQuery.docs) {
    const hostel = { id: hostelDoc.id, ...hostelDoc.data() };
    const tz = hostel.timezone || DEFAULT_TIMEZONE;
    const todayYmd = formatDateInTimezone(now, tz);

    const feesSnap = await db
      .collection('feeRecords')
      .where('hostelId', '==', hostel.id)
      .where('status', 'in', ['Pending', 'Partially Paid', 'Overdue'])
      .get();

    for (const feeDoc of feesSnap.docs) {
      const fee = { id: feeDoc.id, ...feeDoc.data() };
      const remaining = Math.max(0, Number(fee.totalAmount || 0) - Number(fee.amountPaid || 0));
      if (remaining <= 0) continue;

      const dueYmd = (fee.dueDate || '').slice(0, 10);
      if (!dueYmd) continue;

      const daysUntilDue = calendarDayDiff(todayYmd, dueYmd);

      // Past due date: automatically mark overdue & notify once
      if (daysUntilDue < 0) {
        if (fee.status !== 'Overdue') {
          await feeDoc.ref.update({
            status: 'Overdue',
            remainingBalance: remaining,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
          updatedCount += 1;
        }
        const sent = await dispatchFeeReminder({
          fee: { ...fee, remainingBalance: remaining },
          hostel,
          reminderType: 'overdue',
          title: 'Hostel Fee Overdue',
          message: `Your ${fee.monthLabel} fee of ₹${remaining} was due on ${dueYmd}. Please pay and upload receipt immediately.`,
        });
        if (sent) remindersSent += 1;
      } else if (daysUntilDue === 0) {
        const sent = await dispatchFeeReminder({
          fee,
          hostel,
          reminderType: 'due_today',
          title: 'Hostel Fee Due Today',
          message: `Reminder: Your ${fee.monthLabel} hostel fee balance of ₹${remaining} is due today (${dueYmd}).`,
        });
        if (sent) remindersSent += 1;
      } else if (daysUntilDue <= 2) {
        const sent = await dispatchFeeReminder({
          fee,
          hostel,
          reminderType: 'due_2d',
          title: 'Fee Deadline Approaching',
          message: `Your ${fee.monthLabel} fee of ₹${remaining} is due in ${daysUntilDue} day(s) on ${dueYmd}.`,
        });
        if (sent) remindersSent += 1;
      } else if (daysUntilDue <= 5) {
        const sent = await dispatchFeeReminder({
          fee,
          hostel,
          reminderType: 'due_5d',
          title: 'Upcoming Hostel Fee Reminder',
          message: `Upcoming ${fee.monthLabel} hostel fee of ₹${remaining} is due on ${dueYmd}.`,
        });
        if (sent) remindersSent += 1;
      }
    }
  }

  return { updatedCount, remindersSent };
}

/**
 * Scheduled daily job at 09:00 AM IST to evaluate fee deadlines and dispatch reminders.
 */
exports.scheduledFeeDeadlineCheck = onSchedule(
  {
    schedule: '0 9 * * *',
    timeZone: DEFAULT_TIMEZONE,
    retryCount: 2,
  },
  async () => {
    const result = await evaluateHostelFeeDeadlines();
    console.log('Scheduled fee deadline check complete:', result);
  }
);

/**
 * Callable endpoint so an authorized warden can trigger an immediate deadline check.
 */
exports.runFeeDeadlineCheck = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  const userSnap = await db.collection('users').doc(request.auth.uid).get();
  if (!userSnap.exists || userSnap.data().role !== 'warden') {
    throw new HttpsError('permission-denied', 'Only wardens can run fee deadline checks.');
  }
  return evaluateHostelFeeDeadlines(userSnap.data().hostelId);
});

/**
 * Notify warden when a student submits a complaint.
 */
exports.onComplaintCreated = onDocumentCreated('complaints/{complaintId}', async (event) => {
  const complaint = event.data?.data();
  if (!complaint || complaint.reportingChannel !== 'Student Portal') return;

  const hostelSnap = await db.collection('hostels').doc(complaint.hostelId).get();
  const ownerUid = hostelSnap.exists ? hostelSnap.data().ownerUid : null;
  if (!ownerUid) return;

  const title = `New ${complaint.category} Complaint`;
  const message = `${complaint.studentName} (Room ${complaint.roomNumber || 'N/A'}) raised ticket ${complaint.ticketId}.`;

  await db.collection('notifications').add({
    hostelId: complaint.hostelId,
    recipientUid: ownerUid,
    recipientRole: 'warden',
    type: 'complaint_submitted',
    title,
    message,
    link: '/warden/complaints',
    relatedId: event.params.complaintId,
    read: false,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  await sendPushToUser(ownerUid, title, message, '/warden/complaints');
});

/**
 * Notify student when warden updates complaint status or posts a response.
 */
exports.onComplaintUpdated = onDocumentUpdated('complaints/{complaintId}', async (event) => {
  const before = event.data?.before?.data();
  const after = event.data?.after?.data();
  if (!before || !after || !after.userId) return;

  if (before.status !== after.status || before.wardenResponse !== after.wardenResponse) {
    const title = `Complaint ${after.ticketId} Updated`;
    const message = `Status is now "${after.status}".${after.wardenResponse ? ` Response: ${after.wardenResponse}` : ''}`;

    await db.collection('notifications').add({
      hostelId: after.hostelId,
      recipientUid: after.userId,
      recipientRole: 'student',
      type: after.status === 'Resolved' ? 'complaint_resolved' : 'complaint_updated',
      title,
      message,
      link: '/student/complaints',
      relatedId: event.params.complaintId,
      read: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    await sendPushToUser(after.userId, title, message, '/student/complaints');
  }
});
