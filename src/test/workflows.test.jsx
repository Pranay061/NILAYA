import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { getDemoDb, resetDemoDb } from '../services/demoStore';
import {
  loginAsDemoRole,
  registerStudentWithInvite,
  registerWardenAndHostel,
} from '../services/authService';
import {
  generateMonthlyFeeRecords,
  runAutomatedFeeDeadlineCheck,
  submitStudentPaymentProof,
  verifyStudentPayment,
} from '../services/feeService';
import { createComplaint, updateComplaint } from '../services/complaintService';
import { createAnnouncement, isAnnouncementForStudent } from '../services/announcementService';
import { allocateStudentToRoom, createRoom } from '../services/roomService';
import { computeFeeState } from '../utils/feeStatus';
import { AuthProvider } from '../contexts/AuthContext';
import { ProtectedRoute } from '../routes/ProtectedRoute';
import { ROLES } from '../utils/constants';

describe('NILAYA End-to-End Workflows', () => {
  beforeEach(() => {
    localStorage.clear();
    resetDemoDb();
  });

  it('Workflow 1: Student joins via warden invite code and never gets warden role', async () => {
    await expect(
      registerStudentWithInvite({
        fullName: 'Invalid Test',
        email: 'bad@test.com',
        password: 'password123',
        mobile: '9876543211',
        inviteCode: 'WRONG-CODE',
      })
    ).rejects.toThrow(/Invalid hostel invitation code/i);

    const { user, hostel } = await registerStudentWithInvite({
      fullName: 'Meera Krishnan',
      email: 'meera@nilaya.demo',
      password: 'password123',
      mobile: '9876543211',
      inviteCode: 'NILAYA-2026',
    });

    expect(user.role).toBe(ROLES.STUDENT);
    expect(hostel.id).toBe('hostel-nilaya-01');
    const db = getDemoDb();
    expect(db.students.some((s) => s.email === 'meera@nilaya.demo')).toBe(true);
    expect(db.notifications.some((n) => n.recipientRole === 'warden' && n.type === 'student_registered')).toBe(true);
  });

  it('Workflow 2: Smart fee generation, overdue detection, duplicate-free reminders, proof upload & verification', async () => {
    const dbBefore = getDemoDb();
    const targetStudent = dbBefore.students[0];

    // Generate next month fee with a past due date to verify automatic overdue marking
    const created = await generateMonthlyFeeRecords(
      {
        hostelId: 'hostel-nilaya-01',
        monthKey: '2027-01',
        dueDate: '2025-01-10',
        students: [targetStudent],
      },
      true
    );
    expect(created).toBe(1);

    const res1 = await runAutomatedFeeDeadlineCheck('hostel-nilaya-01', 'Asia/Kolkata', true);
    expect(res1.remindersSent).toBeGreaterThanOrEqual(1);

    // Second run must NOT create duplicate reminder logs
    const res2 = await runAutomatedFeeDeadlineCheck('hostel-nilaya-01', 'Asia/Kolkata', true);
    expect(res2.remindersSent).toBe(0);

    const feeRec = getDemoDb().feeRecords.find(
      (f) => f.studentId === targetStudent.id && f.monthKey === '2027-01'
    );
    expect(feeRec.status).toBe('Overdue');

    await submitStudentPaymentProof(
      {
        hostelId: 'hostel-nilaya-01',
        feeRecord: feeRec,
        amount: feeRec.remainingBalance,
        method: 'UPI',
        transactionRef: 'UTR-TEST-999',
        receiptUrl: 'data:text/plain;base64,dGVzdA==',
      },
      true
    );

    const pendingPay = getDemoDb().payments.find((p) => p.transactionRef === 'UTR-TEST-999');
    expect(pendingPay.verificationStatus).toBe('pending');

    await verifyStudentPayment({ payment: pendingPay, approved: true }, true);

    const updatedFee = getDemoDb().feeRecords.find((f) => f.id === feeRec.id);
    expect(updatedFee.status).toBe('Paid');
    expect(updatedFee.remainingBalance).toBe(0);

    // Verify pure due-date state helper
    const stateDueToday = computeFeeState(
      { totalAmount: 6000, amountPaid: 0, dueDate: '2026-12-10' },
      { now: new Date('2026-12-10T10:00:00+05:30') }
    );
    expect(stateDueToday.reminderStage).toBe('due_today');
  });

  it('Workflow 3 & 4: Portal complaint + manual WhatsApp complaint & status resolution', async () => {
    const portalCmp = await createComplaint(
      {
        hostelId: 'hostel-nilaya-01',
        studentId: 'stu-01',
        userId: 'demo-student-1',
        studentName: 'Aarav Sharma',
        roomNumber: '101',
        category: 'Wi-Fi issues',
        subject: 'Router down',
        description: 'No internet since 9 PM',
        reportingChannel: 'Student Portal',
        priority: 'High',
      },
      true
    );

    const manualCmp = await createComplaint(
      {
        hostelId: 'hostel-nilaya-01',
        studentId: 'stu-02',
        userId: 'demo-student-2',
        studentName: 'Rohan Verma',
        roomNumber: '101',
        category: 'Water problems',
        subject: 'Tap leaking',
        description: 'Reported via WhatsApp photo',
        reportingChannel: 'WhatsApp',
        priority: 'Medium',
      },
      true
    );

    expect(portalCmp.ticketId).toMatch(/^TKT-/);
    expect(manualCmp.reportingChannel).toBe('WhatsApp');

    await updateComplaint(
      portalCmp.id,
      { status: 'Resolved', wardenResponse: 'Replaced router power adapter.' },
      true
    );

    const db = getDemoDb();
    const updated = db.complaints.find((c) => c.id === portalCmp.id);
    expect(updated.status).toBe('Resolved');
    expect(db.notifications.some((n) => n.recipientUid === 'demo-student-1' && n.type === 'complaint_resolved')).toBe(true);
  });

  it('Workflow 5: Targeted announcement delivery & student notifications', async () => {
    const dbBefore = getDemoDb();
    await createAnnouncement(
      {
        hostelId: 'hostel-nilaya-01',
        title: 'Room 101 Inspection',
        message: 'AC servicing at 4 PM.',
        category: 'Hostel maintenance',
        priority: 'Important',
        audienceType: 'Specific rooms',
        audienceTargets: ['101'],
        createdBy: 'Rajeshwar Rao',
      },
      dbBefore.students,
      true
    );

    const db = getDemoDb();
    const ann = db.announcements.find((a) => a.title === 'Room 101 Inspection');
    const stu101 = db.students.find((s) => s.roomNumber === '101');
    const stu201 = db.students.find((s) => s.roomNumber === '201');

    expect(isAnnouncementForStudent(ann, stu101, db.rooms)).toBe(true);
    expect(isAnnouncementForStudent(ann, stu201, db.rooms)).toBe(false);
  });

  it('Workflow 6: Room creation, bed allocation, duplicate bed & capacity protection', async () => {
    const newRoom = await createRoom(
      'hostel-nilaya-01',
      {
        roomNumber: '401',
        floor: '4th Floor',
        roomType: 'Single',
        totalCapacity: 1,
        monthlyRent: 12000,
      },
      true
    );

    await allocateStudentToRoom(
      {
        hostelId: 'hostel-nilaya-01',
        studentId: 'stu-12',
        roomId: newRoom.id,
        bedNumber: 'Bed A',
      },
      true
    );

    await expect(
      allocateStudentToRoom(
        {
          hostelId: 'hostel-nilaya-01',
          studentId: 'stu-11',
          roomId: newRoom.id,
          bedNumber: 'Bed A',
        },
        true
      )
    ).rejects.toThrow(/already assigned/i);

    const updatedRoom = getDemoDb().rooms.find((r) => r.id === newRoom.id);
    expect(updatedRoom.occupiedBeds).toBe(1);
    expect(updatedRoom.status).toBe('Fully Occupied');
  });

  it('Workflow 7: Role-based route protection & multi-hostel tenant isolation', async () => {
    // Second hostel registration must be isolated
    const { hostel: secondHostel } = await registerWardenAndHostel({
      fullName: 'Anita Desai',
      email: 'anita@skylinepg.in',
      password: 'password123',
      phone: '9845099887',
      hostelName: 'Skyline Women PG',
      hostelAddress: 'Indiranagar, Bengaluru',
      defaultMonthlyFee: 9000,
    });
    expect(secondHostel.id).not.toBe('hostel-nilaya-01');

    // Sign in as Demo Student and verify ProtectedRoute blocks /warden/dashboard
    await loginAsDemoRole(ROLES.STUDENT);

    render(
      <MemoryRouter initialEntries={['/warden/dashboard']}>
        <AuthProvider>
          <Routes>
            <Route element={<ProtectedRoute allowedRole={ROLES.WARDEN} />}>
              <Route path="/warden/dashboard" element={<div>Secret Warden Area</div>} />
            </Route>
            <Route path="/student/dashboard" element={<div>Student Safe Area</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Student Safe Area')).toBeInTheDocument();
    expect(screen.queryByText('Secret Warden Area')).not.toBeInTheDocument();
  });
});
