import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { callApi } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';

export const OrgSelectCreatePage: React.FC = () => {
  const { user, refreshClaims, orgId } = useAuth();
  const navigate = useNavigate();
  
  const [orgName, setOrgName] = useState('');
  const [slug, setSlug] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  // 1. Auto-redirect if OrgId is already present (e.g. after success or reload)
  // This prevents the page from staying open if the user is already setup.
  useEffect(() => {
    if (orgId) {
      console.log("[OrgCreate] OrgId detected, redirecting to dashboard...");
      navigate('/dashboard', { replace: true });
    }
  }, [orgId, navigate]);

  // 2. Explicit Submit Handler (NO auto-calls in useEffect)
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Guard: Prevent double-submission or submission without user
    if (isSaving || !user) return;
    
    setIsSaving(true);
    setError('');

    try {
      console.log("[OrgCreate] Starting submission...");

      // A. Create Org Document in Firestore
      // Note: We use the manual slug as ID. Ensure valid characters in real app.
      const safeSlug = slug.toLowerCase().replace(/[^a-z0-9-]/g, '');
      if (!safeSlug) throw new Error("Invalid Organization ID");

      const orgRef = doc(db, 'organizations', safeSlug);
      await setDoc(orgRef, {
        name: orgName,
        slug: safeSlug,
        createdAt: serverTimestamp(),
        defaultLanguage: 'es',
        defaultCountry: 'Mexico'
      });
      console.log("[OrgCreate] Firestore doc created.");

      // B. Call API to set Admin Role
      // This is the ONE explicit call. It will not run again unless user clicks again.
      await callApi('/api/setUserOrgAndRole', { 
        targetUserEmail: user.email, 
        orgId: safeSlug, 
        role: 'orgAdmin',
        isBootstrap: true 
      });
      console.log("[OrgCreate] API call successful.");

      // C. Refresh Claims to update AuthContext
      // This updates the 'orgId' in context, which triggers the useEffect above to navigate.
      await refreshClaims();
      
      // Fallback navigation (in case useEffect is slow or race condition)
      navigate('/dashboard');

    } catch (err: any) {
      console.error("[OrgCreate] Error:", err);
      setError(err.message || 'Failed to create organization.');
      // Only stop saving flag on error. On success, we navigate away, so we want to block interaction.
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto bg-white p-8 rounded shadow mt-10">
      <h2 className="text-2xl font-bold mb-4">Create Organization</h2>
      <p className="mb-6 text-gray-600">Start a new school environment.</p>
      
      {error && (
        <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-sm border border-red-200">
          Error: {error}
        </div>
      )}

      {/* Form with explicit onSubmit. No onClick on the button needed. */}
      <form onSubmit={handleCreate}>
        <Input 
          label="Organization Name" 
          value={orgName} 
          onChange={e => setOrgName(e.target.value)} 
          required 
          disabled={isSaving}
          placeholder="My School"
        />
        <Input 
          label="Slug (ID)" 
          value={slug} 
          onChange={e => setSlug(e.target.value)} 
          required 
          placeholder="e.g. springfield-high" 
          disabled={isSaving}
        />
        <div className="text-xs text-gray-500 mb-4 -mt-2">
          This will be your unique URL identifier. Lowercase letters and hyphens only.
        </div>

        <Button type="submit" disabled={isSaving} className="w-full">
          {isSaving ? 'Setting up...' : 'Create & Join as Admin'}
        </Button>
      </form>
    </div>
  );
};