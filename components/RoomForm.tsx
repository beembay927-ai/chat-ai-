
import React, { useState, useEffect } from 'react';
import { Character, Room } from '../types';

interface RoomFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (room: Room) => void;
  availableCharacters: Character[];
  initialData?: Room | null;
}

export const RoomForm: React.FC<RoomFormProps> = ({ isOpen, onClose, onSubmit, availableCharacters, initialData }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCharIds, setSelectedCharIds] = useState<string[]>([]);
  const [themeColor, setThemeColor] = useState('#10b981'); // Default Green
  const [isNSFW, setIsNSFW] = useState(false);

  // Load initial data when opening/changing
  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setDescription(initialData.description || '');
      setSelectedCharIds(initialData.memberIds);
      setThemeColor(initialData.themeColor);
      setIsNSFW(initialData.isNSFW || false);
    } else {
      setName('');
      setDescription('');
      setSelectedCharIds([]);
      setThemeColor('#10b981');
      setIsNSFW(false);
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const toggleChar = (id: string) => {
    if (selectedCharIds.includes(id)) {
      setSelectedCharIds(prev => prev.filter(c => c !== id));
    } else {
      if (selectedCharIds.length >= 5) {
        alert("เลือกได้สูงสุด 5 ตัวละครครับ");
        return;
      }
      setSelectedCharIds(prev => [...prev, id]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || selectedCharIds.length === 0) return;

    const room: Room = {
      id: initialData?.id || Math.random().toString(36).substring(2, 9).toUpperCase(),
      name,
      description,
      memberIds: selectedCharIds,
      themeColor,
      isNSFW
    };
    
    onSubmit(room);
    // Reset handled by parent or useEffect on next open
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      
      <div className="bg-neutral-900 border border-neutral-700 w-full max-w-md rounded-2xl shadow-2xl relative flex flex-col max-h-[90vh] animate-fade-in">
        <div className="p-5 border-b border-neutral-800 flex justify-between items-center bg-neutral-800/50 rounded-t-2xl">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            {initialData ? '🛠️ แก้ไขห้องแชท' : '🏰 สร้างห้องแชทกลุ่ม'}
          </h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-white">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5 overflow-y-auto custom-scrollbar">
          
          <div>
            <label className="block text-xs font-mono text-neutral-500 mb-1">ชื่อห้อง</label>
            <input 
              type="text" 
              required
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2 text-white focus:border-indigo-500 outline-none"
              placeholder="เช่น สภาน้ำชาข้ามมิติ"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-neutral-500 mb-1">สถานที่ / สถานการณ์ (Scenario)</label>
            <textarea 
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2 text-white focus:border-indigo-500 outline-none resize-none h-20 text-sm"
              placeholder="เช่น กำลังต่อสู้กับบอสในดันเจี้ยน, นั่งจิบชาที่ริมระเบียง..."
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-neutral-500 mb-2">เลือกสมาชิก (สูงสุด 5 คน)</label>
            <div className="grid grid-cols-4 gap-2">
              {availableCharacters.map(char => {
                const isSelected = selectedCharIds.includes(char.id);
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => toggleChar(char.id)}
                    className={`
                      relative aspect-square rounded-xl overflow-hidden border-2 transition-all
                      ${isSelected ? 'border-indigo-500 opacity-100 ring-2 ring-indigo-500/30' : 'border-neutral-800 opacity-50 hover:opacity-100'}
                    `}
                    title={char.name}
                  >
                    <img src={char.avatar} alt={char.name} className="w-full h-full object-cover" />
                    {isSelected && (
                      <div className="absolute inset-0 bg-indigo-500/20 flex items-center justify-center">
                        <svg className="w-6 h-6 text-white drop-shadow-md" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
             <label className="block text-xs font-mono text-neutral-500 mb-1">สีธีมห้อง</label>
             <div className="flex gap-2">
                {['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#6366f1'].map(color => (
                  <button
                    type="button"
                    key={color}
                    onClick={() => setThemeColor(color)}
                    className={`w-8 h-8 rounded-full border-2 transition-transform ${themeColor === color ? 'border-white scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: color }}
                  />
                ))}
             </div>
          </div>

          {/* 18+ Toggle */}
          <div 
            className={`flex items-center gap-3 p-3 border rounded-lg transition-all cursor-pointer select-none
              ${isNSFW 
                ? 'bg-red-900/20 border-red-500/50' 
                : 'bg-neutral-800/30 border-neutral-800 hover:bg-neutral-800/50'}`}
            onClick={() => setIsNSFW(!isNSFW)}
          >
            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors
               ${isNSFW ? 'bg-red-600 border-red-600' : 'border-neutral-500'}`}
            >
              {isNSFW && (
                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>
            <div>
              <label className={`text-xs font-bold ${isNSFW ? 'text-red-400' : 'text-neutral-400'}`}>
                เนื้อหา 18+ (Mature Room)
              </label>
              <p className="text-[10px] text-neutral-500">
                อนุญาตให้บทสนทนาในห้องนี้มีเนื้อหาที่รุนแรงหรือวาบหวิวได้
              </p>
            </div>
          </div>

          <button 
            type="submit"
            disabled={!name || selectedCharIds.length === 0}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium shadow-lg shadow-indigo-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-4"
          >
            {initialData ? 'บันทึกการแก้ไข' : 'สร้างห้องแชท'}
          </button>

        </form>
      </div>
    </div>
  );
};
