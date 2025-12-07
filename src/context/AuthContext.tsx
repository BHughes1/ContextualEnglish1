import React, { createContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import type { User, IdTokenResult } from 'firebase/auth';
import { auth } from '../firebase';
import { UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  orgId: string | null;
  loading: boolean;
  refreshClaims: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  role: null,
  orgId: null,
  loading: true,
  refreshClaims: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Helper to extract claims from the user object
  // forceRefresh: true forces a network call to update the token
  const updateClaims = async (u: User, forceRefresh: boolean = false) => {
    try {
      const tokenResult: IdTokenResult = await u.getIdTokenResult(forceRefresh);
      const newRole = (tokenResult.claims.role as UserRole) || null;
      const newOrgId = (tokenResult.claims.orgId as string) || null;
      
      setRole(newRole);
      setOrgId(newOrgId);
      
      console.log(`[AuthContext] Claims updated. Role: ${newRole}, OrgId: ${newOrgId}`);
    } catch (e) {
      console.error("[AuthContext] Error parsing token claims", e);
      setRole(null);
      setOrgId(null);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currUser) => {
      setUser(currUser);
      if (currUser) {
        // Initial load: don't force refresh, just get cached or fresh token
        await updateClaims(currUser, false);
      } else {
        setRole(null);
        setOrgId(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const refreshClaims = async () => {
    if (auth.currentUser) {
      console.log("[AuthContext] Forcing token refresh to fetch new claims...");
      // Await strictly ensures next line of code in component only runs after claims are updated locally
      await updateClaims(auth.currentUser, true);
    }
  };

  return (
    <AuthContext.Provider value={{ user, role, orgId, loading, refreshClaims }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};