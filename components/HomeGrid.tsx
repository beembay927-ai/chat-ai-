import React from 'react';
import { Character, Room, Message } from '../types';

interface HomeGridProps {
  characters: Character[];
  rooms: Room[];
  onSelectCharacter: (char: Character) => void;
  onSelectRoom: (room: Room) => void;
  onAddNewCharacter: () => void;
  onAddNewRoom: () => void;
  chatHistories: Record<string, Message[]>;
}

export const HomeGrid = React.memo<HomeGridProps>(({
  characters,
  rooms,
  onSelectCharacter,
  onSelectRoom,
  onAddNewCharacter,
  onAddNewRoom,
  chatHistories
}) => {
  return (
    <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neutral-900 via-neutral-950 to-black">
      <div className="max-w-7xl mx-auto space-y-12 pb-20">
        
        {/* Header Section */}
        <div className="text-center space-y-4 pt-10 animate-fade-in">
          <h1 className="text-4xl md:text-6xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 font-mono tracking-tighter">
            SOULDIVE
          </h1>
          <p className="text-neutral-400 text-lg md:text-xl max-w-2xl mx-auto">
            เชื่อมต่อกับจิตวิญญาณของตัวละครในมิติคู่ขนาน
          </p>
        </div>

        {/* Characters Section */}
        <section className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <span className="w-2 h-8 bg-indigo-500 rounded-full"></span>
              ตัวละคร (Characters)
            </h2>
            <button 
              onClick={onAddNewCharacter}
              className="px-4 py-2 rounded-lg border border-dashed border-neutral-600 text-neutral-400 hover:text-white hover:border-indigo-500 hover:bg-indigo-500/10 transition-all flex items-center gap-2"
            >
              <span>+ สร้างตัวละคร</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {characters.map((char) => {
              const msgCount = chatHistories[char.id]?.length || 0;
              return (
                <button
                  key={char.id}
                  onClick={() => onSelectCharacter(char)}
                  className="group relative bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden hover:border-indigo-500/50 hover:shadow-2xl hover:shadow-indigo-500/20 transition-all duration-300 text-left flex flex-col h-80"
                >
                  {/* Image Background */}
                  <div className="absolute inset-0 z-0">
                    <img 
                      src={char.avatar} 
                      alt={char.name} 
                      className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500" 
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/60 to-transparent" />
                  </div>

                  {/* Content */}
                  <div className="relative z-10 p-5 mt-auto space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span 
                          className="text-[10px] font-bold px-2 py-1 rounded bg-black/50 backdrop-blur text-neutral-300 border border-neutral-700 uppercase tracking-wider"
                          style={{ borderColor: char.themeColor }}
                        >
                          {char.world}
                        </span>
                        {msgCount > 0 && (
                          <span className="text-[10px] font-bold px-2 py-1 rounded bg-neutral-800/80 backdrop-blur text-neutral-300 border border-neutral-700 font-mono">
                            {msgCount} msgs
                          </span>
                        )}
                      </div>
                      {char.isNSFW && (
                        <span className="text-[10px] font-bold px-2 py-1 rounded bg-red-900/80 text-red-200 border border-red-800">
                          18+
                        </span>
                      )}
                    </div>
                    <h3 className="text-2xl font-bold text-white leading-tight group-hover:text-indigo-300 transition-colors">
                      {char.name}
                    </h3>
                    <p className="text-sm text-neutral-400 line-clamp-2 leading-relaxed opacity-80 group-hover:opacity-100">
                      {char.description}
                    </p>
                    
                    <div 
                      className="h-1 w-0 group-hover:w-full transition-all duration-500 bg-gradient-to-r from-indigo-500 to-purple-500" 
                    />
                  </div>
                </button>
              );
            })}
            
            {/* Create New Card (Always visible at end) */}
            <button
              onClick={onAddNewCharacter}
              className="group bg-neutral-900/50 border-2 border-dashed border-neutral-800 rounded-2xl flex flex-col items-center justify-center gap-4 h-80 hover:bg-neutral-900 hover:border-indigo-500/50 transition-all"
            >
              <div className="w-16 h-16 rounded-full bg-neutral-800 flex items-center justify-center group-hover:bg-indigo-600 group-hover:scale-110 transition-all duration-300 shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-neutral-400 group-hover:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <span className="text-neutral-500 font-medium group-hover:text-white transition-colors">สร้างตัวละครใหม่</span>
            </button>
          </div>
        </section>

        {/* Rooms Section */}
        <section className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <span className="w-2 h-8 bg-emerald-500 rounded-full"></span>
              ห้องแชทกลุ่ม (Group Rooms)
            </h2>
            <button 
              onClick={onAddNewRoom}
              className="px-4 py-2 rounded-lg border border-dashed border-neutral-600 text-neutral-400 hover:text-white hover:border-emerald-500 hover:bg-emerald-500/10 transition-all flex items-center gap-2"
            >
              <span>+ สร้างห้องใหม่</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => {
              const msgCount = chatHistories[room.id]?.length || 0;
              return (
                <button
                  key={room.id}
                  onClick={() => onSelectRoom(room)}
                  className="group relative bg-neutral-900 border border-neutral-800 rounded-2xl p-6 hover:border-emerald-500/50 hover:bg-neutral-800 transition-all text-left space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-neutral-800 to-neutral-900 border border-neutral-700 flex items-center justify-center text-2xl shadow-inner group-hover:scale-110 transition-transform">
                      🏰
                    </div>
                    <div className="flex flex-col items-end gap-1">
                       <div className="flex -space-x-2">
                          {/* Show miniature avatars of first 3 members */}
                          {room.memberIds.slice(0, 3).map((mid, idx) => {
                            const char = characters.find(c => c.id === mid);
                            if (!char) return null;
                            return (
                              <img 
                                key={idx}
                                src={char.avatar} 
                                alt={char.name} 
                                className="w-8 h-8 rounded-full border-2 border-neutral-900 object-cover"
                                loading="lazy"
                              />
                            )
                          })}
                          {room.memberIds.length > 3 && (
                            <div className="w-8 h-8 rounded-full border-2 border-neutral-900 bg-neutral-800 text-[10px] flex items-center justify-center text-white">
                              +{room.memberIds.length - 3}
                            </div>
                          )}
                       </div>
                       <div className="flex items-center gap-1 mt-1">
                          {msgCount > 0 && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400 border border-neutral-700 font-mono">
                               {msgCount}
                            </span>
                          )}
                          {room.isNSFW && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-900/80 text-red-200 border border-red-800">
                              18+
                            </span>
                          )}
                       </div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors">
                      {room.name}
                    </h3>
                    {room.description && (
                       <p className="text-xs text-neutral-400 mt-1 line-clamp-1 italic">
                          {room.description}
                       </p>
                    )}
                    <p className="text-xs text-neutral-500 mt-1">
                      สมาชิก {room.memberIds.length} คน
                    </p>
                  </div>

                  <div className="absolute left-0 bottom-0 top-0 w-1 bg-gradient-to-b from-transparent via-transparent to-transparent group-hover:via-emerald-500 transition-all opacity-50" />
                </button>
              );
            })}

            <button
              onClick={onAddNewRoom}
              className="bg-neutral-900/50 border-2 border-dashed border-neutral-800 rounded-2xl flex items-center justify-center gap-4 h-40 hover:bg-neutral-900 hover:border-emerald-500/50 transition-all group"
            >
               <div className="w-10 h-10 rounded-full bg-neutral-800 flex items-center justify-center group-hover:bg-emerald-600 transition-colors shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-neutral-400 group-hover:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <span className="text-neutral-500 font-medium group-hover:text-white">สร้างห้องแชทใหม่</span>
            </button>
          </div>
        </section>

      </div>
    </div>
  );
});