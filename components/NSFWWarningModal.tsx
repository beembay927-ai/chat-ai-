
import React from 'react';

interface NSFWWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const NSFWWarningModal: React.FC<NSFWWarningModalProps> = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={onClose} />
      
      <div className="bg-neutral-900 border border-red-900/50 w-full max-w-sm rounded-xl shadow-2xl relative p-6 animate-fade-in border-t-4 border-t-red-600">
        <div className="flex flex-col items-center text-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20">
            <span className="text-2xl">🔞</span>
          </div>
          <div>
            <h3 className="text-xl font-bold text-red-500 mb-2">คำเตือน: เนื้อหาสำหรับผู้ใหญ่</h3>
            <p className="text-neutral-300 text-sm leading-relaxed">
              การสนทนานี้อาจมีเนื้อหาที่ไม่เหมาะสมสำหรับเยาวชน รวมถึงความรุนแรง หรือเนื้อหาทางเพศตามการตั้งค่าของผู้สร้าง
            </p>
          </div>
        </div>
        
        <div className="flex flex-col gap-3">
          <button 
            onClick={onConfirm} 
            className="w-full py-3 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold shadow-lg shadow-red-500/20 transition-all text-sm uppercase tracking-wide"
          >
            ยืนยันและเข้าสู่แชท
          </button>
          <button 
            onClick={onClose} 
            className="w-full py-3 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors text-sm"
          >
            ยกเลิก
          </button>
        </div>
      </div>
    </div>
  );
};
