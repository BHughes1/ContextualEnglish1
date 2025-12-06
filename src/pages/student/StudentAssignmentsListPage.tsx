import React, { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../hooks/useAuth';
import { Link } from 'react-router-dom';
import { Assignment } from '../../types';

export const StudentAssignmentsListPage: React.FC = () => {
  const { orgId } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  useEffect(() => {
    if (!orgId) return;
    // In real app, filter by classId or assignedTo array. 
    // Here we list all org assignments for simplicity.
    const fetchAssignments = async () => {
      const snap = await getDocs(collection(db, `organizations/${orgId}/assignments`));
      setAssignments(snap.docs.map(d => ({ id: d.id, ...d.data() } as Assignment)));
    };
    fetchAssignments();
  }, [orgId]);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">My Classwork</h1>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {assignments.map(a => (
          <Link key={a.id} to={`/student/assignments/${a.id}`} className="block bg-white p-6 rounded shadow hover:shadow-lg transition">
            <h3 className="text-xl font-bold text-blue-600 mb-2">{a.title}</h3>
            <p className="text-gray-600 text-sm mb-4 line-clamp-3">{a.description}</p>
            <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded">Open Assignment &rarr;</span>
          </Link>
        ))}
      </div>
    </div>
  );
};
