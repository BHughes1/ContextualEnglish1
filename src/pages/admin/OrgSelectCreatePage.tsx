import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { db, functions } from '../../firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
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
      console.log("Starting Organization creation...");

      // 1. Create Org Doc
      const orgRef = doc(db, 'organizations', slug);
      await setDoc(orgRef, {
        name: orgName,
        slug,
        createdAt: serverTimestamp(),
        defaultLanguage: 'es',
        defaultCountry: 'Mexico'
      });
      console.log("Firestore Org document created.");

      // 2. Set Admin Role
      console.log("Calling Cloud Function: setUserOrgAndRole...");
      const setRoleFn = httpsCallable(functions, 'setUserOrgAndRole');
      
      const result = await setRoleFn({ 
        targetUserEmail: user.email, 
        orgId: slug, 
        role: 'orgAdmin',
        isBootstrap: true // Special flag for demo
      });
      console.log("Cloud Function success:", result.data);

      // 3. Refresh Token to get new Claims (orgId, role)
      console.log("Refreshing user token...");
      await user.getIdToken(true);
      await refreshUser();
      
      console.log("Redirecting to dashboard...");
      navigate('/dashboard');
    } catch (err: any) {
      console.error("Organization Creation Failed:", err);
      setError(err.message || 'Failed to create organization. Check console for details.');
    } finally {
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
        <Input label="Organization Name" value={orgName} onChange={e => setOrgName(e.target.value)} required />
        <Input label="Slug (ID)" value={slug} onChange={e => setSlug(e.target.value.toLowerCase())} required placeholder="e.g. springfield-high" />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Creating...' : 'Create & Join as Admin'}
        </Button>
      </form>
    </div>
  );
};