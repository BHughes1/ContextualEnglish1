import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { httpsCallable } from 'firebase/functions';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';

export const AdminDashboardPage: React.FC = () => {
  const { orgId } = useAuth();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('student');
  const [message, setMessage] = useState('');

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;

    try {
      const setRoleFn = httpsCallable(functions, 'setUserOrgAndRole');
      await setRoleFn({ targetUserEmail: email, orgId, role });
      setMessage(`User ${email} assigned as ${role}.`);
      setEmail('');
    } catch (err: any) {
      console.error(err);
      setMessage(`Error: ${err.message}`);
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Admin Dashboard</h1>
      <div className="bg-white p-6 rounded shadow max-w-2xl">
        <h3 className="text-xl font-semibold mb-4">Manage Users</h3>
        <form onSubmit={handleInvite} className="space-y-4">
          <Input label="User Email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select 
              className="w-full border-gray-300 rounded-md shadow-sm border p-2"
              value={role}
              onChange={e => setRole(e.target.value)}
            >
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
              <option value="orgAdmin">Admin</option>
            </select>
          </div>
          <Button type="submit">Assign Role</Button>
        </form>
        {message && <p className="mt-4 text-sm font-medium text-gray-800">{message}</p>}
      </div>
    </div>
  );
};
import { functions } from '../../firebase';
