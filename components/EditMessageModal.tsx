
import React, { useState, useEffect } from 'react';
import { Message, MessageRole, DualLayerResponse } from '../types';

interface EditMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (msgId: string, newContent: string | DualLayerResponse) => void;
  message: Message | null;
}

export const EditMessageModal: React.FC<EditMessageModalProps> = ({ isOpen, onClose, onSave, message }) => {
  const [speech, setSpeech] = useState('');
  const [thought, setThought] = useState('');

  useEffect(() => {
    if (message) {
      if (typeof message.content === 'string') {
        setSpeech(message.content);
        setThought('');
      } else {
        setSpeech(message.content.speech);
        setThought(message.content.thought);
      }
    }
  }, [message, isOpen]);

  if (!isOpen || !message) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    let content: string | DualLayerResponse;
    
    if (message.role === MessageRole.USER) {
      content = speech;
    } else {
      // If it was originally a string (legacy/system) but we are editing it as AI, convert to DualLayer
      // Or if it's already DualLayer, keep it.
      if (typeof message.content === 'string' && message.role === MessageRole.MODEL) {
          // Force conversion to object if editing a model string message
          content = { speech, thought: thought || '(ไม่มีความคิดเห็น)' };
      } else {
          content = { speech, thought };
      }
    }
    
    onSave(message.id, content);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      
      <div className="bg-neutral-900 border border-neutral-700 w-full max-w-lg rounded-2xl shadow-2xl relative flex flex-col animate-fade-in">
        <div className="p-4 border-b border-neutral-800 flex justify-between items-center bg-neutral-800/50 rounded-t-2xl">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            ✏️ แก้ไขข้อความ
          </h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-white">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          
          {message.role === MessageRole.MODEL && (
            <div>
              <label className="block text-xs font-mono text-indigo-400 mb-1 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                เสียงสะท้อนในใจ (Inner Echo)
              </label>
              <textarea 
                value={thought}
                onChange={e => setThought(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-neutral-300 text-sm font-mono h-24 focus:border-indigo-500 outline-none resize-none italic"
                placeholder="ความคิดในใจ..."
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-mono text-neutral-400 mb-1">
               {message.role === MessageRole.USER ? 'ข้อความของคุณ' : 'บทสนทนา (Speech)'}
            </label>
            <textarea 
              value={speech}
              onChange={e => setSpeech(e.target.value)}
              required
              className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2 text-white text-base h-32 focus:border-indigo-500 outline-none resize-none"
              placeholder="ข้อความ..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button 
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors text-sm"
            >
              ยกเลิก
            </button>
            <button 
              type="submit"
              className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium shadow-lg shadow-indigo-500/20 transition-all text-sm"
            >
              บันทึก
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
