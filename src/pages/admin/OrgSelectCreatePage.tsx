import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { callApi } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';

export const OrgSelectCreatePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [orgName, setOrgName] = useState('');
  const [slug, setSlug] = useState('');
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setLoading(true);
    setError('');

    try {
      console.log("Starting Organization creation flow...");

      // 1. Create Org Doc directly in Firestore
      // Note: Rules must allow auth users to create orgs if they don't have one yet, 
      // or we assume this is open registration.
      const orgRef = doc(db, 'organizations', slug);
      await setDoc(orgRef, {
        name: orgName,
        slug,
        createdAt: serverTimestamp(),
        defaultLanguage: 'es',
        defaultCountry: 'Mexico'
      });
      console.log("Firestore Org document created.");

      // 2. Call API to set Admin Role
      console.log("Calling API: /api/setUserOrgAndRole...");
      await callApi('/api/setUserOrgAndRole', { 
        targetUserEmail: user.email, 
        orgId: slug, 
        role: 'orgAdmin',
        isBootstrap: true 
      });
      console.log("API returned success (200).");

      // 3. Force Refresh Token to get new Claims (orgId, role)
      // This is critical so the UI knows the user is now an admin.
      console.log("Refreshing user claims...");
      await refreshUser();
      console.log("Claims refreshed.");

      // 4. Navigate
      console.log("Navigating to dashboard...");
      navigate('/dashboard');

    } catch (err: any) {
      console.error("Organization Creation Failed:", err);
      setError(err.message || 'Failed to create organization.');
      // Do NOT navigate away if error
    } finally {
      // Always stop spinner
      setLoading(false);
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

      <form onSubmit={handleCreate}>
        <Input 
          label="Organization Name" 
          value={orgName} 
          onChange={e => setOrgName(e.target.value)} 
          required 
          disabled={loading}
        />
        <Input 
          label="Slug (ID)" 
          value={slug} 
          onChange={e => setSlug(e.target.value.toLowerCase())} 
          required 
          placeholder="e.g. springfield-high" 
          disabled={loading}
        />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Setting up Organization...' : 'Create & Join as Admin'}
        </Button>
      </form>
    </div>
  );
};