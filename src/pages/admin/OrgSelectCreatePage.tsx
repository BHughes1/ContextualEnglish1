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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    try {
      // 1. Create Org Doc
      const orgRef = doc(db, 'organizations', slug);
      await setDoc(orgRef, {
        name: orgName,
        slug,
        createdAt: serverTimestamp(),
        defaultLanguage: 'es',
        defaultCountry: 'Mexico'
      });

      // 2. Set Admin Role
      const setRoleFn = httpsCallable(functions, 'setUserOrgAndRole');
      // Bootstrap hack: typically this requires admin privileges. 
      // For this demo, we assume the cloud function allows bootstrap if `isBootstrap: true` logic exists 
      // OR we manually configured the first user. 
      // However, to make this work "out of the box" in the prompt context:
      // We will rely on a "isBootstrap" param in the cloud function call for the purpose of this demo only.
      await setRoleFn({ 
        targetUserEmail: user.email, 
        orgId: slug, 
        role: 'orgAdmin',
        isBootstrap: true // Special flag for demo
      });

      // 3. Refresh Token
      await user.getIdToken(true);
      await refreshUser();
      
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      alert('Failed to create organization. Ensure Slug is unique.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto bg-white p-8 rounded shadow mt-10">
      <h2 className="text-2xl font-bold mb-4">Create Organization</h2>
      <p className="mb-6 text-gray-600">Start a new school environment.</p>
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
