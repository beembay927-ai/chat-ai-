
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { CHARACTERS } from './constants';
import { Character, Message, MessageRole, DualLayerResponse, Room, UserProfile } from './types';
import { generateRoleplayResponse, generateScenarioSnapshot, generateAutoGroupResponse } from './services/geminiService';
import { CharacterSidebar } from './components/CharacterSidebar';
import { DualLayerBubble } from './components/DualLayerBubble';
import { CharacterForm } from './components/CharacterForm';
import { RoomForm } from './components/RoomForm';
import { ConfirmModal } from './components/ConfirmModal';
import { NSFWWarningModal } from './components/NSFWWarningModal';
import { HomeGrid } from './components/HomeGrid';
import { UserProfileModal } from './components/UserProfileModal';
import { AuthScreen } from './components/AuthScreen';
import { QuotaIndicator } from './components/QuotaIndicator'; 
import { EditMessageModal } from './components/EditMessageModal'; 
import { ImageBubble } from './components/ImageBubble';

// Unique ID generator
const generateId = () => Math.random().toString(36).substring(2, 9);

const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'User',
  bio: 'A mysterious traveler traveling through the multiverse.',
  avatar: 'https://ui-avatars.com/api/?name=User&background=6366f1&color=fff'
};

export default function App() {
  // Auth State
  const [currentUser, setCurrentUser] = useState<string | null>(localStorage.getItem('souldive_session'));

  // Data States (Loaded per user)
  const [characterList, setCharacterList] = useState<Character[]>([]);
  const [roomList, setRoomList] = useState<Room[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [chatHistories, setChatHistories] = useState<Record<string, Message[]>>({});
  
  // Flag to ensure we don't save empty state over existing data on login
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  
  // View Mode: 'HOME' or 'CHAT'
  const [viewMode, setViewMode] = useState<'HOME' | 'CHAT'>('HOME');

  // Selection State
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  
  // Pending Selection for NSFW Warning
  const [pendingSelection, setPendingSelection] = useState<{ type: 'CHAR' | 'ROOM', data: Character | Room } | null>(null);

  // Group Chat State
  const [nextSpeakerId, setNextSpeakerId] = useState<string>('AUTO');

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Modals State
  const [isCharFormOpen, setIsCharFormOpen] = useState(false);
  const [isRoomFormOpen, setIsRoomFormOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);

  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  
  // Delete Management State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [characterToDelete, setCharacterToDelete] = useState<Character | null>(null);

  // Neural Sync (Quota) System - User Specific & Persistent
  const [proQuota, setProQuota] = useState(30);
  const [lastUsageTime, setLastUsageTime] = useState(Date.now()); // For accurate timer
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // --- Auth & Data Loading Logic ---
  useEffect(() => {
    setIsDataLoaded(false); // Reset load status on user change
    if (currentUser) {
      // Load user specific data
      const savedChars = localStorage.getItem(`souldive_${currentUser}_characters`);
      const savedRooms = localStorage.getItem(`souldive_${currentUser}_rooms`);
      const savedProfile = localStorage.getItem(`souldive_${currentUser}_profile`);
      const savedChats = localStorage.getItem(`souldive_${currentUser}_chats`);

      setCharacterList(savedChars ? JSON.parse(savedChars) : CHARACTERS); 
      setRoomList(savedRooms ? JSON.parse(savedRooms) : []);
      setUserProfile(savedProfile ? JSON.parse(savedProfile) : DEFAULT_USER_PROFILE);
      setChatHistories(savedChats ? JSON.parse(savedChats) : {});
      
      // Load Quota with Robust Time-Based Offline Calculation
      const savedQuota = localStorage.getItem(`souldive_${currentUser}_quota`);
      const savedQuotaTime = localStorage.getItem(`souldive_${currentUser}_quota_time`);
      
      if (savedQuota && savedQuotaTime) {
          const lastTime = parseInt(savedQuotaTime, 10);
          const now = Date.now();
          const timePassed = now - lastTime;
          
          // Calculate points regained while offline (1 point per 30s)
          const pointsRegained = Math.floor(timePassed / 30000);
          const currentStored = parseInt(savedQuota, 10);
          
          const newQuota = Math.min(30, currentStored + pointsRegained);
          setProQuota(newQuota);
          
          // "Bank" the remaining time that wasn't enough for a full point
          // Use the actual time minus the remainder to keep the cycle sync
          const remainderTime = timePassed % 30000;
          setLastUsageTime(now - remainderTime); 

      } else {
          setProQuota(30); // Default for new user
          setLastUsageTime(Date.now());
      }
      
      // Save session
      localStorage.setItem('souldive_session', currentUser);
      setIsDataLoaded(true); // Mark data as loaded
    } else {
      // Clear data if logged out
      setCharacterList([]);
      setRoomList([]);
      setChatHistories({});
      setUserProfile(DEFAULT_USER_PROFILE);
      localStorage.removeItem('souldive_session');
      setIsDataLoaded(false);
    }
  }, [currentUser]);

  // --- Persistence Effects ---
  const saveToLocalStorage = useCallback((key: string, data: any) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error("LocalStorage Save Error (Quota Exceeded?):", e);
    }
  }, []);

  // Only save if currentUser is set AND data has been loaded to prevent overwrites
  useEffect(() => {
    if (currentUser && isDataLoaded) {
      saveToLocalStorage(`souldive_${currentUser}_characters`, characterList);
    }
  }, [characterList, currentUser, isDataLoaded, saveToLocalStorage]);

  useEffect(() => {
    if (currentUser && isDataLoaded) {
      saveToLocalStorage(`souldive_${currentUser}_rooms`, roomList);
    }
  }, [roomList, currentUser, isDataLoaded, saveToLocalStorage]);

  useEffect(() => {
    if (currentUser && isDataLoaded) {
      saveToLocalStorage(`souldive_${currentUser}_profile`, userProfile);
    }
  }, [userProfile, currentUser, isDataLoaded, saveToLocalStorage]);

  // Debounced Chat History Persistence
  useEffect(() => {
    if (!currentUser || !isDataLoaded) return;

    const handler = setTimeout(() => {
      saveToLocalStorage(`souldive_${currentUser}_chats`, chatHistories);
    }, 1000);

    return () => clearTimeout(handler);
  }, [chatHistories, currentUser, isDataLoaded, saveToLocalStorage]);

  // Persist Quota Logic
  useEffect(() => {
    if (currentUser && isDataLoaded) {
        localStorage.setItem(`souldive_${currentUser}_quota`, proQuota.toString());
        // We save the EXACT time we calculated this quota state
        // This acts as the anchor for the next calculation
        localStorage.setItem(`souldive_${currentUser}_quota_time`, Date.now().toString());
    }
  }, [proQuota, currentUser, isDataLoaded]);

  // Robust Quota Recharge Loop using Date.now() for precision
  useEffect(() => {
    if (!isDataLoaded) return;

    const interval = setInterval(() => {
        setProQuota(prev => {
            if (prev >= 30) return prev;
            return prev + 1;
        });
    }, 30000); 

    return () => clearInterval(interval);
  }, [isDataLoaded]);

  // Initialize chat when Character changes
  useEffect(() => {
    if (selectedCharacter && viewMode === 'CHAT') {
       if (chatHistories[selectedCharacter.id] && chatHistories[selectedCharacter.id].length > 0) {
         setMessages(chatHistories[selectedCharacter.id]);
       } else {
         const initialMsg: Message = {
            id: generateId(),
            role: MessageRole.MODEL,
            content: {
              thought: `(เชื่อมต่อกับผู้ใช้สำเร็จ... กำลังเริ่มบุคลิกภาพ ${selectedCharacter.name})`,
              speech: selectedCharacter.openingLine
            },
            timestamp: Date.now()
         };
         setMessages([initialMsg]);
         setChatHistories(prev => ({
            ...prev,
            [selectedCharacter.id]: [initialMsg]
         }));
       }
       setTimeout(() => {
          if (inputRef.current) inputRef.current.focus();
       }, 100);
    }
  }, [selectedCharacter?.id, viewMode]);

  // Initialize chat when Room changes
  useEffect(() => {
    if (selectedRoom && viewMode === 'CHAT') {
      setNextSpeakerId('AUTO'); // Reset speaker selection
      
      if (chatHistories[selectedRoom.id] && chatHistories[selectedRoom.id].length > 0) {
         setMessages(chatHistories[selectedRoom.id]);
      } else {
         const initialMsg: Message = {
            id: generateId(),
            role: MessageRole.MODEL,
            characterId: 'SYSTEM',
            content: {
               thought: 'System Init',
               speech: `ห้องแชท "${selectedRoom.name}" เปิดใช้งานแล้ว สมาชิกทุกคนพร้อมคุยครับ!`
            },
            timestamp: Date.now()
         };
         setMessages([initialMsg]);
         setChatHistories(prev => ({
            ...prev,
            [selectedRoom.id]: [initialMsg]
         }));
      }
      setTimeout(() => {
         if (inputRef.current) inputRef.current.focus();
      }, 100);
    }
  }, [selectedRoom?.id, viewMode]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, viewMode]);

  const handleLogin = useCallback((username: string) => {
    setCurrentUser(username);
  }, []);

  const handleLogout = useCallback(() => {
    setCurrentUser(null);
    setViewMode('HOME');
    setIsProfileModalOpen(false);
  }, []);

  const confirmEnterChat = (selection: { type: 'CHAR' | 'ROOM', data: Character | Room }) => {
    if (selection.type === 'CHAR') {
      setSelectedRoom(null);
      setSelectedCharacter(selection.data as Character);
    } else {
      setSelectedCharacter(null);
      setSelectedRoom(selection.data as Room);
    }
    setViewMode('CHAT');
    setPendingSelection(null);
  };

  const handleSelectCharacter = useCallback((char: Character) => {
    if (char.isNSFW) {
      setPendingSelection({ type: 'CHAR', data: char });
    } else {
      setSelectedRoom(null);
      setSelectedCharacter(char);
      setViewMode('CHAT');
      setPendingSelection(null);
    }
  }, []);

  const handleSelectRoom = useCallback((room: Room) => {
    if (room.isNSFW) {
      setPendingSelection({ type: 'ROOM', data: room });
    } else {
      setSelectedCharacter(null);
      setSelectedRoom(room);
      setViewMode('CHAT');
      setPendingSelection(null);
    }
  }, []);

  const handleGoHome = useCallback(() => {
    setViewMode('HOME');
    setSelectedCharacter(null);
    setSelectedRoom(null);
    setSidebarOpen(false);
  }, []);

  const updateHistory = (id: string, newMessages: Message[]) => {
      setChatHistories(prev => ({
          ...prev,
          [id]: newMessages
      }));
  };

  // --- Message Action Handlers ---

  const handleDeleteMessage = (msgId: string) => {
      if(!window.confirm("ลบข้อความนี้?")) return;
      const currentContextId = selectedCharacter?.id || selectedRoom?.id;
      if (!currentContextId) return;

      const updatedMessages = messages.filter(m => m.id !== msgId);
      setMessages(updatedMessages);
      updateHistory(currentContextId, updatedMessages);
  };

  const handleEditMessage = (msg: Message) => {
      setEditingMessage(msg);
      setIsEditModalOpen(true);
  };

  const handleSaveEditedMessage = (msgId: string, newContent: string | DualLayerResponse) => {
      const currentContextId = selectedCharacter?.id || selectedRoom?.id;
      if (!currentContextId) return;

      const updatedMessages = messages.map(m => m.id === msgId ? { ...m, content: newContent } : m);
      setMessages(updatedMessages);
      updateHistory(currentContextId, updatedMessages);
      setEditingMessage(null);
  };

  const handleRegenerate = async () => {
      if (messages.length === 0 || isLoading) return;
      
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.role !== MessageRole.MODEL) return; // Can only regenerate AI response

      // Remove last message
      const historyToUse = messages.slice(0, -1);
      setMessages(historyToUse);
      
      const currentContextId = selectedCharacter?.id || selectedRoom?.id;
      if (currentContextId) updateHistory(currentContextId, historyToUse);

      // Trigger AI Generation with the cropped history
      await triggerAIResponse(historyToUse, undefined);
  };

  // --- Messaging Logic (Refactored) ---

  const triggerAIResponse = async (history: Message[], newUserMsg: string | undefined) => {
    const currentContextId = selectedCharacter?.id || selectedRoom?.id;
    if (!currentContextId) return;

    setIsLoading(true);

    const allowPro = proQuota > 0;
    if (allowPro) {
        setProQuota(prev => Math.max(0, prev - 1));
        setLastUsageTime(Date.now());
    }

    try {
        let responseMsg: Message | null = null;
        let contextHistory: Message[] = [];
        let currentInput = "";
        
        if (newUserMsg) {
             contextHistory = history.slice(0, -1);
             currentInput = newUserMsg;
        } else {
             if (history.length > 0) {
                 const last = history[history.length - 1];
                 if (last.role === MessageRole.USER && typeof last.content === 'string') {
                     contextHistory = history.slice(0, -1);
                     currentInput = last.content;
                 } else {
                     contextHistory = history;
                     currentInput = "..."; 
                 }
             }
        }

        if (selectedRoom) {
            const roomMembers = characterList.filter(c => selectedRoom.memberIds.includes(c.id));
            const isRoomNSFW = !!selectedRoom.isNSFW;
            const roomScenario = selectedRoom.description; 
            
            if (nextSpeakerId === 'AUTO') {
                const response = await generateAutoGroupResponse(
                    roomMembers,
                    contextHistory, 
                    currentInput,
                    allowPro,
                    isRoomNSFW,
                    userProfile,
                    roomScenario
                );

                if (response && response.nextSpeakerId) {
                    responseMsg = {
                        id: generateId(),
                        role: MessageRole.MODEL,
                        characterId: response.nextSpeakerId,
                        content: {
                            thought: response.thought,
                            speech: response.speech
                        },
                        timestamp: Date.now()
                    };
                } else {
                     responseMsg = {
                        id: generateId(),
                        role: MessageRole.MODEL,
                        characterId: 'SYSTEM',
                        content: {
                            thought: 'Error',
                            speech: '...(ทุกคนดูเหมือนจะเงียบไปชั่วขณะ)...'
                        },
                        timestamp: Date.now()
                     };
                }
            } else {
                const targetChar = characterList.find(c => c.id === nextSpeakerId);
                if (targetChar) {
                    const response = await generateRoleplayResponse(
                        targetChar,
                        contextHistory,
                        currentInput,
                        roomMembers,
                        allowPro,
                        isRoomNSFW,
                        userProfile,
                        roomScenario
                    );

                    responseMsg = {
                        id: generateId(),
                        role: MessageRole.MODEL,
                        characterId: targetChar.id,
                        content: response,
                        timestamp: Date.now()
                    };
                }
            }

        } else if (selectedCharacter) {
            const response = await generateRoleplayResponse(
                selectedCharacter, 
                contextHistory, 
                currentInput, 
                [], 
                allowPro,
                !!selectedCharacter.isNSFW,
                userProfile
            );

            responseMsg = {
                id: generateId(),
                role: MessageRole.MODEL,
                content: response,
                timestamp: Date.now()
            };
        }

        if (responseMsg) {
            setMessages(prev => {
                const final = [...prev, responseMsg!];
                updateHistory(currentContextId, final);
                return final;
            });
        }

    } catch (e) {
        console.error(e);
    }

    setIsLoading(false);
    setTimeout(() => {
       if (inputRef.current) inputRef.current.focus();
    }, 100);
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const currentContextId = selectedCharacter?.id || selectedRoom?.id;
    if (!currentContextId) return;

    const userMsg: Message = {
      id: generateId(),
      role: MessageRole.USER,
      content: input,
      timestamp: Date.now()
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    updateHistory(currentContextId, updatedMessages);
    setInput('');
    
    await triggerAIResponse(updatedMessages, userMsg.content as string);
  };

  // --- Other Logic ---

  const handleDeleteSingleHistory = useCallback((id: string) => {
    // Note: Confirmation should be handled by the UI calling this function.
    setChatHistories(prev => {
        const newChats = { ...prev };
        delete newChats[id];
        return newChats;
    });
    
    if ((selectedCharacter?.id === id) || (selectedRoom?.id === id)) {
        handleGoHome();
    }
  }, [chatHistories, selectedCharacter, selectedRoom, handleGoHome]);

  const handleClearChat = useCallback(() => {
      if(window.confirm("ล้างข้อความในห้องนี้ทั้งหมด?")) {
          setMessages([]);
          const currentId = selectedCharacter?.id || selectedRoom?.id;
          if(currentId) {
             setChatHistories(prev => {
                 const newChats = { ...prev };
                 delete newChats[currentId];
                 return newChats;
             });
          }
      }
  }, [selectedCharacter, selectedRoom]);

  const handleClearAllHistory = useCallback(() => {
      setChatHistories({});
      setMessages([]);
      handleGoHome();
  }, [handleGoHome]);

  const handleExportChat = () => {
      if (messages.length === 0) return;
      
      const name = selectedCharacter?.name || selectedRoom?.name || "chat_history";
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(messages, null, 2));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", `${name}_history.json`);
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
  };

  // --- Character Management ---
  
  const handleAddNewCharacter = useCallback(() => {
    setEditingCharacter(null);
    setIsCharFormOpen(true);
  }, []);

  const handleEditCharacter = (char: Character) => {
    setEditingCharacter(char);
    setIsCharFormOpen(true);
  };

  const handleSaveCharacter = (char: Character) => {
    if (editingCharacter) {
      setCharacterList(prev => prev.map(c => c.id === char.id ? char : c));
      if(selectedCharacter?.id === char.id) setSelectedCharacter(char);
    } else {
      setCharacterList(prev => [...prev, char]);
    }
    setIsCharFormOpen(false);
  };

  const handleDeleteCharacter = () => {
    if (characterToDelete) {
      setCharacterList(prev => prev.filter(c => c.id !== characterToDelete.id));
      
      setChatHistories(prev => {
         const newChats = { ...prev };
         delete newChats[characterToDelete.id];
         return newChats;
      });

      if (selectedCharacter?.id === characterToDelete.id) {
        handleGoHome();
      }
      setIsDeleteModalOpen(false);
      setCharacterToDelete(null);
    }
  };

  // --- Room Management ---

  const handleAddNewRoom = useCallback(() => {
    setEditingRoom(null);
    setIsRoomFormOpen(true);
  }, []);

  const handleEditCurrentRoom = () => {
     if (selectedRoom) {
         setEditingRoom(selectedRoom);
         setIsRoomFormOpen(true);
     }
  };

  const handleSaveRoom = (room: Room) => {
    if (editingRoom) {
      setRoomList(prev => prev.map(r => r.id === room.id ? room : r));
      if(selectedRoom?.id === room.id) setSelectedRoom(room);
    } else {
      setRoomList(prev => [...prev, room]);
    }
    setIsRoomFormOpen(false);
  };

  const handleGenerateSnapshot = async () => {
    if (messages.length === 0 || isGeneratingImage) return;
    
    const currentContextId = selectedCharacter?.id || selectedRoom?.id;
    if (!currentContextId) return;

    let activeChar = selectedCharacter;
    let isNSFW = !!selectedCharacter?.isNSFW;

    if (!activeChar && selectedRoom && messages.length > 0) {
        isNSFW = !!selectedRoom.isNSFW;
        const lastModelMsg = [...messages].reverse().find(m => m.role === MessageRole.MODEL && m.characterId !== 'SYSTEM');
        if (lastModelMsg && lastModelMsg.characterId) {
            activeChar = characterList.find(c => c.id === lastModelMsg.characterId) || null;
        }
    }
    
    if (!activeChar && selectedRoom && roomList.length > 0) {
        const roomMembers = characterList.filter(c => selectedRoom.memberIds.includes(c.id));
        if (roomMembers.length > 0) activeChar = roomMembers[0];
    }

    if (!activeChar) {
        if (characterList.length > 0) activeChar = characterList[0];
        else return; 
    }

    setIsGeneratingImage(true);
    
    const lastContextMessages = messages.slice(-3);
    const contextText = lastContextMessages.map(m => {
        if (m.role === MessageRole.USER) return `User: ${m.content}`;
        const c = m.content as DualLayerResponse;
        const speakerName = (m.characterId) 
             ? characterList.find(ch => ch.id === m.characterId)?.name 
             : activeChar?.name;
        
        return `${speakerName}: ${c.speech}`;
    }).join('\n');

    const imageUrl = await generateScenarioSnapshot(activeChar, contextText, isNSFW);
    
    if (imageUrl) {
        const imgMsg: Message = {
            id: generateId(),
            role: MessageRole.MODEL,
            content: { thought: '(สร้างภาพจำลองเหตุการณ์...)', speech: '[ส่งรูปภาพ]' },
            imageUrl: imageUrl,
            timestamp: Date.now(),
            characterId: activeChar.id
        };
        const updated = [...messages, imgMsg];
        setMessages(updated);
        updateHistory(currentContextId, updated);
    } else {
        alert("ไม่สามารถสร้างรูปภาพได้ (อาจติด Policy หรือ Quota)");
    }
    setIsGeneratingImage(false);
  };

  // Auth Guard
  if (!currentUser) {
    return <AuthScreen onLogin={handleLogin} />;
  }

  const currentThemeColor = selectedCharacter?.themeColor || selectedRoom?.themeColor || '#6366f1';
  const currentName = selectedCharacter?.name || selectedRoom?.name || 'SoulDive';
  const currentNSFW = selectedCharacter?.isNSFW || selectedRoom?.isNSFW;

  return (
    <div className="flex h-screen bg-neutral-950 text-neutral-100 overflow-hidden font-sans">
      
      {/* Sidebar */}
      <CharacterSidebar 
        characters={characterList}
        rooms={roomList}
        selectedId={selectedCharacter?.id || selectedRoom?.id || ''}
        onSelectCharacter={handleSelectCharacter}
        onSelectRoom={handleSelectRoom}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onAddNewCharacter={handleAddNewCharacter}
        onAddNewRoom={handleAddNewRoom}
        onGoHome={handleGoHome}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        chatHistories={chatHistories}
        onDeleteHistory={handleDeleteSingleHistory}
        proQuota={proQuota}
      />

      <div className="flex-1 flex flex-col h-full relative">
        
        {viewMode === 'HOME' ? (
          <HomeGrid 
             characters={characterList}
             rooms={roomList}
             onSelectCharacter={handleSelectCharacter}
             onSelectRoom={handleSelectRoom}
             onAddNewCharacter={handleAddNewCharacter}
             onAddNewRoom={handleAddNewRoom}
             chatHistories={chatHistories}
          />
        ) : (
          /* Chat Interface */
          <>
            {/* Header */}
            <header className="h-16 border-b border-neutral-800 bg-neutral-900/80 backdrop-blur flex items-center justify-between px-6 sticky top-0 z-20">
              <div className="flex items-center gap-4">
                <button onClick={() => setSidebarOpen(true)} className="md:hidden text-neutral-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
                
                <div className="flex items-center gap-3 group">
                   {selectedCharacter && (
                     <div className="w-10 h-10 rounded-full border border-neutral-600 overflow-hidden">
                        <img src={selectedCharacter.avatar} className="w-full h-full object-cover" />
                     </div>
                   )}
                   {selectedRoom && (
                     <div className="w-10 h-10 rounded-xl bg-neutral-800 border border-neutral-600 flex items-center justify-center text-xl">
                        🏰
                     </div>
                   )}

                   <div>
                      <h2 className="font-bold text-lg flex items-center gap-2">
                        {currentName}
                        <button 
                            onClick={() => selectedCharacter ? handleEditCharacter(selectedCharacter) : handleEditCurrentRoom()}
                            className="text-neutral-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                            title="แก้ไข"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                        </button>
                      </h2>
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                        <span className="text-xs text-neutral-400">Online</span>
                        {currentNSFW && <span className="text-[10px] text-red-500 font-bold border border-red-900 bg-red-900/20 px-1 rounded">18+</span>}
                      </div>
                   </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                 <QuotaIndicator 
                    quota={proQuota} 
                    maxQuota={30} 
                    lastUsageTime={lastUsageTime} 
                 />

                 <button 
                   onClick={handleExportChat}
                   className="p-2 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors"
                   title="บันทึกประวัติแชท"
                 >
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4-4m0 0l-4 4m4-4v12" />
                    </svg>
                 </button>
                 
                 <button 
                   onClick={handleClearChat}
                   className="p-2 text-neutral-400 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
                   title="ล้างข้อความ"
                 >
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                 </button>
              </div>
            </header>

            {/* Chat Area */}
            <main className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]">
              <div className="max-w-3xl mx-auto flex flex-col gap-6 pb-4">
                {messages.map((msg, index) => {
                  const isUser = msg.role === MessageRole.USER;
                  const isLatest = index === messages.length - 1;
                  
                  // Identify speaker avatar
                  let avatarUrl = userProfile.avatar;
                  if (!isUser) {
                      if (msg.characterId && msg.characterId !== 'SYSTEM') {
                          const c = characterList.find(char => char.id === msg.characterId);
                          if (c) avatarUrl = c.avatar;
                      } else if (selectedCharacter) {
                          avatarUrl = selectedCharacter.avatar;
                      }
                  }

                  return (
                    <div key={msg.id} className={`group flex gap-4 ${isUser ? 'flex-row-reverse' : ''} animate-fade-in relative`}>
                      <div className="flex-shrink-0 flex flex-col items-center gap-1">
                        <div className={`w-10 h-10 rounded-full overflow-hidden border-2 ${isUser ? 'border-indigo-500' : 'border-neutral-600'}`}>
                           <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                        </div>
                        {!isUser && selectedRoom && (
                             <span className="text-[10px] text-neutral-500 max-w-[60px] truncate text-center">
                                {characterList.find(c => c.id === msg.characterId)?.name || 'System'}
                             </span>
                        )}
                      </div>
                      
                      <div className={`relative max-w-[85%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
                          {msg.imageUrl ? (
                             <ImageBubble src={msg.imageUrl} />
                          ) : (
                            isUser ? (
                              <div className="bg-indigo-600 text-white px-4 py-3 rounded-2xl rounded-tr-none shadow-lg">
                                {typeof msg.content === 'string' ? msg.content : ''}
                              </div>
                            ) : (
                              <DualLayerBubble 
                                content={msg.content as DualLayerResponse} 
                                themeColor={currentThemeColor}
                              />
                            )
                          )}
                          
                          {/* Action Toolbar (Hover) */}
                          <div className={`
                             absolute top-0 ${isUser ? 'right-full mr-2' : 'left-full ml-2'}
                             flex items-center gap-1 p-1 rounded-lg bg-neutral-800/80 border border-neutral-700
                             opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm shadow-xl z-20
                          `}>
                             {/* Regenerate (Only for latest Model message) */}
                             {!isUser && isLatest && (
                                <button 
                                  onClick={handleRegenerate}
                                  className="p-1.5 hover:bg-neutral-700 rounded text-neutral-400 hover:text-cyan-400 transition-colors"
                                  title="สร้างใหม่ (Regenerate)"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                  </svg>
                                </button>
                             )}

                             {/* Edit */}
                             <button 
                                onClick={() => handleEditMessage(msg)}
                                className="p-1.5 hover:bg-neutral-700 rounded text-neutral-400 hover:text-yellow-400 transition-colors"
                                title="แก้ไขข้อความ"
                             >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                </svg>
                             </button>

                             {/* Delete */}
                             <button 
                                onClick={() => handleDeleteMessage(msg.id)}
                                className="p-1.5 hover:bg-neutral-700 rounded text-neutral-400 hover:text-red-400 transition-colors"
                                title="ลบข้อความ"
                             >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                             </button>
                          </div>
                      </div>
                    </div>
                  );
                })}
                
                {isLoading && (
                  <div className="flex gap-4 animate-pulse">
                    <div className="w-10 h-10 rounded-full bg-neutral-800"></div>
                    <div className="flex flex-col gap-2 w-full max-w-[60%]">
                       <div className="h-4 bg-neutral-800 rounded w-3/4"></div>
                       <div className="h-4 bg-neutral-800 rounded w-1/2"></div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </main>

            {/* Input Area */}
            <div className="p-4 bg-neutral-900 border-t border-neutral-800 z-20">
              <div className="max-w-3xl mx-auto space-y-2">
                
                <div className="flex justify-between items-center">
                    {/* Speaker Selector (Group Chat Only) */}
                    {selectedRoom && (
                        <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
                            <button
                                onClick={() => setNextSpeakerId('AUTO')}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all border
                                    ${nextSpeakerId === 'AUTO' 
                                        ? 'bg-indigo-600 text-white border-indigo-500' 
                                        : 'bg-neutral-800 text-neutral-400 border-neutral-700 hover:bg-neutral-700'}
                                `}
                            >
                                <span className="text-lg">🤖</span> AI เลือกให้
                            </button>
                            {selectedRoom.memberIds.map(mid => {
                                const char = characterList.find(c => c.id === mid);
                                if (!char) return null;
                                return (
                                    <button
                                        key={mid}
                                        onClick={() => setNextSpeakerId(mid)}
                                        className={`flex items-center gap-2 px-2 py-1 rounded-full text-xs transition-all border min-w-max
                                            ${nextSpeakerId === mid 
                                                ? 'bg-neutral-700 text-white border-neutral-500 ring-1 ring-white' 
                                                : 'bg-neutral-800 text-neutral-400 border-neutral-700 hover:bg-neutral-700'}
                                        `}
                                    >
                                        <img src={char.avatar} className="w-4 h-4 rounded-full object-cover" />
                                        {char.name}
                                    </button>
                                )
                            })}
                        </div>
                    )}
                    
                    {/* Model Status Badge */}
                    <div className={`ml-auto px-2 py-1 rounded text-[10px] font-bold border ${proQuota > 0 ? 'bg-cyan-900/30 text-cyan-400 border-cyan-800' : 'bg-neutral-800 text-neutral-400 border-neutral-700'}`}>
                         Model: {proQuota > 0 ? 'Gemini 3 Pro 🧠' : 'Gemini 2.5 Flash ⚡'}
                    </div>
                </div>

                <div className="relative flex items-end gap-2 bg-neutral-800/50 p-2 rounded-2xl border border-neutral-700 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500/50 transition-all">
                  <button 
                    onClick={handleGenerateSnapshot}
                    disabled={isGeneratingImage || messages.length === 0}
                    className={`p-2 rounded-xl transition-all h-10 w-10 flex items-center justify-center
                      ${isGeneratingImage ? 'bg-neutral-800 animate-pulse' : 'hover:bg-neutral-700 text-neutral-400 hover:text-white'}
                      ${currentNSFW ? 'text-red-400 hover:text-red-300' : ''}
                    `}
                    title={currentNSFW ? "สร้างภาพ (18+ Mode Enabled)" : "สร้างภาพจำลองเหตุการณ์"}
                  >
                    {isGeneratingImage ? (
                       <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    ) : (
                       <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                       </svg>
                    )}
                  </button>

                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    className="flex-1 bg-transparent border-none outline-none focus:outline-none focus:ring-0 focus:border-none ring-0 shadow-none text-white placeholder-neutral-500 py-2.5 max-h-32 appearance-none"
                    style={{ boxShadow: 'none' }}
                    placeholder="พิมพ์ข้อความ..."
                    disabled={isLoading}
                    autoComplete="off"
                  />

                  <button 
                    onClick={handleSendMessage}
                    disabled={!input.trim() || isLoading}
                    className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg h-10 w-10 flex items-center justify-center"
                  >
                    {isLoading ? (
                      <div className="w-2 h-2 bg-white rounded-full animate-bounce" />
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 transform rotate-90" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                      </svg>
                    )}
                  </button>
                </div>
                <div className="text-center">
                    <p className="text-[10px] text-neutral-600">AI อาจแสดงผลลัพธ์ที่ไม่ถูกต้อง โปรดตรวจสอบข้อมูลสำคัญ</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modals */}
      <CharacterForm 
        isOpen={isCharFormOpen} 
        onClose={() => setIsCharFormOpen(false)} 
        onSubmit={handleSaveCharacter}
        onDelete={(char) => {
          setIsCharFormOpen(false);
          setCharacterToDelete(char);
          setIsDeleteModalOpen(true);
        }}
        initialData={editingCharacter}
      />

      <RoomForm
        isOpen={isRoomFormOpen}
        onClose={() => setIsRoomFormOpen(false)}
        onSubmit={handleSaveRoom}
        availableCharacters={characterList}
        initialData={editingRoom}
      />
      
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        userProfile={userProfile}
        onSave={(p) => setUserProfile(p)}
        onLogout={handleLogout}
        onClearHistory={handleClearAllHistory}
        username={currentUser || ''}
        chatHistories={chatHistories}
        characters={characterList}
        rooms={roomList}
        onDeleteHistory={handleDeleteSingleHistory}
      />

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteCharacter}
        title="ลบตัวละคร?"
        message={`คุณแน่ใจหรือไม่ที่จะลบ "${characterToDelete?.name}"? การกระทำนี้ไม่สามารถย้อนกลับได้`}
      />
      
      <NSFWWarningModal
        isOpen={!!pendingSelection}
        onClose={() => setPendingSelection(null)}
        onConfirm={() => pendingSelection && confirmEnterChat(pendingSelection)}
      />

      <EditMessageModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleSaveEditedMessage}
        message={editingMessage}
      />

    </div>
  );
}