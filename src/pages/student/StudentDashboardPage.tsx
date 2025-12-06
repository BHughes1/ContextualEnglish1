import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';

export const StudentDashboardPage: React.FC = () => {
  return (
    <div className="text-center py-20">
      <h1 className="text-4xl font-bold text-gray-800 mb-6">Student Portal</h1>
      <p className="text-xl text-gray-600 mb-8">Access your assignments and get help in your language.</p>
      <Link to="/student/assignments">
        <Button className="text-lg px-8 py-4">View My Assignments</Button>
      </Link>
    </div>
  );
};
