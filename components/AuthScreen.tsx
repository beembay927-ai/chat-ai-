
import React, { useState, useEffect } from 'react';

interface AuthScreenProps {
  onLogin: (username: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [userCount, setUserCount] = useState(0);

  useEffect(() => {
    const users = JSON.parse(localStorage.getItem('souldive_users') || '{}');
    setUserCount(Object.keys(users).length);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username || !password) {
      setError('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }

    let users = JSON.parse(localStorage.getItem('souldive_users') || '{}');

    if (isRegistering) {
      if (users[username]) {
        setError('ชื่อผู้ใช้นี้ถูกใช้งานแล้ว');
        return;
      }

      const currentUsers = Object.keys(users);
      
      // Enforce 2-User Limit Logic
      if (currentUsers.length >= 2) {
        // Find the oldest user (First key in the object usually represents insertion order in modern JS)
        const userToRemove = currentUsers[0];
        
        // 1. Remove from Auth list
        delete users[userToRemove];
        
        // 2. Clean up their data to save space
        localStorage.removeItem(`souldive_${userToRemove}_characters`);
        localStorage.removeItem(`souldive_${userToRemove}_rooms`);
        localStorage.removeItem(`souldive_${userToRemove}_profile`);
        localStorage.removeItem(`souldive_${userToRemove}_chats`);
        localStorage.removeItem(`souldive_${userToRemove}_quota`);
        localStorage.removeItem(`souldive_${userToRemove}_quota_time`);
        
        console.log(`System Limit: Removed old user '${userToRemove}' to make space.`);
      }

      // Register new user
      users[username] = password;
      localStorage.setItem('souldive_users', JSON.stringify(users));
      
      // Auto login after register
      onLogin(username);
    } else {
      // Login Logic
      if (users[username] && users[username] === password) {
        onLogin(username);
      } else {
        setError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-neutral-950 to-black p-4">
      <div className="w-full max-w-md bg-neutral-900/80 backdrop-blur-md border border-neutral-800 p-8 rounded-2xl shadow-2xl animate-fade-in relative overflow-hidden">
        
        {/* Decorative background elements */}
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-pink-500/10 rounded-full blur-2xl"></div>

        <div className="text-center mb-8 relative z-10">
          <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 font-mono tracking-tighter mb-2">
            SOULDIVE
          </h1>
          <p className="text-neutral-400 text-sm">
            {isRegistering ? 'ลงทะเบียนผู้ใช้งานใหม่' : 'เข้าสู่ระบบเพื่อเชื่อมต่อมิติคู่ขนาน'}
          </p>
          
          {/* Storage Status Indicator */}
          <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-800/50 border border-neutral-700">
             <div className={`w-2 h-2 rounded-full ${userCount >= 2 ? 'bg-amber-500' : 'bg-emerald-500'}`}></div>
             <span className="text-[10px] text-neutral-400 font-mono">
               System Memory: {userCount}/2 Slots
             </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
          <div>
            <label className="block text-xs font-mono text-neutral-500 mb-1">ชื่อผู้ใช้ (Username)</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-3 text-white focus:border-indigo-500 outline-none transition-all placeholder-neutral-600"
              placeholder="ตั้งชื่อผู้ใช้..."
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-neutral-500 mb-1">รหัสผ่าน (Password)</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-3 text-white focus:border-indigo-500 outline-none transition-all placeholder-neutral-600"
              placeholder="ตั้งรหัสผ่าน..."
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center animate-pulse">
              {error}
            </div>
          )}

          {isRegistering && userCount >= 2 && (
             <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] text-center">
               ⚠️ หน่วยความจำเต็ม: การสมัครใหม่จะลบบัญชีที่เก่าที่สุดออก
             </div>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-lg shadow-indigo-500/20 transition-all mt-4"
          >
            {isRegistering ? 'สมัครสมาชิก (Register)' : 'เข้าสู่ระบบ (Login)'}
          </button>
        </form>

        <div className="mt-6 text-center relative z-10">
          <button
            onClick={() => {
              setIsRegistering(!isRegistering);
              setError('');
            }}
            className="text-sm text-neutral-500 hover:text-white transition-colors underline decoration-dotted"
          >
            {isRegistering ? 'มีบัญชีอยู่แล้ว? เข้าสู่ระบบ' : 'ยังไม่มีบัญชี? สมัครสมาชิก'}
          </button>
        </div>

      </div>
    </div>
  );
};
