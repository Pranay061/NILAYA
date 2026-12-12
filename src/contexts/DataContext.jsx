import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { subscribeStudents, subscribeMyStudentProfile } from '../services/studentService';
import { subscribeRooms } from '../services/roomService';
import { subscribeFeeRecords, subscribePayments, subscribeActivityLogs } from '../services/feeService';
import { subscribeComplaints } from '../services/complaintService';
import { subscribeAnnouncements } from '../services/announcementService';
import { subscribeNotifications } from '../services/notificationService';
import { ROLES } from '../utils/constants';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { user, hostel } = useAuth();
  const [students, setStudents] = useState([]);
  const [myStudent, setMyStudent] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [feeRecords, setFeeRecords] = useState([]);
  const [payments, setPayments] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);

  const hostelId = user?.hostelId || hostel?.id;
  const isDemo = Boolean(user?.isDemo);
  const isWarden = user?.role === ROLES.WARDEN;
  const isStudent = user?.role === ROLES.STUDENT;

  useEffect(() => {
    if (!user || !hostelId) {
      setStudents([]);
      setMyStudent(null);
      setRooms([]);
      setFeeRecords([]);
      setPayments([]);
      setComplaints([]);
      setAnnouncements([]);
      setNotifications([]);
      setActivityLogs([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    const unsubs = [];

    if (isWarden) {
      unsubs.push(subscribeStudents(hostelId, isDemo, setStudents));
      unsubs.push(subscribeActivityLogs(hostelId, isDemo, setActivityLogs));
    } else if (isStudent) {
      unsubs.push(
        subscribeMyStudentProfile(
          { hostelId, userId: user.uid, studentId: user.studentId, isDemo },
          setMyStudent
        )
      );
    }

    unsubs.push(subscribeRooms(hostelId, isDemo, setRooms));
    unsubs.push(
      subscribeFeeRecords(
        { hostelId, studentUserId: isStudent ? user.uid : null, isDemo },
        setFeeRecords
      )
    );
    unsubs.push(
      subscribePayments(
        { hostelId, studentUserId: isStudent ? user.uid : null, isDemo },
        setPayments
      )
    );
    unsubs.push(
      subscribeComplaints(
        { hostelId, studentUserId: isStudent ? user.uid : null, isDemo },
        setComplaints
      )
    );
    unsubs.push(subscribeAnnouncements(hostelId, isDemo, setAnnouncements));
    unsubs.push(
      subscribeNotifications(
        { hostelId, recipientUid: user.uid, role: user.role, isDemo },
        setNotifications
      )
    );

    const timer = setTimeout(() => setDataLoading(false), 180);

    return () => {
      clearTimeout(timer);
      unsubs.forEach((u) => typeof u === 'function' && u());
    };
  }, [user, hostelId, isDemo, isWarden, isStudent]);

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  return (
    <DataContext.Provider
      value={{
        students,
        myStudent,
        rooms,
        feeRecords,
        payments,
        complaints,
        announcements,
        notifications,
        unreadNotificationsCount,
        activityLogs,
        dataLoading,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useHostelData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useHostelData must be used inside DataProvider');
  return ctx;
}
