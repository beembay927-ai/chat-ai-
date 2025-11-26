import React, { useState, useMemo } from 'react';
import { Character, Room, Message } from '../types';
import { ConfirmModal } from './ConfirmModal';

interface CharacterSidebarProps {
  characters: Character[];
  rooms: Room[];
  selectedId: string;
  onSelectCharacter: (char: Character) => void;
  onSelectRoom: (room: Room) => void;
  isOpen: boolean;
  onClose: () => void;
  onAddNewCharacter: () => void;
  onAddNewRoom: () => void;
  onGoHome: () => void; 
  onOpenProfile: () => void;
  chatHistories: Record<string, Message[]>;
  onDeleteHistory: (id: string) => void;
  proQuota: number;
}

// Helper to format time
const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    if (diff < 24 * 60 * 60 * 1000) {
        return date.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
};

export const CharacterSidebar = React.memo<CharacterSidebarProps>(({ 
  characters,
  rooms,
  selectedId, 
  onSelectCharacter,
  onSelectRoom,
  isOpen,
  onClose,
  onAddNewCharacter,
  onAddNewRoom,
  onGoHome,
  onOpenProfile,
  chatHistories,
  onDeleteHistory,
  proQuota
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  // Merge Characters and Rooms into a single "Sidebar Item" list
  const sidebarItems = useMemo(() => {
    const charItems = characters.map(c => ({
        type: 'CHAR',
        data: c,
        id: c.id,
        name: c.name,
        avatar: c.avatar,
        lastMsg: chatHistories[c.id]?.length > 0 ? chatHistories[c.id][chatHistories[c.id].length - 1] : null,
        msgCount: chatHistories[c.id]?.length || 0,
        world: c.world,
        themeColor: c.themeColor
    }));

    const roomItems = rooms.map(r => ({
        type: 'ROOM',
        data: r,
        id: r.id,
        name: r.name,
        avatar: null, // Room uses emoji icon
        lastMsg: chatHistories[r.id]?.length > 0 ? chatHistories[r.id][chatHistories[r.id].length - 1] : null,
        msgCount: chatHistories[r.id]?.length || 0,
        world: `${r.memberIds.length} members`,
        themeColor: r.themeColor
    }));

    let allItems = [...charItems, ...roomItems];

    // Filter by search
    if (searchQuery) {
        allItems = allItems.filter(item => 
            item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (item.type === 'CHAR' && (item.data as Character).world.toLowerCase().includes(searchQuery.toLowerCase()))
        );
    }

    // Sort: 
    // 1. Items with history go to top
    // 2. Sort by lastMsg.timestamp (descending)
    // 3. Items without history go to bottom (sorted by name)
    return allItems.sort((a, b) => {
        const timeA = a.lastMsg?.timestamp || 0;
        const timeB = b.lastMsg?.timestamp || 0;
        
        if (timeA > 0 || timeB > 0) {
            return timeB - timeA;
        }
        return a.name.localeCompare(b.name);
    });

  }, [characters, rooms, chatHistories, searchQuery]);

  const handleConfirmDelete = () => {
      if (deleteTarget) {
          onDeleteHistory(deleteTarget.id);
          setDeleteTarget(null);
      }
  };

  return (
    <>
       {/* Mobile Overlay */}
       {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
          onClick={onClose}
        />
      )}

      <aside className={`
        fixed md:relative inset-y-0 left-0 z-50
        w-80 bg-neutral-900 border-r border-neutral-800
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        flex flex-col
      `}>
        <div className="p-4 border-b border-neutral-800 bg-gradient-to-r from-neutral-900 to-neutral-800 flex justify-between items-center shadow-lg z-10">
          <div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400 font-mono tracking-tighter cursor-pointer" onClick={onGoHome}>
              SOULDIVE //
            </h1>
            <div className="flex items-center gap-2 mt-0.5">
                <p className="text-[10px] text-neutral-500">Active Chat History</p>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${proQuota > 0 ? 'bg-cyan-900/20 text-cyan-400 border-cyan-800' : 'bg-neutral-800 text-neutral-500 border-neutral-700'}`}>
                    {proQuota > 0 ? `⚡ ${proQuota}/30` : '♾️ Saver'}
                </span>
            </div>
          </div>
          <button onClick={onGoHome} className="p-2 bg-neutral-800 hover:bg-neutral-700 rounded-lg text-neutral-400 hover:text-white transition-colors" title="หน้าหลัก">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
             </svg>
          </button>
        </div>

        <div className="p-3 space-y-3 bg-neutral-900 z-10">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                onAddNewCharacter();
                if (window.innerWidth < 768) onClose();
              }}
              className="py-2 px-2 rounded-lg border border-dashed border-neutral-600 text-neutral-400 hover:text-white hover:border-indigo-500 hover:bg-indigo-500/10 transition-all flex flex-col items-center justify-center gap-1 group"
            >
              <div className="w-5 h-5 rounded-full bg-neutral-800 flex items-center justify-center group-hover:bg-indigo-500 transition-colors">
                <span className="text-xs">+</span>
              </div>
              <span className="text-[10px] font-medium">สร้างตัวละคร</span>
            </button>
            <button
              onClick={() => {
                onAddNewRoom();
                if (window.innerWidth < 768) onClose();
              }}
               className="py-2 px-2 rounded-lg border border-dashed border-neutral-600 text-neutral-400 hover:text-white hover:border-emerald-500 hover:bg-emerald-500/10 transition-all flex flex-col items-center justify-center gap-1 group"
            >
              <div className="w-5 h-5 rounded-full bg-neutral-800 flex items-center justify-center group-hover:bg-emerald-500 transition-colors">
                 <span className="text-xs">+</span>
              </div>
              <span className="text-[10px] font-medium">สร้างห้องแชท</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-4 w-4 text-neutral-500 group-focus-within:text-indigo-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-8 py-2 border border-neutral-700 rounded-xl leading-5 bg-neutral-800 text-neutral-300 placeholder-neutral-500 focus:outline-none focus:bg-neutral-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm transition-all"
              placeholder="ค้นหา..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
             {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-500 hover:text-white"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2 custom-scrollbar space-y-1 py-2">
          
          {sidebarItems.length === 0 && (
             <div className="text-center py-10 opacity-50">
               <p className="text-sm text-neutral-500">ยังไม่มีประวัติการคุย</p>
               <p className="text-[10px] text-neutral-600">กด + เพื่อเริ่มใหม่</p>
             </div>
          )}

          {sidebarItems.map((item) => {
              const isActive = selectedId === item.id;
              const hasHistory = !!item.lastMsg;
              
              let lastMsgText = "เริ่มการสนทนาใหม่...";
              if (item.lastMsg) {
                  if (typeof item.lastMsg.content === 'string') {
                      lastMsgText = item.lastMsg.content;
                  } else {
                      lastMsgText = item.lastMsg.content.speech || item.lastMsg.content.thought;
                  }
              }

              return (
                <div key={item.id} className="relative group">
                    <button
                        onClick={() => {
                            if (item.type === 'CHAR') onSelectCharacter(item.data as Character);
                            else onSelectRoom(item.data as Room);
                            
                            if (window.innerWidth < 768) onClose();
                        }}
                        className={`
                            w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200
                            border text-left relative overflow-hidden mb-1
                            ${isActive 
                                ? 'bg-neutral-800 border-neutral-700 shadow-md' 
                                : 'border-transparent hover:bg-neutral-800/50 hover:border-neutral-800/50'}
                            ${!hasHistory ? 'opacity-60 hover:opacity-100 grayscale-[0.5] hover:grayscale-0' : ''}
                        `}
                    >
                         {isActive && (
                            <div 
                                className="absolute left-0 top-0 bottom-0 w-1" 
                                style={{ backgroundColor: item.themeColor }} 
                            />
                        )}

                        <div className="relative flex-shrink-0">
                             {item.type === 'CHAR' ? (
                                <div className={`w-12 h-12 rounded-full overflow-hidden border ${isActive ? 'border-[color:var(--c)]' : 'border-neutral-600'}`} style={{ '--c': item.themeColor } as any}>
                                     <img src={item.avatar!} alt={item.name} className="w-full h-full object-cover" loading="lazy" />
                                </div>
                             ) : (
                                <div className="w-12 h-12 rounded-xl bg-neutral-800 flex items-center justify-center text-xl shadow-inner border border-neutral-700">
                                    🏰
                                </div>
                             )}
                        </div>

                        <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-baseline mb-0.5">
                                <h4 className={`font-bold text-sm truncate pr-2 ${isActive ? 'text-white' : 'text-neutral-300'} flex items-center gap-2`}>
                                    {item.name}
                                    {item.msgCount > 0 && (
                                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-500 border border-neutral-700 font-mono">
                                            {item.msgCount}
                                        </span>
                                    )}
                                </h4>
                                {item.lastMsg && (
                                    <span className="text-[10px] text-neutral-500 font-mono flex-shrink-0">
                                        {formatTime(item.lastMsg.timestamp)}
                                    </span>
                                )}
                            </div>
                            <p className="text-[11px] text-neutral-500 truncate group-hover:text-neutral-400 transition-colors">
                                {item.lastMsg?.imageUrl ? '📷 [ส่งรูปภาพ]' : lastMsgText}
                            </p>
                        </div>
                    </button>
                    
                    {/* Delete History Button (Only shows if there is history) */}
                    {hasHistory && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget({ id: item.id, name: item.name });
                            }}
                            className="absolute right-2 bottom-3 p-1.5 rounded-full bg-neutral-900 text-neutral-600 hover:text-red-400 hover:bg-neutral-800 transition-all opacity-0 group-hover:opacity-100 shadow-sm border border-neutral-800"
                            title="ลบประวัติ"
                        >
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                        </button>
                    )}
                </div>
              );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-neutral-800 bg-neutral-900 z-10">
          <button 
            onClick={onOpenProfile}
            className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-neutral-800 transition-colors group"
          >
             <div className="w-8 h-8 rounded-full bg-neutral-700 flex items-center justify-center text-sm group-hover:bg-indigo-600 transition-colors shadow-inner">
                👤
             </div>
             <div className="text-left">
                <p className="text-xs font-bold text-neutral-300 group-hover:text-white">โปรไฟล์ของฉัน</p>
                <p className="text-[10px] text-neutral-500">ตั้งค่า & จัดการข้อมูล</p>
             </div>
          </button>
        </div>
      </aside>

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="ลบประวัติการแชท?"
        message={`คุณแน่ใจหรือไม่ที่จะลบประวัติการสนทนาทั้งหมดของ "${deleteTarget?.name}"? การกระทำนี้ไม่สามารถกู้คืนได้`}
      />
    </>
  );
});