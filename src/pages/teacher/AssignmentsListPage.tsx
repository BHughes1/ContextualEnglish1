import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../hooks/useAuth';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Assignment } from '../../types';

export const AssignmentsListPage: React.FC = () => {
  const { orgId, user } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  useEffect(() => {
    if (!orgId || !user) return;
    const fetchAssignments = async () => {
      const q = query(
        collection(db, `organizations/${orgId}/assignments`),
        where('createdByUserId', '==', user.uid)
      );
      const snap = await getDocs(q);
      setAssignments(snap.docs.map(d => ({ id: d.id, ...d.data() } as Assignment)));
    };
    fetchAssignments();
  }, [orgId, user]);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">My Assignments</h1>
        <Link to="/teacher/assignments/new">
          <Button>+ Create New</Button>
        </Link>
      </div>
      <div className="bg-white shadow rounded overflow-hidden">
        <ul className="divide-y divide-gray-200">
          {assignments.map(a => (
            <li key={a.id} className="p-4 hover:bg-gray-50">
              <Link to={`/teacher/assignments/${a.id}`} className="block">
                <h3 className="text-lg font-medium text-blue-600">{a.title}</h3>
                <p className="text-gray-500">{a.description}</p>
                <span className="text-xs text-gray-400 mt-2 block">Source: {a.sourceType}</span>
              </Link>
            </li>
          ))}
          {assignments.length === 0 && <li className="p-6 text-center text-gray-500">No assignments found.</li>}
        </ul>
      </div>
    </div>
  );
};
