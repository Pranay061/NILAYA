import { addDays, format, subDays, subHours, subMonths } from 'date-fns';
import { DEFAULT_SLA_HOURS, DEFAULT_TIMEZONE } from '../utils/constants';
import { computeFeeState, computeRoomStatus } from '../utils/feeStatus';

const STORAGE_KEY = 'nilaya_demo_db_v1';
const SESSION_KEY = 'nilaya_demo_session_v1';

const listeners = new Set();

function notifyListeners() {
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeDemoStore(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function buildInitialDemoData() {
  const now = new Date();
  const curMonthKey = format(now, 'yyyy-MM');
  const prevMonthKey = format(subMonths(now, 1), 'yyyy-MM');
  const prev2MonthKey = format(subMonths(now, 2), 'yyyy-MM');

  const curMonthLabel = format(now, 'MMMM yyyy');
  const prevMonthLabel = format(subMonths(now, 1), 'MMMM yyyy');
  const prev2MonthLabel = format(subMonths(now, 2), 'MMMM yyyy');

  const yesterdayYmd = format(subDays(now, 1), 'yyyy-MM-dd');
  const todayYmd = format(now, 'yyyy-MM-dd');
  const in2DaysYmd = format(addDays(now, 2), 'yyyy-MM-dd');
  const in4DaysYmd = format(addDays(now, 4), 'yyyy-MM-dd');

  const hostelId = 'hostel-nilaya-01';

  const hostels = [
    {
      id: hostelId,
      name: 'Nilaya Residency & PG',
      address: '42, 4th Block, Koramangala, Bengaluru 560034',
      contactPhone: '+91 98450 11223',
      contactEmail: 'warden@nilayaresidency.in',
      inviteCode: 'NILAYA-2026',
      defaultMonthlyFee: 7500,
      defaultDueDay: 10,
      timezone: DEFAULT_TIMEZONE,
      slaHours: { ...DEFAULT_SLA_HOURS },
      facilities: [
        '200 Mbps Dual-ISP Wi-Fi',
        '3-Time Homely Meals',
        '24x7 DG Power Backup',
        'RO + UV Drinking Water',
        'CCTV & Biometric Gate',
        'Weekly Room Housekeeping',
        'Automatic Laundry Area',
      ],
      ownerUid: 'demo-warden-1',
      createdAt: subMonths(now, 6).toISOString(),
    },
  ];

  const users = [
    {
      uid: 'demo-warden-1',
      name: 'Rajeshwar Rao',
      email: 'warden@nilaya.demo',
      role: 'warden',
      hostelId,
      phone: '+91 98450 11223',
      avatarUrl: '',
      createdAt: subMonths(now, 6).toISOString(),
    },
    {
      uid: 'demo-student-1',
      name: 'Aarav Sharma',
      email: 'aarav@nilaya.demo',
      role: 'student',
      hostelId,
      studentId: 'stu-01',
      phone: '+91 98765 43210',
      avatarUrl: '',
      createdAt: subMonths(now, 4).toISOString(),
    },
  ];

  const rawRooms = [
    { id: 'room-101', hostelId, roomNumber: '101', floor: '1st Floor', roomType: 'Double Sharing', totalCapacity: 2, occupiedBeds: 2, monthlyRent: 8500, manualMaintenance: false },
    { id: 'room-102', hostelId, roomNumber: '102', floor: '1st Floor', roomType: 'Double Sharing', totalCapacity: 2, occupiedBeds: 2, monthlyRent: 8500, manualMaintenance: false },
    { id: 'room-103', hostelId, roomNumber: '103', floor: '1st Floor', roomType: 'Single', totalCapacity: 1, occupiedBeds: 1, monthlyRent: 11000, manualMaintenance: false },
    { id: 'room-201', hostelId, roomNumber: '201', floor: '2nd Floor', roomType: 'Triple Sharing', totalCapacity: 3, occupiedBeds: 2, monthlyRent: 7200, manualMaintenance: false },
    { id: 'room-202', hostelId, roomNumber: '202', floor: '2nd Floor', roomType: 'Triple Sharing', totalCapacity: 3, occupiedBeds: 2, monthlyRent: 7200, manualMaintenance: false },
    { id: 'room-203', hostelId, roomNumber: '203', floor: '2nd Floor', roomType: 'Double Sharing', totalCapacity: 2, occupiedBeds: 1, monthlyRent: 8500, manualMaintenance: false },
    { id: 'room-301', hostelId, roomNumber: '301', floor: '3rd Floor', roomType: 'Double Sharing', totalCapacity: 2, occupiedBeds: 2, monthlyRent: 8500, manualMaintenance: false },
    { id: 'room-302', hostelId, roomNumber: '302', floor: '3rd Floor', roomType: 'Triple Sharing', totalCapacity: 3, occupiedBeds: 0, monthlyRent: 7000, manualMaintenance: false },
    { id: 'room-303', hostelId, roomNumber: '303', floor: '3rd Floor', roomType: 'Single', totalCapacity: 1, occupiedBeds: 0, monthlyRent: 10500, manualMaintenance: true },
  ];

  const rooms = rawRooms.map((r) => ({
    ...r,
    availableBeds: Math.max(0, r.totalCapacity - r.occupiedBeds),
    status: computeRoomStatus(r),
    createdAt: subMonths(now, 6).toISOString(),
  }));

  const studentDefs = [
    { id: 'stu-01', userId: 'demo-student-1', fullName: 'Aarav Sharma', registrationNumber: 'NIL-2026-001', email: 'aarav@nilaya.demo', mobile: '+91 98765 43210', gender: 'Male', courseOrOccupation: 'B.Tech CSE (3rd Year)', institution: 'RV College of Engineering', parentName: 'Vikram Sharma', parentMobile: '+91 98765 11100', emergencyContact: '+91 98765 11101', roomId: 'room-101', roomNumber: '101', bedNumber: 'Bed A', monthlyFee: 8500, joinDaysAgo: 120 },
    { id: 'stu-02', userId: 'demo-student-2', fullName: 'Rohan Verma', registrationNumber: 'NIL-2026-002', email: 'rohan@nilaya.demo', mobile: '+91 98111 22334', gender: 'Male', courseOrOccupation: 'Software Engineer', institution: 'FinTech Labs Pvt Ltd', parentName: 'Suresh Verma', parentMobile: '+91 98111 00991', emergencyContact: '+91 98111 00992', roomId: 'room-101', roomNumber: '101', bedNumber: 'Bed B', monthlyFee: 8500, joinDaysAgo: 115 },
    { id: 'stu-03', userId: 'demo-student-3', fullName: 'Karthik Nair', registrationNumber: 'NIL-2026-003', email: 'karthik@nilaya.demo', mobile: '+91 97400 33445', gender: 'Male', courseOrOccupation: 'MBA Finance', institution: 'Christ University', parentName: 'Madhavan Nair', parentMobile: '+91 97400 11220', emergencyContact: '+91 97400 11221', roomId: 'room-102', roomNumber: '102', bedNumber: 'Bed A', monthlyFee: 8500, joinDaysAgo: 98 },
    { id: 'stu-04', userId: 'demo-student-4', fullName: 'Siddharth Kulkarni', registrationNumber: 'NIL-2026-004', email: 'siddharth@nilaya.demo', mobile: '+91 99001 44556', gender: 'Male', courseOrOccupation: 'M.Tech AI', institution: 'PES University', parentName: 'Prakash Kulkarni', parentMobile: '+91 99001 00112', emergencyContact: '+91 99001 00113', roomId: 'room-102', roomNumber: '102', bedNumber: 'Bed B', monthlyFee: 8500, joinDaysAgo: 90 },
    { id: 'stu-05', userId: 'demo-student-5', fullName: 'Aditya Menon', registrationNumber: 'NIL-2026-005', email: 'aditya@nilaya.demo', mobile: '+91 98860 55667', gender: 'Male', courseOrOccupation: 'Product Designer', institution: 'PixelCraft Studio', parentName: 'Ramesh Menon', parentMobile: '+91 98860 11009', emergencyContact: '+91 98860 11010', roomId: 'room-103', roomNumber: '103', bedNumber: 'Bed A', monthlyFee: 11000, joinDaysAgo: 85 },
    { id: 'stu-06', userId: 'demo-student-6', fullName: 'Devansh Patel', registrationNumber: 'NIL-2026-006', email: 'devansh@nilaya.demo', mobile: '+91 98250 66778', gender: 'Male', courseOrOccupation: 'BBA Honours', institution: 'Jain University', parentName: 'Kiran Patel', parentMobile: '+91 98250 12345', emergencyContact: '+91 98250 12346', roomId: 'room-201', roomNumber: '201', bedNumber: 'Bed A', monthlyFee: 7200, joinDaysAgo: 74 },
    { id: 'stu-07', userId: 'demo-student-7', fullName: 'Pranav Joshi', registrationNumber: 'NIL-2026-007', email: 'pranav@nilaya.demo', mobile: '+91 97650 77889', gender: 'Male', courseOrOccupation: 'Data Analyst', institution: 'QuantEdge Analytics', parentName: 'Milind Joshi', parentMobile: '+91 97650 22331', emergencyContact: '+91 97650 22332', roomId: 'room-201', roomNumber: '201', bedNumber: 'Bed B', monthlyFee: 7200, joinDaysAgo: 62 },
    { id: 'stu-08', userId: 'demo-student-8', fullName: 'Nikhil Reddy', registrationNumber: 'NIL-2026-008', email: 'nikhil@nilaya.demo', mobile: '+91 99490 88990', gender: 'Male', courseOrOccupation: 'B.Com (Final Year)', institution: 'St. Josephs University', parentName: 'Venkat Reddy', parentMobile: '+91 99490 33441', emergencyContact: '+91 99490 33442', roomId: 'room-202', roomNumber: '202', bedNumber: 'Bed A', monthlyFee: 7200, joinDaysAgo: 50 },
    { id: 'stu-09', userId: 'demo-student-9', fullName: 'Harshvardhan Singh', registrationNumber: 'NIL-2026-009', email: 'harsh@nilaya.demo', mobile: '+91 96112 99001', gender: 'Male', courseOrOccupation: 'CA Intermediate', institution: 'ICAI Bengaluru', parentName: 'Rajendra Singh', parentMobile: '+91 96112 44551', emergencyContact: '+91 96112 44552', roomId: 'room-202', roomNumber: '202', bedNumber: 'Bed B', monthlyFee: 7200, joinDaysAgo: 38 },
    { id: 'stu-10', userId: 'demo-student-10', fullName: 'Yashwant Rao', registrationNumber: 'NIL-2026-010', email: 'yashwant@nilaya.demo', mobile: '+91 95380 10102', gender: 'Male', courseOrOccupation: 'Backend Developer', institution: 'CloudScale Systems', parentName: 'Mohan Rao', parentMobile: '+91 95380 55661', emergencyContact: '+91 95380 55662', roomId: 'room-203', roomNumber: '203', bedNumber: 'Bed A', monthlyFee: 8500, joinDaysAgo: 25 },
    { id: 'stu-11', userId: 'demo-student-11', fullName: 'Tanmay Deshmukh', registrationNumber: 'NIL-2026-011', email: 'tanmay@nilaya.demo', mobile: '+91 94220 20203', gender: 'Male', courseOrOccupation: 'B.E. Electronics', institution: 'BMS College of Engineering', parentName: 'Anil Deshmukh', parentMobile: '+91 94220 66771', emergencyContact: '+91 94220 66772', roomId: 'room-301', roomNumber: '301', bedNumber: 'Bed A', monthlyFee: 8500, joinDaysAgo: 12 },
    { id: 'stu-12', userId: 'demo-student-12', fullName: 'Kabir Malhotra', registrationNumber: 'NIL-2026-012', email: 'kabir@nilaya.demo', mobile: '+91 98100 30304', gender: 'Male', courseOrOccupation: 'B.Des UX', institution: 'Srishti Manipal', parentName: 'Sanjay Malhotra', parentMobile: '+91 98100 77881', emergencyContact: '+91 98100 77882', roomId: 'room-301', roomNumber: '301', bedNumber: 'Bed B', monthlyFee: 8500, joinDaysAgo: 3 },
  ];

  const students = studentDefs.map((s) => ({
    ...s,
    hostelId,
    hostelName: 'Nilaya Residency & PG',
    joiningDate: format(subDays(now, s.joinDaysAgo), 'yyyy-MM-dd'),
    avatarUrl: '',
    accountStatus: 'Active',
    createdAt: subDays(now, s.joinDaysAgo).toISOString(),
  }));

  // Build realistic feeRecords across 3 months
  const feeRecords = [];
  const payments = [];

  students.forEach((stu, idx) => {
    // 2 months ago: all paid
    const fee2Id = `fee-${stu.id}-${prev2MonthKey}`;
    feeRecords.push({
      id: fee2Id,
      hostelId,
      studentId: stu.id,
      userId: stu.userId,
      studentName: stu.fullName,
      registrationNumber: stu.registrationNumber,
      roomNumber: stu.roomNumber,
      monthKey: prev2MonthKey,
      monthLabel: prev2MonthLabel,
      totalAmount: stu.monthlyFee,
      amountPaid: stu.monthlyFee,
      remainingBalance: 0,
      dueDate: `${prev2MonthKey}-10`,
      status: 'Paid',
      paymentMethod: idx % 2 === 0 ? 'UPI' : 'Bank Transfer',
      receiptRef: `RCP-${prev2MonthKey.replace('-', '')}-${100 + idx}`,
      createdAt: subMonths(now, 2).toISOString(),
    });
    payments.push({
      id: `pay-${fee2Id}`,
      hostelId,
      feeRecordId: fee2Id,
      studentId: stu.id,
      userId: stu.userId,
      studentName: stu.fullName,
      monthLabel: prev2MonthLabel,
      amount: stu.monthlyFee,
      method: idx % 2 === 0 ? 'UPI' : 'Bank Transfer',
      transactionRef: `UTR${prev2MonthKey.replace('-', '')}${800 + idx}`,
      receiptUrl: '',
      verificationStatus: 'verified',
      submittedBy: 'student',
      verifiedAt: subMonths(now, 2).toISOString(),
      createdAt: subMonths(now, 2).toISOString(),
    });

    // Previous month: 10 paid, 2 overdue/partial for realism
    const fee1Id = `fee-${stu.id}-${prevMonthKey}`;
    const prevPaid = idx < 10 ? stu.monthlyFee : idx === 10 ? 4000 : 0;
    const prevBase = {
      id: fee1Id,
      hostelId,
      studentId: stu.id,
      userId: stu.userId,
      studentName: stu.fullName,
      registrationNumber: stu.registrationNumber,
      roomNumber: stu.roomNumber,
      monthKey: prevMonthKey,
      monthLabel: prevMonthLabel,
      totalAmount: stu.monthlyFee,
      amountPaid: prevPaid,
      dueDate: `${prevMonthKey}-10`,
      paymentMethod: prevPaid > 0 ? 'UPI' : '',
      receiptRef: prevPaid > 0 ? `RCP-${prevMonthKey.replace('-', '')}-${200 + idx}` : '',
      createdAt: subMonths(now, 1).toISOString(),
    };
    const prevComputed = computeFeeState(prevBase, { now });
    feeRecords.push({ ...prevBase, ...prevComputed });
    if (prevPaid > 0) {
      payments.push({
        id: `pay-${fee1Id}`,
        hostelId,
        feeRecordId: fee1Id,
        studentId: stu.id,
        userId: stu.userId,
        studentName: stu.fullName,
        monthLabel: prevMonthLabel,
        amount: prevPaid,
        method: 'UPI',
        transactionRef: `UTR${prevMonthKey.replace('-', '')}${900 + idx}`,
        receiptUrl: '',
        verificationStatus: 'verified',
        submittedBy: 'student',
        verifiedAt: subMonths(now, 1).toISOString(),
        createdAt: subMonths(now, 1).toISOString(),
      });
    }

    // Current month: mixed Paid, Pending, Partially Paid, Overdue, plus 1 pending receipt verification
    const fee0Id = `fee-${stu.id}-${curMonthKey}`;
    let curPaid = 0;
    let curDue = in2DaysYmd;
    if (idx >= 1 && idx <= 5) {
      curPaid = stu.monthlyFee;
      curDue = todayYmd;
    } else if (idx === 0) {
      // Aarav (Demo Student): due in 2 days, partial paid 3500 so demo student can upload proof for remaining 5000!
      curPaid = 3500;
      curDue = in2DaysYmd;
    } else if (idx === 6 || idx === 7) {
      curPaid = 0;
      curDue = yesterdayYmd; // Overdue!
    } else if (idx === 8) {
      curPaid = 3000;
      curDue = yesterdayYmd; // Overdue partial
    } else {
      curPaid = 0;
      curDue = idx === 9 ? todayYmd : in4DaysYmd;
    }

    const curBase = {
      id: fee0Id,
      hostelId,
      studentId: stu.id,
      userId: stu.userId,
      studentName: stu.fullName,
      registrationNumber: stu.registrationNumber,
      roomNumber: stu.roomNumber,
      monthKey: curMonthKey,
      monthLabel: curMonthLabel,
      totalAmount: stu.monthlyFee,
      amountPaid: curPaid,
      dueDate: curDue,
      paymentMethod: curPaid > 0 ? 'UPI' : '',
      receiptRef: curPaid > 0 ? `RCP-${curMonthKey.replace('-', '')}-${300 + idx}` : '',
      createdAt: subDays(now, 10).toISOString(),
    };
    const curComputed = computeFeeState(curBase, { now });
    feeRecords.push({ ...curBase, ...curComputed });

    if (curPaid > 0) {
      payments.push({
        id: `pay-${fee0Id}`,
        hostelId,
        feeRecordId: fee0Id,
        studentId: stu.id,
        userId: stu.userId,
        studentName: stu.fullName,
        monthLabel: curMonthLabel,
        amount: curPaid,
        method: idx % 3 === 0 ? 'Cash' : 'UPI',
        transactionRef: idx % 3 === 0 ? `CASH-${300 + idx}` : `UPI-${curMonthKey.replace('-', '')}-${300 + idx}`,
        receiptUrl: '',
        verificationStatus: 'verified',
        submittedBy: idx % 3 === 0 ? 'warden' : 'student',
        verifiedAt: subDays(now, 2).toISOString(),
        createdAt: subDays(now, 2).toISOString(),
      });
    }
  });

  // Add a student-submitted pending payment receipt for Room 203 (Yashwant Rao) for Warden to verify
  payments.unshift({
    id: 'pay-pending-demo-1',
    hostelId,
    feeRecordId: `fee-stu-10-${curMonthKey}`,
    studentId: 'stu-10',
    userId: 'demo-student-10',
    studentName: 'Yashwant Rao',
    monthLabel: curMonthLabel,
    amount: 8500,
    method: 'UPI',
    transactionRef: 'UPI-435689012344',
    receiptUrl: 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="420" height="240" viewBox="0 0 420 240"><rect width="420" height="240" rx="16" fill="#f8fafc" stroke="#cbd5e1"/><rect x="20" y="20" width="380" height="52" rx="10" fill="#4f46e5"/><text x="36" y="52" fill="#ffffff" font-family="sans-serif" font-size="18" font-weight="bold">UPI Payment Receipt</text><text x="36" y="108" fill="#0f172a" font-family="sans-serif" font-size="15" font-weight="bold">Paid: ₹8,500 to Nilaya Residency</text><text x="36" y="138" fill="#475569" font-family="sans-serif" font-size="13">UTR / Ref: UPI-435689012344</text><text x="36" y="164" fill="#475569" font-family="sans-serif" font-size="13">From: Yashwant Rao (Room 203)</text><text x="36" y="198" fill="#059669" font-family="sans-serif" font-size="13" font-weight="bold">Status: Awaiting Warden Verification</text></svg>`),
    notes: 'Paid via GPay at 11:20 AM today.',
    verificationStatus: 'pending',
    submittedBy: 'student',
    createdAt: subHours(now, 3).toISOString(),
  });

  const complaints = [
    {
      id: 'cmp-01',
      ticketId: 'TKT-1041',
      hostelId,
      studentId: 'stu-01',
      userId: 'demo-student-1',
      studentName: 'Aarav Sharma',
      roomNumber: '101',
      category: 'Wi-Fi issues',
      subject: 'Frequent Wi-Fi drops on 1st floor east wing',
      description: 'Router near Room 101 disconnects every 20 minutes during evening classes.',
      reportingChannel: 'Student Portal',
      priority: 'High',
      status: 'In Progress',
      assignedTo: 'Ramesh (IT Support)',
      wardenResponse: 'ISP technician scheduled to replace the 1st-floor access point today at 5 PM.',
      privateNotes: 'Vendor ticket #ISP-8892 raised.',
      attachments: [],
      createdAt: subHours(now, 14).toISOString(),
      updatedAt: subHours(now, 4).toISOString(),
    },
    {
      id: 'cmp-02',
      ticketId: 'TKT-1042',
      hostelId,
      studentId: 'stu-06',
      userId: 'demo-student-6',
      studentName: 'Devansh Patel',
      roomNumber: '201',
      category: 'Water problems',
      subject: 'Low hot water pressure in 2nd floor bathroom',
      description: 'Solar geyser water pressure is very low since yesterday morning.',
      reportingChannel: 'WhatsApp',
      priority: 'Urgent',
      status: 'Assigned',
      assignedTo: 'Suresh (Plumber)',
      wardenResponse: 'Plumber Suresh assigned to inspect valve pressure on 2nd floor.',
      privateNotes: 'Reported by Devansh on WhatsApp at 8:15 AM.',
      attachments: [],
      createdAt: subHours(now, 9).toISOString(),
      updatedAt: subHours(now, 5).toISOString(),
    },
    {
      id: 'cmp-03',
      ticketId: 'TKT-1043',
      hostelId,
      studentId: 'stu-03',
      userId: 'demo-student-3',
      studentName: 'Karthik Nair',
      roomNumber: '102',
      category: 'Food quality',
      subject: 'Dinner chapatis were undercooked on Wednesday',
      description: 'Multiple residents on 1st floor noticed dinner chapatis served after 9 PM were cold.',
      reportingChannel: 'Phone Call',
      priority: 'Medium',
      status: 'Under Review',
      assignedTo: 'Mess Supervisor',
      wardenResponse: 'Discussing batch timing with kitchen staff to keep food warm until 9:45 PM.',
      privateNotes: 'Called warden desk directly.',
      attachments: [],
      createdAt: subDays(now, 2).toISOString(),
      updatedAt: subDays(now, 1).toISOString(),
    },
    {
      id: 'cmp-04',
      ticketId: 'TKT-1044',
      hostelId,
      studentId: 'stu-08',
      userId: 'demo-student-8',
      studentName: 'Nikhil Reddy',
      roomNumber: '202',
      category: 'Electricity problems',
      subject: 'Study lamp socket sparking near Bed A',
      description: 'Socket near the study desk trips the MCB when laptop charger is plugged in.',
      reportingChannel: 'Direct Visit',
      priority: 'Urgent',
      status: 'Submitted',
      assignedTo: '',
      wardenResponse: '',
      privateNotes: 'Student visited office after lunch.',
      attachments: [],
      createdAt: subHours(now, 8).toISOString(),
      updatedAt: subHours(now, 8).toISOString(),
    },
    {
      id: 'cmp-05',
      ticketId: 'TKT-1045',
      hostelId,
      studentId: 'stu-06',
      userId: 'demo-student-6',
      studentName: 'Devansh Patel',
      roomNumber: '201',
      category: 'Maintenance',
      subject: 'Wardrobe hinge loose on left door',
      description: 'Top hinge screw came loose and door tilts slightly.',
      reportingChannel: 'Student Portal',
      priority: 'Low',
      status: 'Resolved',
      assignedTo: 'Manoj (Carpenter)',
      wardenResponse: 'Replaced hinge screws and aligned wardrobe door.',
      privateNotes: 'Verified with resident.',
      attachments: [],
      createdAt: subDays(now, 6).toISOString(),
      updatedAt: subDays(now, 4).toISOString(),
      resolvedAt: subDays(now, 4).toISOString(),
    },
    {
      id: 'cmp-06',
      ticketId: 'TKT-1046',
      hostelId,
      studentId: 'stu-01',
      userId: 'demo-student-1',
      studentName: 'Aarav Sharma',
      roomNumber: '101',
      category: 'Cleaning problems',
      subject: 'Corridor mopping missed near staircase',
      description: 'Dust accumulated near the 1st-floor stairwell corner.',
      reportingChannel: 'Student Portal',
      priority: 'Low',
      status: 'Resolved',
      assignedTo: 'Housekeeping Team',
      wardenResponse: 'Deep cleaned the corridor and added checklist sign-off.',
      privateNotes: 'Completed same day.',
      attachments: [],
      createdAt: subDays(now, 12).toISOString(),
      updatedAt: subDays(now, 11).toISOString(),
      resolvedAt: subDays(now, 11).toISOString(),
    },
    {
      id: 'cmp-07',
      ticketId: 'TKT-1047',
      hostelId,
      studentId: 'stu-11',
      userId: 'demo-student-11',
      studentName: 'Tanmay Deshmukh',
      roomNumber: '301',
      category: 'Roommate conflicts',
      subject: 'Late-night calls disturbing sleep schedule',
      description: 'Requesting quiet hours reminder after 11:30 PM on weekdays.',
      reportingChannel: 'Direct Visit',
      priority: 'Medium',
      status: 'Resolved',
      assignedTo: 'Warden Rajeshwar',
      wardenResponse: 'Spoke with both roommates and agreed on quiet hours after 11:30 PM.',
      privateNotes: 'Mediated peacefully.',
      attachments: [],
      createdAt: subMonths(now, 1).toISOString(),
      updatedAt: subDays(subMonths(now, 1), -2).toISOString(),
      resolvedAt: subDays(subMonths(now, 1), -2).toISOString(),
    },
    {
      id: 'cmp-08',
      ticketId: 'TKT-1048',
      hostelId,
      studentId: 'stu-06',
      userId: 'demo-student-6',
      studentName: 'Devansh Patel',
      roomNumber: '201',
      category: 'Wi-Fi issues',
      subject: 'Weak signal in Room 201 corner desk',
      description: 'Signal drops to 1 bar near window desk.',
      reportingChannel: 'WhatsApp',
      priority: 'Medium',
      status: 'Resolved',
      assignedTo: 'Ramesh (IT Support)',
      wardenResponse: 'Adjusted channel width and boosted repeater signal on 2nd floor.',
      privateNotes: 'Room 201 has repeated requests — consider mesh node.',
      attachments: [],
      createdAt: subMonths(now, 2).toISOString(),
      updatedAt: subDays(subMonths(now, 2), -1).toISOString(),
      resolvedAt: subDays(subMonths(now, 2), -1).toISOString(),
    },
  ];

  const announcements = [
    {
      id: 'ann-01',
      hostelId,
      title: `${curMonthLabel} Fee Payment Deadline & UPI Verification`,
      message: `Please settle your ${curMonthLabel} hostel fee on or before the due date and upload your UPI/Bank transfer screenshot under "My Fees" for quick verification.`,
      category: 'Fee reminders',
      priority: 'Important',
      audienceType: 'All students',
      audienceTargets: [],
      expiryDate: format(addDays(now, 15), 'yyyy-MM-dd'),
      attachmentUrl: '',
      published: true,
      readBy: ['demo-student-2', 'demo-student-3'],
      createdBy: 'Rajeshwar Rao',
      createdAt: subDays(now, 2).toISOString(),
    },
    {
      id: 'ann-02',
      hostelId,
      title: 'Scheduled Overhead Tank Cleaning — Sunday 10 AM to 1 PM',
      message: 'Quarterly RO and overhead tank sanitization will take place this Sunday between 10:00 AM and 1:00 PM. Please store water in advance.',
      category: 'Electricity and water interruptions',
      priority: 'Urgent',
      audienceType: 'All students',
      audienceTargets: [],
      expiryDate: format(addDays(now, 5), 'yyyy-MM-dd'),
      attachmentUrl: '',
      published: true,
      readBy: ['demo-student-1'],
      createdBy: 'Rajeshwar Rao',
      createdAt: subHours(now, 16).toISOString(),
    },
    {
      id: 'ann-03',
      hostelId,
      title: 'Updated Weekly Dinner & Sunday Special Menu',
      message: 'Based on student feedback, paneer butter masala and jeera rice have been added to Sunday dinner, and hot phulkas will be served fresh until 9:45 PM.',
      category: 'Food menu',
      priority: 'Normal',
      audienceType: 'All students',
      audienceTargets: [],
      expiryDate: format(addDays(now, 25), 'yyyy-MM-dd'),
      attachmentUrl: '',
      published: true,
      readBy: [],
      createdBy: 'Rajeshwar Rao',
      createdAt: subDays(now, 4).toISOString(),
    },
    {
      id: 'ann-04',
      hostelId,
      title: '1st Floor Wi-Fi Mesh Upgrade Notice',
      message: 'Technicians will upgrade the 1st-floor corridor access point today evening between 5:00 PM and 5:30 PM. Brief 10-minute downtime expected.',
      category: 'Hostel maintenance',
      priority: 'Important',
      audienceType: 'Specific floors',
      audienceTargets: ['1st Floor'],
      expiryDate: format(addDays(now, 2), 'yyyy-MM-dd'),
      attachmentUrl: '',
      published: true,
      readBy: [],
      createdBy: 'Rajeshwar Rao',
      createdAt: subHours(now, 5).toISOString(),
    },
  ];

  const notifications = [
    {
      id: 'notif-w-1',
      hostelId,
      recipientUid: 'demo-warden-1',
      recipientRole: 'warden',
      type: 'payment_submitted',
      title: 'New Payment Receipt Submitted',
      message: 'Yashwant Rao (Room 203) uploaded ₹8,500 UPI receipt for verification.',
      link: '/warden/fees',
      relatedId: 'pay-pending-demo-1',
      read: false,
      createdAt: subHours(now, 3).toISOString(),
    },
    {
      id: 'notif-w-2',
      hostelId,
      recipientUid: 'demo-warden-1',
      recipientRole: 'warden',
      type: 'fee_overdue',
      title: '3 Students Have Overdue Fees',
      message: 'Pranav Joshi, Nikhil Reddy, and Harshvardhan Singh have overdue balances.',
      link: '/warden/fees',
      relatedId: '',
      read: false,
      createdAt: subHours(now, 6).toISOString(),
    },
    {
      id: 'notif-w-3',
      hostelId,
      recipientUid: 'demo-warden-1',
      recipientRole: 'warden',
      type: 'complaint_submitted',
      title: 'Urgent Electrical Complaint (Room 202)',
      message: 'Nikhil Reddy reported sparking socket via Direct Visit (SLA target: 6 hrs).',
      link: '/warden/complaints',
      relatedId: 'cmp-04',
      read: false,
      createdAt: subHours(now, 8).toISOString(),
    },
    {
      id: 'notif-w-4',
      hostelId,
      recipientUid: 'demo-warden-1',
      recipientRole: 'warden',
      type: 'student_registered',
      title: 'New Student Onboarded',
      message: 'Kabir Malhotra joined Room 301 (Bed B) using invite code NILAYA-2026.',
      link: '/warden/students/stu-12',
      relatedId: 'stu-12',
      read: true,
      createdAt: subDays(now, 3).toISOString(),
    },
    {
      id: 'notif-s-1',
      hostelId,
      recipientUid: 'demo-student-1',
      recipientRole: 'student',
      type: 'fee_reminder',
      title: 'Fee Deadline Approaching',
      message: `Your ${curMonthLabel} balance of ₹5,000 is due in 2 days (${in2DaysYmd}).`,
      link: '/student/fees',
      relatedId: `fee-stu-01-${curMonthKey}`,
      read: false,
      createdAt: subHours(now, 4).toISOString(),
    },
    {
      id: 'notif-s-2',
      hostelId,
      recipientUid: 'demo-student-1',
      recipientRole: 'student',
      type: 'complaint_updated',
      title: 'Complaint TKT-1041 Updated',
      message: 'Status changed to "In Progress". Technician scheduled for 5 PM today.',
      link: '/student/complaints',
      relatedId: 'cmp-01',
      read: false,
      createdAt: subHours(now, 4).toISOString(),
    },
    {
      id: 'notif-s-3',
      hostelId,
      recipientUid: 'demo-student-1',
      recipientRole: 'student',
      type: 'announcement',
      title: 'New Announcement: Overhead Tank Cleaning',
      message: 'Sunday 10 AM to 1 PM maintenance scheduled. Please store water.',
      link: '/student/announcements',
      relatedId: 'ann-02',
      read: false,
      createdAt: subHours(now, 16).toISOString(),
    },
  ];

  const reminderLogs = [
    {
      id: `fee-stu-01-${curMonthKey}_due_2d`,
      hostelId,
      feeRecordId: `fee-stu-01-${curMonthKey}`,
      studentId: 'stu-01',
      userId: 'demo-student-1',
      reminderType: 'due_2d',
      sentAt: subHours(now, 4).toISOString(),
      timezone: DEFAULT_TIMEZONE,
    },
  ];

  const activityLogs = [
    {
      id: 'act-1',
      hostelId,
      actor: 'Yashwant Rao',
      action: 'Uploaded ₹8,500 UPI payment receipt for verification',
      category: 'fee',
      createdAt: subHours(now, 3).toISOString(),
    },
    {
      id: 'act-2',
      hostelId,
      actor: 'Rajeshwar Rao',
      action: 'Updated complaint TKT-1041 status to In Progress',
      category: 'complaint',
      createdAt: subHours(now, 4).toISOString(),
    },
    {
      id: 'act-3',
      hostelId,
      actor: 'Rajeshwar Rao',
      action: 'Published notice: 1st Floor Wi-Fi Mesh Upgrade',
      category: 'announcement',
      createdAt: subHours(now, 5).toISOString(),
    },
    {
      id: 'act-4',
      hostelId,
      actor: 'Kabir Malhotra',
      action: 'Registered and assigned to Room 301 (Bed B)',
      category: 'student',
      createdAt: subDays(now, 3).toISOString(),
    },
  ];

  return {
    hostels,
    users,
    students,
    rooms,
    feeRecords,
    payments,
    complaints,
    announcements,
    notifications,
    reminderLogs,
    activityLogs,
  };
}

export function getDemoDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // fallback to fresh seed
  }
  const initial = buildInitialDemoData();
  saveDemoDb(initial);
  return initial;
}

export function saveDemoDb(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
  notifyListeners();
}

export function updateDemoDb(updater) {
  const current = getDemoDb();
  const next = updater(structuredClone(current));
  saveDemoDb(next);
  return next;
}

export function resetDemoDb() {
  const fresh = buildInitialDemoData();
  saveDemoDb(fresh);
  return fresh;
}

export function getDemoSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setDemoSession(user) {
  try {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore
  }
  notifyListeners();
}
