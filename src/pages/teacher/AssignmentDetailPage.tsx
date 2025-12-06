import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../hooks/useAuth';
import { Assignment } from '../../types';
import { Button } from '../../components/common/Button';

export const AssignmentDetailPage: React.FC = () => {
  const { assignmentId } = useParams();
  const { orgId } = useAuth();
  const [assignment, setAssignment] = useState<Assignment | null>(null);

  useEffect(() => {
    if (!orgId || !assignmentId) return;
    getDoc(doc(db, `organizations/${orgId}/assignments/${assignmentId}`))
      .then(snap => {
        if (snap.exists()) setAssignment({ id: snap.id, ...snap.data() } as Assignment);
      });
  }, [orgId, assignmentId]);

  if (!assignment) return <div>Loading...</div>;

  return (
    <div>
      <h1 className="text-3xl font-bold mb-2">{assignment.title}</h1>
      <p className="text-gray-600 mb-6">{assignment.description}</p>
      
      <div className="bg-white p-6 rounded shadow mb-6">
        <h3 className="font-semibold mb-2">Details</h3>
        <p><strong>Type:</strong> {assignment.sourceType}</p>
        <div className="mt-4 flex space-x-4">
          <Link to={`/student/assignments/${assignment.id}`}>
            <Button variant="secondary">Preview as Student</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
