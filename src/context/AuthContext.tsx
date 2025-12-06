import React, { createContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, IdTokenResult } from 'firebase/auth';
import { auth } from '../firebase';
import { UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  orgId: string | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  role: null,
  orgId: null,
  loading: true,
  refreshUser: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const parseToken = async (u: User) => {
    try {
      const tokenResult: IdTokenResult = await u.getIdTokenResult(true);
      setRole((tokenResult.claims.role as UserRole) || null);
      setOrgId((tokenResult.claims.orgId as string) || null);
    } catch (e) {
      console.error("Error parsing token", e);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currUser) => {
      setUser(currUser);
      if (currUser) {
        await parseToken(currUser);
      } else {
        setRole(null);
        setOrgId(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const refreshUser = async () => {
    if (user) await parseToken(user);
  };

  return (
    <AuthContext.Provider value={{ user, role, orgId, loading, refreshUser }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
