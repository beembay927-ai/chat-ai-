
import React, { useState, useEffect } from 'react';

interface QuotaIndicatorProps {
  quota: number;
  maxQuota: number;
  lastUsageTime: number; // To calculate countdown
}

export const QuotaIndicator: React.FC<QuotaIndicatorProps> = ({ quota, maxQuota, lastUsageTime }) => {
  const [secondsUntilRecharge, setSecondsUntilRecharge] = useState(0);

  // Constants
  const RECHARGE_INTERVAL_MS = 30000; // 30 seconds

  useEffect(() => {
    if (quota >= maxQuota) {
      setSecondsUntilRecharge(0);
      return;
    }

    const updateTimer = () => {
      const now = Date.now();
      // Calculate how much time passed since the last effective "sync" point
      // Ideally, the parent component manages the exact "last recharge timestamp".
      // Here we simulate a visual countdown based on the interval loop.
      
      // Since specific timestamp logic is complex to sync perfectly with parent interval without context,
      // we will use a visual-only countdown that resets whenever quota changes (handled by effect dependency).
    };

    // Simple visual countdown logic derived from quota state changes
    // Assuming the parent updates quota exactly every 30s
    let timeLeft = 30;
    setSecondsUntilRecharge(timeLeft);

    const interval = setInterval(() => {
      timeLeft -= 1;
      if (timeLeft < 0) timeLeft = 30; // Loop visual timer (syncs loosely with parent)
      setSecondsUntilRecharge(timeLeft);
    }, 1000);

    return () => clearInterval(interval);
  }, [quota, maxQuota]);

  // Determine State Colors
  let colorClass = 'text-cyan-400 bg-cyan-500';
  let label = 'Pro Intelligence';
  
  if (quota <= 0) {
    colorClass = 'text-neutral-500 bg-neutral-600';
    label = 'Saver Mode (Flash)';
  } else if (quota < 10) {
    colorClass = 'text-amber-400 bg-amber-500';
    label = 'Low Energy';
  }

  const percentage = Math.min(100, Math.max(0, (quota / maxQuota) * 100));

  return (
    <div className="hidden md:flex flex-col items-end mr-4 group relative cursor-help">
      <div className="flex items-center gap-2 mb-1">
        {quota < maxQuota && quota > 0 && (
          <span className="text-[10px] font-mono text-neutral-600 animate-pulse">
            +1 in {secondsUntilRecharge}s
          </span>
        )}
        <span className={`text-xs font-bold tracking-wider ${colorClass.split(' ')[0]}`}>
          {quota > 0 ? `NEURAL SYNC: ${quota}/${maxQuota}` : 'SAVER MODE'}
        </span>
        <span className={`${quota > 0 ? colorClass.split(' ')[0] : 'text-neutral-500'}`}>
          {quota > 0 ? '⚡' : '♾️'}
        </span>
      </div>

      {/* Progress Bar Container */}
      <div className="w-32 h-1.5 bg-neutral-800 rounded-full overflow-hidden relative border border-neutral-700/50">
        <div 
          className={`h-full transition-all duration-700 ease-out shadow-[0_0_10px_currentColor] ${colorClass.split(' ')[1]}`} 
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Tooltip */}
      <div className="absolute top-full right-0 mt-2 w-56 p-3 bg-neutral-900 border border-neutral-700 rounded-xl shadow-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
        <h4 className={`text-xs font-bold mb-1 ${colorClass.split(' ')[0]}`}>{label}</h4>
        <p className="text-[10px] text-neutral-400 leading-relaxed">
          {quota > 0 
            ? "ใช้โมเดล Gemini 3 Pro เพื่อความคิดที่ลึกซึ้งและการ roleplay ที่สมจริงที่สุด (คืนค่า 1 แต้มทุก 30 วินาที)"
            : "โควต้าหมดชั่วคราว ระบบสลับไปใช้ Gemini 2.5 Flash (ความเร็วสูง) เพื่อให้คุยต่อได้ไม่สะดุด"}
        </p>
      </div>
    </div>
  );
};
