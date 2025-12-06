import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { db, functions } from '../../firebase';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { Assignment, StudentSession } from '../../types';
import { SideBySideReader } from '../../components/Student/SideBySideReader';
import { ExplanationPanel } from '../../components/Student/ExplanationPanel';
import { Button } from '../../components/common/Button';

export const StudentAssignmentViewPage: React.FC = () => {
  const { assignmentId } = useParams();
  const { orgId, user } = useAuth();
  
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [session, setSession] = useState<StudentSession | null>(null);
  const [initializing, setInitializing] = useState(true);
  
  // Setup Form
  const [targetLang, setTargetLang] = useState('Spanish');
  const [targetCountry, setTargetCountry] = useState('Mexico');
  const [loadingTranslation, setLoadingTranslation] = useState(false);

  // Interaction State
  const [selectedText, setSelectedText] = useState('');
  const [selectionPanel, setSelectionPanel] = useState<'original' | 'translated' | null>(null);
  
  // Load Assignment
  useEffect(() => {
    if (!orgId || !assignmentId) return;
    getDoc(doc(db, `organizations/${orgId}/assignments/${assignmentId}`))
      .then(snap => {
        if (snap.exists()) setAssignment({ id: snap.id, ...snap.data() } as Assignment);
      });
  }, [orgId, assignmentId]);

  // Load Session
  useEffect(() => {
    if (!orgId || !assignmentId || !user) return;
    const sessionId = `${user.uid}_${assignmentId}`;
    const unsub = onSnapshot(doc(db, `organizations/${orgId}/assignments/${assignmentId}/studentSessions/${sessionId}`), (snap) => {
      if (snap.exists()) {
        setSession({ id: snap.id, ...snap.data() } as StudentSession);
      }
      setInitializing(false);
    });
    return () => unsub();
  }, [orgId, assignmentId, user]);

  const handleCreateSession = async () => {
    if (!orgId || !assignmentId) return;
    setLoadingTranslation(true);
    const generateFn = httpsCallable(functions, 'generateTranslationForAssignment');
    try {
      await generateFn({ orgId, assignmentId, targetLanguage: targetLang, targetCountry });
      // onSnapshot will handle update
    } catch (e) {
      console.error(e);
      alert('Translation failed');
    } finally {
      setLoadingTranslation(false);
    }
  };

  if (!assignment) return <div>Loading Assignment...</div>;
  if (initializing) return <div>Loading Session...</div>;

  if (!session) {
    return (
      <div className="max-w-md mx-auto bg-white p-8 rounded shadow mt-10">
        <h2 className="text-2xl font-bold mb-4">Start Assignment</h2>
        <p className="mb-4 text-gray-600">Choose your preferences to generate the translated version.</p>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium">Native Language</label>
            <input className="w-full border p-2 rounded" value={targetLang} onChange={e => setTargetLang(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium">Culture / Country</label>
            <input className="w-full border p-2 rounded" value={targetCountry} onChange={e => setTargetCountry(e.target.value)} />
          </div>
          <Button onClick={handleCreateSession} disabled={loadingTranslation} className="w-full">
            {loadingTranslation ? 'Translating...' : 'Begin'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      <div className="bg-white border-b px-4 py-2 flex justify-between items-center shadow-sm z-10">
        <h2 className="font-bold text-lg">{assignment.title}</h2>
        <div className="text-sm text-gray-600">
          Target: <span className="font-semibold text-blue-600">{session.targetLanguage} ({session.targetCountry})</span>
        </div>
      </div>
      
      <div className="flex-grow flex overflow-hidden">
        <div className="flex-grow flex flex-col md:flex-row w-full">
            <SideBySideReader 
              originalText={assignment.sourceText || "No text content"}
              translatedText={session.translatedText}
              onSelect={(text, panel) => {
                setSelectedText(text);
                setSelectionPanel(panel);
              }}
            />
        </div>
        
        {selectedText && (
           <div className="w-80 border-l bg-gray-50 flex-shrink-0">
             <ExplanationPanel 
               orgId={orgId!}
               assignmentId={assignmentId!}
               sessionId={session.id}
               selectedText={selectedText}
               panel={selectionPanel!}
               language={session.targetLanguage}
               country={session.targetCountry}
             />
           </div>
        )}
      </div>
    </div>
  );
};
