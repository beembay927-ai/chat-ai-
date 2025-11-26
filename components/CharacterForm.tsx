
import React, { useState, useEffect } from 'react';
import { Character } from '../types';
import { generateCharacterProfile, generateEnhancedText, generateDescriptionFromImage } from '../services/geminiService';

interface CharacterFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (char: Character) => void;
  onDelete?: (char: Character) => void;
  initialData?: Character | null;
}

const DEFAULT_SYSTEM_PROMPT_TEMPLATE = `You are [Character Name] from [World].
Personality: [Describe personality here].

CRITICAL INSTRUCTION: You must respond in a JSON format with two keys: 'thought' and 'speech'.
LANGUAGE: THAI (ภาษาไทย).
- 'thought': Your inner monologue. Deep analysis, hidden feelings.
- 'speech': What you actually say to the user.

Example JSON:
{
  "thought": "(คิดในใจ...)",
  "speech": "พูดกับผู้ใช้..."
}`;

export const CharacterForm: React.FC<CharacterFormProps> = ({ isOpen, onClose, onSubmit, onDelete, initialData }) => {
  const [formData, setFormData] = useState<Partial<Character>>({
    name: '',
    world: '',
    description: '',
    age: '',
    height: '',
    bio: '',
    avatar: 'https://picsum.photos/seed/new/200/200',
    themeColor: '#6366f1',
    openingLine: '',
    systemPrompt: DEFAULT_SYSTEM_PROMPT_TEMPLATE,
    isNSFW: false
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [isExpanding, setIsExpanding] = useState(false);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      setFormData({
        name: '',
        world: '',
        description: '',
        age: '',
        height: '',
        bio: '',
        avatar: `https://picsum.photos/seed/${Math.random()}/200/200`,
        themeColor: '#6366f1',
        openingLine: '',
        systemPrompt: DEFAULT_SYSTEM_PROMPT_TEMPLATE,
        isNSFW: false
      });
    }
  }, [initialData, isOpen]);

  const handleAutoGenerate = async () => {
    if (!formData.name) {
      alert("กรุณาใส่ชื่อตัวละครก่อนครับ");
      return;
    }

    setIsGenerating(true);
    const profile = await generateCharacterProfile(formData.name);
    setIsGenerating(false);

    if (profile) {
      setFormData(prev => ({
        ...prev,
        ...profile,
        // Use the avatar found by AI, fallback to a seed if AI failed to find one
        avatar: profile.avatar || `https://picsum.photos/seed/${profile.name}/200/200` 
      }));
    } else {
      alert("ไม่สามารถสร้างข้อมูลได้ กรุณาลองใหม่");
    }
  };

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

  const handleExpandText = async (field: 'description' | 'openingLine' | 'bio') => {
      const currentText = formData[field];
      if (!currentText || !formData.name) {
          alert("กรุณาใส่ชื่อตัวละครและข้อความร่างก่อนครับ");
          return;
      }
      
      setIsExpanding(true);
      const enhanced = await generateEnhancedText(formData.name, currentText);
      setIsExpanding(false);

      if (enhanced) {
          setFormData(prev => ({ ...prev, [field]: enhanced }));
      }
  };

  const handleAnalyzeImage = async () => {
    if (!formData.avatar) {
      alert("กรุณาอัปโหลดรูปภาพก่อนวิเคราะห์ครับ");
      return;
    }

    setIsAnalyzingImage(true);
    const description = await generateDescriptionFromImage(formData.avatar);
    setIsAnalyzingImage(false);

    if (description) {
      setFormData(prev => ({ 
        ...prev, 
        description: description 
      }));
    } else {
      alert("ไม่สามารถวิเคราะห์ภาพได้ (อาจเป็นเพราะลิงก์ภายนอกถูกบล็อก) แนะนำให้อัปโหลดไฟล์รูปภาพแทนครับ");
    }
  };

  const handleResetSystemPrompt = () => {
      if (window.confirm("ต้องการรีเซ็ต System Prompt เป็นค่าเริ่มต้นหรือไม่?")) {
          setFormData(prev => ({
              ...prev,
              systemPrompt: DEFAULT_SYSTEM_PROMPT_TEMPLATE
                  .replace('[Character Name]', prev.name || '')
                  .replace('[World]', prev.world || '')
                  .replace('[Describe personality here]', prev.description || '')
          }));
      }
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;

    const id = initialData?.id || Math.random().toString(36).substring(2, 9).toUpperCase();
    
    onSubmit({
      ...formData,
      id,
      accentColor: 'indigo'
    } as Character);
    
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      
      <div className="bg-neutral-900 border border-neutral-700 w-full max-w-4xl rounded-2xl shadow-2xl relative flex flex-col max-h-[90vh] animate-fade-in">
        <div className="p-6 border-b border-neutral-800 flex justify-between items-center bg-neutral-800/50 rounded-t-2xl">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            {initialData ? '✏️ แก้ไขตัวละคร' : '✨ สร้างตัวละครใหม่'}
          </h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-white">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-6 custom-scrollbar">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Column: Identity & Appearance */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-neutral-500 mb-1">ชื่อตัวละคร</label>
                <div className="flex gap-2 relative">
                  <input 
                    type="text" 
                    required
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                    className="flex-1 bg-neutral-950 border border-neutral-700 rounded-lg pl-4 pr-12 py-2 text-white focus:border-indigo-500 outline-none"
                    placeholder="เช่น นารูโตะ"
                  />
                  {/* Compact Auto Button inside Input */}
                  <button
                    type="button"
                    onClick={handleAutoGenerate}
                    disabled={isGenerating || !formData.name}
                    className="absolute right-1 top-1 bottom-1 w-9 rounded flex items-center justify-center bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 disabled:bg-neutral-800 transition-colors"
                    title="Auto Fill (ค้นหาข้อมูลและรูปภาพอัตโนมัติ)"
                  >
                    {isGenerating ? (
                       <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    ) : (
                      <span className="text-sm">✨</span>
                    )}
                  </button>
                </div>
                <p className="text-[10px] text-neutral-500 mt-1">
                  พิมพ์ชื่อแล้วกดปุ่ม ✨ เพื่อให้ AI กรอกข้อมูลและหารูปให้
                </p>
              </div>

              {/* Age & Height Group */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-neutral-500 mb-1">อายุ (Age)</label>
                  <input 
                    type="text" 
                    value={formData.age || ''}
                    onChange={e => setFormData({...formData, age: e.target.value})}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2 text-white text-sm focus:border-indigo-500 outline-none"
                    placeholder="เช่น 17 ปี"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-neutral-500 mb-1">ส่วนสูง (Height)</label>
                  <input 
                    type="text" 
                    value={formData.height || ''}
                    onChange={e => setFormData({...formData, height: e.target.value})}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2 text-white text-sm focus:border-indigo-500 outline-none"
                    placeholder="เช่น 175 ซม."
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-neutral-500 mb-1">เรื่อง / โลก (World)</label>
                <input 
                  type="text" 
                  required
                  value={formData.world}
                  onChange={e => setFormData({...formData, world: e.target.value})}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2 text-white focus:border-indigo-500 outline-none"
                  placeholder="เช่น Naruto Shippuden"
                />
              </div>

               <div>
                <label className="block text-xs font-mono text-neutral-500 mb-1">สีธีม (Theme Color)</label>
                <div className="flex gap-2 items-center">
                  <input 
                    type="color" 
                    value={formData.themeColor}
                    onChange={e => setFormData({...formData, themeColor: e.target.value})}
                    className="h-10 w-20 rounded cursor-pointer bg-transparent"
                  />
                  <span className="text-xs text-neutral-400 font-mono">{formData.themeColor}</span>
                  
                  <div className="flex-1"></div>

                  <button
                    type="button"
                    onClick={handleAnalyzeImage}
                    disabled={!formData.avatar || isAnalyzingImage}
                    className="px-3 py-2 rounded bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-300 hover:text-white border border-neutral-700 transition-colors flex items-center gap-1"
                    title="วิเคราะห์รูปภาพเพื่อสร้างคำอธิบาย"
                  >
                     {isAnalyzingImage ? (
                        <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                     ) : (
                        <span>👁️ วิเคราะห์รูป</span>
                     )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-neutral-500 mb-1">รูปประจำตัว (URL หรือ อัปโหลด)</label>
                <div className="flex gap-2 items-center">
                  <div className="w-12 h-12 rounded-full overflow-hidden border border-neutral-600 flex-shrink-0 bg-neutral-800 relative group flex items-center justify-center">
                    <span className="text-xs text-neutral-500 absolute">?</span>
                    <img 
                        src={formData.avatar} 
                        alt="Preview" 
                        className="w-full h-full object-cover relative z-10" 
                        onError={(e) => {
                            e.currentTarget.style.display = 'none';
                        }} 
                    />
                  </div>
                  <input 
                    type="text" 
                    value={formData.avatar}
                    onChange={e => setFormData({...formData, avatar: e.target.value})}
                    className="flex-1 bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2 text-white text-sm focus:border-indigo-500 outline-none truncate"
                    placeholder="https://..."
                  />
                  <label className="cursor-pointer p-2 bg-neutral-800 hover:bg-neutral-700 rounded-lg border border-neutral-700 hover:text-white text-neutral-400 transition-colors flex-shrink-0" title="อัปโหลดรูปภาพ">
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                     </svg>
                     <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                  </label>
                </div>
              </div>

              {/* 18+ Toggle */}
              <div 
                className={`flex items-center gap-3 mt-4 p-3 border rounded-lg transition-all cursor-pointer select-none
                  ${formData.isNSFW 
                    ? 'bg-red-900/20 border-red-500/50' 
                    : 'bg-neutral-800/30 border-neutral-800 hover:bg-neutral-800/50'}`}
                onClick={() => setFormData({...formData, isNSFW: !formData.isNSFW})}
              >
                <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors
                   ${formData.isNSFW ? 'bg-red-600 border-red-600' : 'border-neutral-500'}`}
                >
                  {formData.isNSFW && (
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <div>
                  <label className={`text-xs font-bold ${formData.isNSFW ? 'text-red-400' : 'text-neutral-400'}`}>
                    เนื้อหา 18+ (Mature Content)
                  </label>
                  <p className="text-[10px] text-neutral-500">
                    อนุญาตให้ตัวละครใช้คำพูดหรือเนื้อหาที่รุนแรง/วาบหวิว
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Personality & Backstory */}
            <div className="space-y-4">
               <div className="relative">
                <label className="block text-xs font-mono text-neutral-500 mb-1 flex justify-between items-center">
                    <span>คำอธิบายสั้นๆ (Description)</span>
                    <button 
                        type="button"
                        onClick={() => handleExpandText('description')}
                        disabled={isExpanding || !formData.name || !formData.description}
                        className="text-[10px] flex items-center gap-1 text-indigo-400 hover:text-indigo-300 disabled:opacity-50 transition-colors"
                    >
                        <span>✨ AI ขยายความ</span>
                    </button>
                </label>
                <textarea 
                  required
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2 text-white text-sm h-20 focus:border-indigo-500 outline-none resize-none"
                  placeholder="ประวัติย่อหรือลักษณะเด่น..."
                />
              </div>

              <div className="relative">
                <label className="block text-xs font-mono text-neutral-500 mb-1 flex justify-between items-center">
                    <span>ประวัติความเป็นมา (Biography)</span>
                    <button 
                        type="button"
                        onClick={() => handleExpandText('bio')}
                        disabled={isExpanding || !formData.name || !formData.bio}
                        className="text-[10px] flex items-center gap-1 text-indigo-400 hover:text-indigo-300 disabled:opacity-50 transition-colors"
                    >
                        <span>✨ AI ขยายความ</span>
                    </button>
                </label>
                <textarea 
                  value={formData.bio || ''}
                  onChange={e => setFormData({...formData, bio: e.target.value})}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2 text-white text-sm h-32 focus:border-indigo-500 outline-none resize-none"
                  placeholder="ประวัติอย่างละเอียด, ความหลัง, เป้าหมาย..."
                />
              </div>

              <div className="relative">
                <label className="block text-xs font-mono text-neutral-500 mb-1 flex justify-between items-center">
                    <span>ประโยคเปิดตัว (First Message)</span>
                    <button 
                        type="button"
                        onClick={() => handleExpandText('openingLine')}
                        disabled={isExpanding || !formData.name || !formData.openingLine}
                        className="text-[10px] flex items-center gap-1 text-indigo-400 hover:text-indigo-300 disabled:opacity-50 transition-colors"
                    >
                        <span>✨ AI ขยายความ</span>
                    </button>
                </label>
                <textarea 
                  required
                  value={formData.openingLine}
                  onChange={e => setFormData({...formData, openingLine: e.target.value})}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2 text-white text-sm h-20 focus:border-indigo-500 outline-none resize-none"
                  placeholder="สิ่งที่ตัวละครพูดเมื่อเริ่มแชท..."
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-neutral-800">
            <label className="block text-xs font-mono text-indigo-400 mb-1 flex justify-between items-end">
              <div>
                 <span>System Prompt (คำสั่งควบคุม AI)</span>
                 <span className="text-neutral-500 ml-2 text-[10px]">*สำคัญมาก ห้ามลบรูปแบบ JSON</span>
              </div>
              <button 
                type="button" 
                onClick={handleResetSystemPrompt}
                className="text-[10px] px-2 py-1 bg-neutral-800 rounded hover:bg-neutral-700 text-neutral-400 transition-colors"
              >
                ↺ รีเซ็ตค่าเริ่มต้น
              </button>
            </label>
            <textarea 
              required
              value={formData.systemPrompt}
              onChange={e => setFormData({...formData, systemPrompt: e.target.value})}
              className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-3 text-neutral-300 text-xs font-mono h-48 focus:border-indigo-500 outline-none"
              placeholder="ใส่คำสั่งควบคุม AI ที่นี่..."
            />
          </div>

        </form>

        <div className="p-6 border-t border-neutral-800 bg-neutral-800/50 rounded-b-2xl flex items-center justify-between">
          <div>
            {initialData && onDelete && (
              <button 
                type="button"
                onClick={() => onDelete(initialData as Character)}
                className="px-4 py-2 rounded-lg text-red-500 bg-red-500/10 hover:bg-red-500 hover:text-white transition-all text-sm flex items-center gap-2 border border-red-500/20"
              >
                ลบตัวละคร
              </button>
            )}
          </div>
          
          <div className="flex gap-3">
            <button 
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-700 transition-colors text-sm"
            >
              ยกเลิก
            </button>
            <button 
              onClick={handleSubmit}
              className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium shadow-lg shadow-indigo-500/20 transition-all text-sm"
            >
              {initialData ? 'บันทึก' : 'สร้างตัวละคร'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
