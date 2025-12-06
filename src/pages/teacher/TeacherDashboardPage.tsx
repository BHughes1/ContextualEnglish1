import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';

export const TeacherDashboardPage: React.FC = () => {
  return (
    <div className="text-center py-20">
      <h1 className="text-4xl font-bold text-gray-800 mb-6">Teacher Portal</h1>
      <p className="text-xl text-gray-600 mb-8">Manage coursework and view student progress.</p>
      <div className="space-x-4">
        <Link to="/teacher/assignments">
          <Button className="text-lg px-8 py-4">Manage Assignments</Button>
        </Link>
      </div>
    </div>
  );
};
