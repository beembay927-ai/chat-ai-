import React, { useState } from 'react';

interface ImageBubbleProps {
  src: string;
  alt?: string;
}

export const ImageBubble: React.FC<ImageBubbleProps> = ({ src, alt = "Snapshot" }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Thumbnail View */}
      <div 
        onClick={() => setIsOpen(true)}
        className="group relative w-48 aspect-square rounded-2xl overflow-hidden border border-neutral-700 cursor-zoom-in shadow-lg hover:shadow-indigo-500/20 hover:border-indigo-500 transition-all bg-neutral-900"
      >
        <img 
          src={src} 
          alt={alt} 
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
          loading="lazy"
        />
        
        {/* Overlay Icon */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white opacity-0 group-hover:opacity-100 transition-all transform scale-50 group-hover:scale-100 drop-shadow-md" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
            </svg>
        </div>

        {/* Caption */}
        <div className="absolute bottom-0 left-0 right-0 p-1.5 bg-neutral-950/80 backdrop-blur-sm text-[10px] text-neutral-300 text-center font-mono border-t border-white/10">
            AI Snapshot
        </div>
      </div>

      {/* Expanded Lightbox View */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setIsOpen(false)}
        >
          {/* Close Button */}
          <button 
            onClick={() => setIsOpen(false)}
            className="absolute top-4 right-4 p-2 bg-neutral-800 text-white rounded-full hover:bg-neutral-700 transition-colors z-[101]"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Image Container */}
          <div className="relative max-w-7xl max-h-full w-full flex items-center justify-center p-2">
             <img 
               src={src} 
               alt={alt} 
               className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl border border-neutral-800"
               onClick={(e) => e.stopPropagation()} // Prevent closing when clicking the image itself
             />
          </div>
        </div>
      )}
    </>
  );
};