export const DEFAULT_TIMEZONE = import.meta.env.VITE_DEFAULT_TIMEZONE || 'Asia/Kolkata';

export const ROLES = {
  WARDEN: 'warden',
  STUDENT: 'student',
};

export const ROOM_TYPES = ['Single', 'Double Sharing', 'Triple Sharing', 'Four Sharing', 'Dormitory'];

export const ROOM_STATUSES = ['Available', 'Partially Occupied', 'Fully Occupied', 'Maintenance'];

export const FEE_STATUSES = ['Paid', 'Pending', 'Partially Paid', 'Overdue'];

export const PAYMENT_METHODS = ['UPI', 'Bank Transfer', 'Cash', 'Card / NEFT'];

export const COMPLAINT_CATEGORIES = [
  'Roommate conflicts',
  'Food quality',
  'Water problems',
  'Electricity problems',
  'Wi-Fi issues',
  'Cleaning problems',
  'Maintenance',
  'Safety concerns',
  'Other',
];

export const COMPLAINT_CHANNELS = [
  'Student Portal',
  'Phone Call',
  'WhatsApp',
  'Direct Visit',
];

export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export const COMPLAINT_STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Reopened',
];

export const ANNOUNCEMENT_CATEGORIES = [
  'Fee reminders',
  'Hostel maintenance',
  'Food menu',
  'Electricity and water interruptions',
  'General notices',
  'Events',
  'Emergency announcements',
];

export const ANNOUNCEMENT_PRIORITIES = ['Normal', 'Important', 'Urgent'];

export const ANNOUNCEMENT_AUDIENCES = [
  'All students',
  'Specific rooms',
  'Specific floors',
  'Selected students',
];

export const DEFAULT_SLA_HOURS = {
  Urgent: 6,
  High: 24,
  Medium: 48,
  Low: 72,
};
