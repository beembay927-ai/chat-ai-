import React from 'react';
import { DualLayerResponse } from '../types';

interface DualLayerBubbleProps {
  content: DualLayerResponse;
  themeColor: string; // Changed from accentColor to themeColor (hex)
}

export const DualLayerBubble: React.FC<DualLayerBubbleProps> = ({ content, themeColor }) => {
  return (
    <div className="flex flex-col gap-2 w-full max-w-[85%]">
      
      {/* Inner Echo (Thought) */}
      <div 
        className={`
          relative p-3 rounded-2xl rounded-tl-none 
          bg-neutral-900/60 border border-neutral-800 
          text-sm italic font-mono
          self-start ml-4 mb-[-8px] z-0 transform translate-y-2
          backdrop-blur-sm
        `}
        style={{ color: `${themeColor}AA` }} // Use hex with opacity for text
      >
        <div className="flex items-center gap-2 mb-1 opacity-50">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          <span className="text-xs uppercase tracking-widest">เสียงสะท้อนในใจ</span>
        </div>
        {content.thought}
      </div>

      {/* Spoken Dialogue */}
      <div 
        className={`
          relative p-4 rounded-2xl rounded-tl-none z-10
          bg-neutral-800 text-neutral-100 shadow-lg
          border-l-4
        `}
        style={{ borderLeftColor: themeColor }}
      >
        <p className="text-base leading-relaxed font-sans">
          {content.speech}
        </p>
      </div>
    </div>
  );
};