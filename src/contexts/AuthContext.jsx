import { createContext, useContext, useEffect, useState } from 'react';
import {
  loginAsDemoRole,
  loginWithEmail,
  logoutUser,
  registerStudentWithInvite,
  registerWardenAndHostel,
  subscribeAuthSession,
  updateHostelSettings,
} from '../services/authService';
import { isFirebaseConfigured } from '../services/firebase';
import { resetDemoDb } from '../services/demoStore';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [hostel, setHostel] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = subscribeAuthSession((session) => {
      setUser(session.user);
      setHostel(session.hostel);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const login = async (credentials) => {
    const session = await loginWithEmail(credentials);
    setUser(session.user);
    setHostel(session.hostel);
    return session;
  };

  const loginDemo = async (role) => {
    const session = await loginAsDemoRole(role);
    setUser(session.user);
    setHostel(session.hostel);
    return session;
  };

  const registerWarden = async (payload) => {
    const session = await registerWardenAndHostel(payload);
    setUser(session.user);
    setHostel(session.hostel);
    return session;
  };

  const registerStudent = async (payload) => {
    const session = await registerStudentWithInvite(payload);
    setUser(session.user);
    setHostel(session.hostel);
    return session;
  };

  const logout = async () => {
    await logoutUser();
    setUser(null);
    setHostel(null);
  };

  const saveHostel = async (updates) => {
    if (!hostel?.id) return null;
    const updated = await updateHostelSettings(hostel.id, updates, Boolean(user?.isDemo));
    setHostel(updated);
    return updated;
  };

  const resetDemo = () => {
    const fresh = resetDemoDb();
    if (user?.isDemo) {
      const updatedUser = fresh.users.find((u) => u.uid === user.uid) || fresh.users[0];
      const updatedHostel = fresh.hostels.find((h) => h.id === updatedUser.hostelId) || fresh.hostels[0];
      setUser({ ...updatedUser, isDemo: true });
      setHostel(updatedHostel);
    }
    return fresh;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        hostel,
        loading,
        isDemo: Boolean(user?.isDemo || !isFirebaseConfigured),
        isFirebaseConfigured,
        login,
        loginDemo,
        registerWarden,
        registerStudent,
        logout,
        saveHostel,
        setHostel,
        resetDemo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
