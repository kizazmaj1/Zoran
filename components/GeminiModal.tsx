import React, { useState } from 'react';
import { SparklesIcon } from './icons';

interface GeminiModalProps {
  isOpen: boolean;
  content: string;
  isLoading: boolean;
  onClose: () => void;
}

const TypingIndicator = () => (
    <div className="flex items-center space-x-1.5 p-2">
      <div className="w-2 h-2 bg-indigo-300 rounded-full animate-pulse [animation-delay:-0.3s]"></div>
      <div className="w-2 h-2 bg-indigo-300 rounded-full animate-pulse [animation-delay:-0.15s]"></div>
      <div className="w-2 h-2 bg-indigo-300 rounded-full animate-pulse"></div>
    </div>
);

const GeminiModal: React.FC<GeminiModalProps> = ({ isOpen, content, isLoading, onClose }) => {
  const [copySuccess, setCopySuccess] = useState('');

  const handleCopy = () => {
    if (!content) return;
    navigator.clipboard.writeText(content).then(() => {
      setCopySuccess('Kopirano!');
      setTimeout(() => setCopySuccess(''), 2000);
    }, () => {
      setCopySuccess('Neuspešno.');
    });
  };
  
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-slate-800 border border-slate-700 rounded-xl shadow-2xl p-6 w-full max-w-md relative animate-fade-in-up text-white">
        <h3 className="text-2xl font-bold text-indigo-400 mb-4 flex items-center">
          <SparklesIcon /> AI Asistent
        </h3>
        <div className="bg-slate-900/50 p-4 rounded-lg min-h-[150px] whitespace-pre-wrap font-mono text-sm text-slate-300 overflow-y-auto ring-1 ring-slate-700">
          {isLoading ? <TypingIndicator /> : content}
        </div>
        <div className="mt-6 flex items-center justify-between">
          <button onClick={onClose} className="px-4 py-2 bg-slate-600 text-slate-200 font-semibold rounded-lg hover:bg-slate-500 transition-colors">
            Zatvori
          </button>
          {!isLoading && content && (
            <button onClick={handleCopy} className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition-colors">
              {copySuccess || 'Kopiraj tekst'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default GeminiModal;