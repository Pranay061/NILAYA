import { DEFAULT_SLA_HOURS, DEFAULT_TIMEZONE } from './constants';
import { getTodayYmdInTimezone, toDate } from './formatters';

/**
 * Difference in calendar days between base YYYY-MM-DD and target YYYY-MM-DD.
 */
export function calendarDayDiff(baseYmd, targetYmd) {
  const [by, bm, bd] = baseYmd.split('-').map(Number);
  const [ty, tm, td] = targetYmd.split('-').map(Number);
  const baseUtc = Date.UTC(by, bm - 1, bd);
  const targetUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((targetUtc - baseUtc) / (1000 * 60 * 60 * 24));
}

/**
 * Pure calculation for fee status and reminder stage based on amounts & current date in hostel timezone.
 */
export function computeFeeState(fee, { now = new Date(), timeZone = DEFAULT_TIMEZONE } = {}) {
  const totalAmount = Number(fee.totalAmount || 0);
  const amountPaid = Number(fee.amountPaid || 0);
  const remainingBalance = Math.max(0, totalAmount - amountPaid);

  if (remainingBalance <= 0 && totalAmount > 0) {
    return {
      status: 'Paid',
      remainingBalance: 0,
      daysUntilDue: 0,
      reminderStage: null,
    };
  }

  const todayYmd = getTodayYmdInTimezone(timeZone, now);
  const dueYmd = String(fee.dueDate || '').slice(0, 10);
  const daysUntilDue = dueYmd ? calendarDayDiff(todayYmd, dueYmd) : 0;

  let status = amountPaid > 0 ? 'Partially Paid' : 'Pending';
  let reminderStage = null;

  if (dueYmd && daysUntilDue < 0) {
    status = 'Overdue';
    reminderStage = 'overdue';
  } else if (dueYmd && daysUntilDue === 0) {
    reminderStage = 'due_today';
  } else if (dueYmd && daysUntilDue <= 2) {
    reminderStage = 'due_2d';
  } else if (dueYmd && daysUntilDue <= 5) {
    reminderStage = 'due_5d';
  }

  return {
    status,
    remainingBalance,
    daysUntilDue,
    reminderStage,
  };
}

/**
 * Compute room occupancy status automatically based on capacity, occupied beds, and maintenance flag.
 */
export function computeRoomStatus(room) {
  if (room.manualMaintenance || room.status === 'Maintenance') return 'Maintenance';
  const cap = Number(room.totalCapacity || 0);
  const occ = Number(room.occupiedBeds || 0);
  if (occ <= 0) return 'Available';
  if (occ >= cap) return 'Fully Occupied';
  return 'Partially Occupied';
}

/**
 * Compute complaint SLA breach status and elapsed hours for accountability tracking.
 */
export function computeComplaintSla(complaint, slaConfig = DEFAULT_SLA_HOURS, now = new Date()) {
  const created = toDate(complaint.createdAt) || now;
  const resolved = complaint.resolvedAt ? toDate(complaint.resolvedAt) : null;
  const end = complaint.status === 'Resolved' && resolved ? resolved : now;
  const elapsedHours = Math.max(0, (end.getTime() - created.getTime()) / (1000 * 60 * 60));
  const targetHours = Number(slaConfig[complaint.priority] || DEFAULT_SLA_HOURS.Medium);
  const isResolved = complaint.status === 'Resolved';
  const isBreached = !isResolved && elapsedHours > targetHours;

  return {
    elapsedHours: Number(elapsedHours.toFixed(1)),
    targetHours,
    isBreached,
    isApproaching: !isResolved && !isBreached && elapsedHours >= targetHours * 0.75,
  };
}
