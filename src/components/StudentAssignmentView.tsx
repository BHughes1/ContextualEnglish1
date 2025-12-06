import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db, functions } from '../firebase';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { Assignment, StudentSession, Explanation } from '../../types';

interface Props {
  assignmentId: string;
}

const StudentAssignmentView: React.FC<Props> = ({ assignmentId }) => {
  const { user, orgId } = useAuth();
  
  // State
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [session, setSession] = useState<StudentSession | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Explanation Interaction State
  const [selectedText, setSelectedText] = useState('');
  const [selectionPanel, setSelectionPanel] = useState<'original' | 'translated' | null>(null);
  const [currentExplanation, setCurrentExplanation] = useState<Explanation | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);

  // 1. Initialize View: Load Assignment & Create/Fetch Session
  useEffect(() => {
    if (!user || !orgId || !assignmentId) return;

    const loadData = async () => {
      // Fetch Assignment
      const assignRef = doc(db, `organizations/${orgId}/assignments/${assignmentId}`);
      const assignSnap = await getDoc(assignRef);
      if (assignSnap.exists()) {
        setAssignment({ id: assignSnap.id, ...assignSnap.data() } as Assignment);
      }

      // Check for existing session or Create new one (via Cloud Function)
      // For simplicity, let's assume the user clicks a "Start" button which triggers
      // `generateTranslationForAssignment`. Here we mock the result wait.
      const sessionId = `${user.uid}_${assignmentId}`;
      const sessionRef = doc(db, `organizations/${orgId}/assignments/${assignmentId}/studentSessions/${sessionId}`);
      
      // Subscribe to session updates
      const unsub = onSnapshot(sessionRef, (snap) => {
        if (snap.exists()) {
          setSession({ id: snap.id, ...snap.data() } as StudentSession);
        }
        setLoading(false);
      });

      return unsub;
    };

    loadData();
  }, [user, orgId, assignmentId]);

  // 2. Start Assignment / Generate Translation
  const handleStartAssignment = async () => {
    if (!orgId) return;
    setLoading(true);
    const generateFn = httpsCallable(functions, 'generateTranslationForAssignment');
    try {
      await generateFn({
        assignmentId,
        orgId,
        targetLanguage: 'Spanish', // Should come from user selector
        targetCountry: 'Mexico'    // Should come from user selector
      });
      // The onSnapshot above will catch the result
    } catch (error) {
      console.error("Translation failed", error);
      setLoading(false);
    }
  };

  // 3. Handle Text Highlighting
  const handleMouseUp = (panel: 'original' | 'translated') => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim().length > 0) {
      setSelectedText(selection.toString());
      setSelectionPanel(panel);
    }
  };

  // 4. Request Explanation
  const requestExplanation = async (isRefresh = false) => {
    if (!orgId || !session) return;
    setIsExplaining(true);
    
    const explainFn = httpsCallable(functions, 'generateExplanationForSelection');
    try {
      const result = await explainFn({
        assignmentId,
        sessionId: session.id,
        orgId,
        selectedText,
        panel: selectionPanel,
        targetLanguage: session.targetLanguage,
        targetCountry: session.targetCountry,
        isRefresh
      });
      setCurrentExplanation(result.data as Explanation);
    } catch (e) {
      console.error(e);
      alert("Failed to explain.");
    } finally {
      setIsExplaining(false);
    }
  };

  if (loading) return <div className="p-10">Loading assignment...</div>;

  if (!session) {
    return (
      <div className="p-10 text-center">
        <h2 className="text-xl mb-4">Start Assignment</h2>
        <p className="mb-4">Select your preferences to begin.</p>
        <button 
          onClick={handleStartAssignment}
          className="bg-blue-600 text-white px-6 py-2 rounded"
        >
          Translate to Spanish (MX) & Begin
        </button>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white shadow p-4 z-10">
        <h1 className="text-lg font-bold">{assignment?.title || 'Assignment'}</h1>
        <div className="text-sm text-gray-500">
          Target: {session.targetLanguage} ({session.targetCountry})
        </div>
      </header>

      {/* Main Split View */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Original Panel */}
        <div 
          className="w-1/2 p-6 overflow-y-auto border-r border-gray-200 bg-gray-50"
          onMouseUp={() => handleMouseUp('original')}
        >
          <h3 className="font-bold text-gray-700 mb-4 uppercase text-xs tracking-wider">Original English</h3>
          <div className="prose max-w-none text-lg leading-relaxed">
            {assignment?.sourceText}
          </div>
        </div>

        {/* Translated Panel */}
        <div 
          className="w-1/2 p-6 overflow-y-auto bg-white"
          onMouseUp={() => handleMouseUp('translated')}
        >
          <h3 className="font-bold text-green-700 mb-4 uppercase text-xs tracking-wider">Translated & Simplified</h3>
          <div className="prose max-w-none text-lg leading-relaxed text-gray-800">
            {session.translatedText}
          </div>
        </div>
      </div>

      {/* Interactive Explanation Modal/Popup */}
      {selectedText && (
        <div className="fixed bottom-0 inset-x-0 bg-white shadow-2xl border-t border-gray-200 p-6 flex flex-col md:flex-row gap-6 max-h-[50vh] overflow-y-auto z-50">
          <div className="flex-1">
            <h4 className="text-sm font-bold text-gray-500 mb-2">Selected Text ({selectionPanel})</h4>
            <blockquote className="border-l-4 border-blue-500 pl-4 italic text-gray-700 mb-4">
              "{selectedText}"
            </blockquote>
            
            {!currentExplanation && !isExplaining && (
              <button 
                onClick={() => requestExplanation(false)}
                className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
              >
                Explain This
              </button>
            )}

            {isExplaining && <div className="text-indigo-600 animate-pulse">Generating cultural explanation...</div>}
          </div>

          {currentExplanation && !isExplaining && (
            <div className="flex-1 bg-indigo-50 p-4 rounded-lg border border-indigo-100">
              <h4 className="font-bold text-indigo-900 mb-2">Explanation</h4>
              <p className="mb-4 text-indigo-800">{currentExplanation.explanationText}</p>
              
              {currentExplanation.metaphors.length > 0 && (
                <div className="mb-4">
                  <h5 className="text-xs font-bold uppercase text-indigo-400 mb-1">Cultural Analogy ({session.targetCountry})</h5>
                  <ul className="list-disc list-inside text-sm text-indigo-700">
                    {currentExplanation.metaphors.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </div>
              )}

              <button 
                onClick={() => requestExplanation(true)}
                className="text-xs text-indigo-500 underline hover:text-indigo-700"
              >
                Not clear? Try another explanation
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default StudentAssignmentView;