import React, { useState, useEffect } from 'react';
import { callApi } from '../../services/api';
import { Explanation } from '../../types';
import { Button } from '../common/Button';

interface Props {
  orgId: string;
  assignmentId: string;
  sessionId: string;
  selectedText: string;
  panel: 'original' | 'translated';
  language: string;
  country: string;
}

export const ExplanationPanel: React.FC<Props> = ({ orgId, assignmentId, sessionId, selectedText, panel, language, country }) => {
  const [loading, setLoading] = useState(false);
  const [explanation, setExplanation] = useState<Explanation | null>(null);

  const fetchExplanation = async (isRefresh = false) => {
    setLoading(true);
    try {
      const result = await callApi('/api/generateExplanationForSelection', {
        orgId, 
        assignmentId, 
        sessionId, 
        selectedText, 
        panel, 
        language, 
        country, 
        isRefresh
      });
      setExplanation(result as Explanation);
    } catch (e: any) {
      console.error(e);
      alert("Failed to explain: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  // Reset explanation when selection changes
  useEffect(() => {
    setExplanation(null);
  }, [selectedText]);

  return (
    <div className="p-4 h-full flex flex-col">
      <div className="mb-4">
        <h3 className="font-bold text-gray-700 text-sm">Selected Text ({panel})</h3>
        <p className="text-sm text-gray-500 italic border-l-2 pl-2 mt-1 line-clamp-3">"{selectedText}"</p>
      </div>

      {!explanation && !loading && (
        <Button onClick={() => fetchExplanation(false)} className="w-full">
          Explain This
        </Button>
      )}

      {loading && <div className="text-center py-4 text-blue-600 animate-pulse">Generating Explanation...</div>}

      {explanation && !loading && (
        <div className="flex-grow overflow-y-auto">
          <div className="bg-indigo-50 p-4 rounded mb-4">
            <h4 className="font-bold text-indigo-900 mb-2">Explanation</h4>
            <p className="text-indigo-800 text-sm">{explanation.explanationText}</p>
          </div>
          
          {explanation.metaphors && explanation.metaphors.length > 0 && (
            <div className="bg-green-50 p-4 rounded mb-4">
              <h4 className="font-bold text-green-900 mb-2">Cultural Context ({country})</h4>
              <ul className="list-disc list-inside text-sm text-green-800 space-y-2">
                {explanation.metaphors.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            </div>
          )}

          <Button onClick={() => fetchExplanation(true)} variant="secondary" className="w-full text-xs">
            Try Another Analogy
          </Button>
        </div>
      )}
    </div>
  );
};