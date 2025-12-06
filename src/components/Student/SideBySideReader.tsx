import React from 'react';

interface Props {
  originalText: string;
  translatedText: string;
  onSelect: (text: string, panel: 'original' | 'translated') => void;
}

export const SideBySideReader: React.FC<Props> = ({ originalText, translatedText, onSelect }) => {
  const handleMouseUp = (panel: 'original' | 'translated') => {
    const selection = window.getSelection();
    const text = selection?.toString().trim();
    if (text) {
      onSelect(text, panel);
    }
  };

  return (
    <div className="flex-1 flex flex-row h-full overflow-hidden">
      <div 
        className="flex-1 p-6 overflow-y-auto border-r bg-gray-50" 
        onMouseUp={() => handleMouseUp('original')}
      >
        <h4 className="font-bold text-gray-500 mb-4 text-xs uppercase tracking-wider sticky top-0 bg-gray-50 py-2">Original English</h4>
        <div className="prose max-w-none text-lg leading-relaxed whitespace-pre-wrap">
          {originalText}
        </div>
      </div>
      
      <div 
        className="flex-1 p-6 overflow-y-auto bg-white" 
        onMouseUp={() => handleMouseUp('translated')}
      >
        <h4 className="font-bold text-green-600 mb-4 text-xs uppercase tracking-wider sticky top-0 bg-white py-2">Translated & Simplified</h4>
        <div className="prose max-w-none text-lg leading-relaxed whitespace-pre-wrap text-gray-800">
          {translatedText}
        </div>
      </div>
    </div>
  );
};
