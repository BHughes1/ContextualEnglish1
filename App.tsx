import React from 'react';
import { AuthProvider } from './src/context/AuthContext';
import TeacherAssignmentEditor from './src/components/TeacherAssignmentEditor';
import StudentAssignmentView from './src/components/StudentAssignmentView';

// Note: In a real app, use react-router-dom here.
// This example creates a simple toggle to demonstrate both views.

const App: React.FC = () => {
  const [view, setView] = React.useState<'teacher' | 'student'>('teacher');
  const [demoAssignmentId, setDemoAssignmentId] = React.useState('demo-assignment-123');

  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-100">
        <nav className="bg-white shadow p-4 mb-4 flex justify-between items-center">
          <div className="font-bold text-xl text-blue-600">Contextual English</div>
          <div className="space-x-4">
            <button 
              onClick={() => setView('teacher')}
              className={`px-3 py-1 rounded ${view === 'teacher' ? 'bg-blue-100 text-blue-800' : 'text-gray-600'}`}
            >
              Teacher View
            </button>
            <button 
              onClick={() => setView('student')}
              className={`px-3 py-1 rounded ${view === 'student' ? 'bg-green-100 text-green-800' : 'text-gray-600'}`}
            >
              Student View
            </button>
          </div>
        </nav>

        <main className="container mx-auto">
          {view === 'teacher' && <TeacherAssignmentEditor />}
          {view === 'student' && <StudentAssignmentView assignmentId={demoAssignmentId} />}
        </main>
      </div>
    </AuthProvider>
  );
};

export default App;