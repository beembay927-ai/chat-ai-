
import React, { useState, useEffect } from 'react';
import { UserProfile, Message, Character, Room } from '../types';
import { ConfirmModal } from './ConfirmModal';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  onSave: (profile: UserProfile) => void;
  onLogout: () => void;
  onClearHistory: () => void;
  username: string;
  chatHistories: Record<string, Message[]>;
  characters: Character[];
  rooms: Room[];
  onDeleteHistory: (id: string) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({ 
  isOpen, 
  onClose, 
  userProfile, 
  onSave, 
  onLogout, 
  onClearHistory,
  username,
  chatHistories,
  characters,
  rooms,
  onDeleteHistory
}) => {
  const [formData, setFormData] = useState<UserProfile>(userProfile);
  const [deleteCandidateId, setDeleteCandidateId] = useState<string | null>(null);

  useEffect(() => {
    setFormData(userProfile);
  }, [userProfile, isOpen]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
             setFormData(prev => ({ ...prev, avatar: reader.result as string }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const confirmDelete = () => {
      if (deleteCandidateId) {
          onDeleteHistory(deleteCandidateId);
          setDeleteCandidateId(null);
      }
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  // Get active histories
  const historyIds = Object.keys(chatHistories);
  const getNameAndAvatar = (id: string) => {
      const char = characters.find(c => c.id === id);
      if (char) return { name: char.name, avatar: char.avatar, type: 'CHAR' };
      const room = rooms.find(r => r.id === id);
      if (room) return { name: room.name, avatar: null, type: 'ROOM' };
      return { name: 'Unknown', avatar: null, type: 'UNKNOWN' };
  };

  return (
    <>
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      
      <div className="bg-neutral-900 border border-neutral-700 w-full max-w-md rounded-2xl shadow-2xl relative flex flex-col animate-fade-in max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="p-6 border-b border-neutral-800 flex justify-between items-center bg-neutral-800/50 rounded-t-2xl sticky top-0 z-10 backdrop-blur-md">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            👤 โปรไฟล์ผู้ใช้
          </h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-white">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          
          <div className="flex flex-col items-center gap-4">
            <div className="relative group">
                <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-indigo-500 bg-neutral-800">
                    <img src={formData.avatar} alt="User Avatar" className="w-full h-full object-cover" />
                </div>
                <label className="absolute bottom-0 right-0 p-1.5 bg-indigo-600 rounded-full hover:bg-indigo-500 cursor-pointer shadow-lg transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                    </svg>
                    <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                </label>
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-white">บัญชี: {username}</p>
              <p className="text-xs text-neutral-500">คลิกที่ไอคอนดินสอเพื่อเปลี่ยนรูป</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-mono text-neutral-500 mb-1">ชื่อของคุณในแอป (Display Name)</label>
              <input 
                type="text" 
                required
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2 text-white focus:border-indigo-500 outline-none"
                placeholder="เช่น ผู้เดินทาง, แอดมิน"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-neutral-500 mb-1">เกี่ยวกับคุณ / บทบาท (Persona)</label>
              <textarea 
                value={formData.bio}
                onChange={e => setFormData({...formData, bio: e.target.value})}
                className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2 text-white h-28 focus:border-indigo-500 outline-none resize-none text-sm"
                placeholder="อธิบายตัวตนของคุณเพื่อให้ตัวละครรู้จัก เช่น 'ฉันเป็นนักสืบที่กำลังตามหาความจริง' หรือ 'เป็นเพื่อนสมัยเด็กของ...'"
              />
            </div>
          </div>
          
          {/* Storage Management Section */}
          <div className="pt-4 border-t border-neutral-800">
             <h3 className="text-sm font-bold text-neutral-300 mb-3 flex items-center gap-2">
                💾 แหล่งเก็บข้อมูล (Storage)
                <span className="text-xs font-normal text-neutral-500">({historyIds.length} รายการ)</span>
             </h3>
             
             <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar bg-neutral-950/50 rounded-xl p-2 border border-neutral-800">
                {historyIds.length === 0 && (
                    <div className="text-center py-6 text-neutral-600">
                        <p className="text-xs">ยังไม่มีข้อมูลการสนทนา</p>
                    </div>
                )}
                {historyIds.map(id => {
                    const info = getNameAndAvatar(id);
                    const count = chatHistories[id].length;
                    
                    return (
                        <div key={id} className="flex items-center justify-between p-2 rounded-lg bg-neutral-800/50 hover:bg-neutral-800 transition-colors group">
                           <div className="flex items-center gap-3 overflow-hidden">
                               <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 bg-neutral-700 flex items-center justify-center border border-neutral-600">
                                   {info.avatar ? (
                                       <img src={info.avatar} className="w-full h-full object-cover" />
                                   ) : (
                                       <span className="text-xs">🏰</span>
                                   )}
                               </div>
                               <div className="min-w-0">
                                   <p className="text-sm font-medium text-neutral-300 truncate">{info.name}</p>
                                   <p className="text-[10px] text-neutral-500 font-mono">{count} ข้อความ</p>
                               </div>
                           </div>
                           <button 
                             type="button"
                             onClick={() => setDeleteCandidateId(id)}
                             className="p-1.5 rounded-lg text-neutral-500 hover:text-red-400 hover:bg-red-900/20 transition-colors opacity-60 group-hover:opacity-100"
                             title="ลบข้อมูลนี้"
                           >
                               <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                               </svg>
                           </button>
                        </div>
                    );
                })}
             </div>
          </div>

          <div className="pt-4 border-t border-neutral-800 space-y-4">
            <button 
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium shadow-lg shadow-indigo-500/20 transition-all"
            >
              บันทึกโปรไฟล์
            </button>
            
            <div className="border-t border-neutral-800 pt-4 mt-2">
                <label className="block text-xs font-mono text-neutral-500 mb-2">โซนอันตราย (Danger Zone)</label>
                <button
                    type="button"
                    onClick={() => {
                        if(window.confirm("คุณแน่ใจหรือไม่ที่จะลบประวัติแชททั้งหมด? การกระทำนี้ไม่สามารถย้อนกลับได้")) {
                            onClearHistory();
                        }
                    }}
                    className="w-full py-2.5 rounded-xl border border-red-900/50 text-red-400 hover:bg-red-900/20 hover:text-red-300 transition-colors text-sm flex items-center justify-center gap-2 mb-3"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    ล้างประวัติการสนทนาทั้งหมด (Clear All)
                </button>

                <button
                    type="button"
                    onClick={onLogout}
                    className="w-full py-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white font-medium transition-all text-sm"
                >
                    ออกจากระบบ
                </button>
            </div>
          </div>

        </form>
      </div>
    </div>

    <ConfirmModal
        isOpen={!!deleteCandidateId}
        onClose={() => setDeleteCandidateId(null)}
        onConfirm={confirmDelete}
        title="ลบข้อมูลการสนทนานี้?"
        message={`คุณแน่ใจหรือไม่ที่จะลบประวัติการสนทนาของ "${deleteCandidateId ? getNameAndAvatar(deleteCandidateId).name : ''}"?`}
    />
    </>
  );
};
