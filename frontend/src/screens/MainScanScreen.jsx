import React, { useState } from 'react';
import { useLanguage } from '../LanguageContext';
import ResultOverlay from './ResultOverlay';
import { saveResultToHistory, getScanStreak } from '../historyManager';

const BottomNavItem = ({ icon, label, active, onClick, isCam }) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center gap-1 transition-all duration-200 ${isCam ? '' : 'flex-1'}`}
  >
    {isCam ? (
      <div className="w-14 h-14 rounded-full bg-electric shadow-glow flex items-center justify-center -mt-5 border-4 border-cream active:scale-95 transition-transform">
        {icon}
      </div>
    ) : (
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${active ? 'bg-electric/10' : ''}`}>
        {icon}
      </div>
    )}
    {!isCam && (
      <span className={`text-[10px] font-medium transition-colors ${active ? 'text-electric' : 'text-gray-400'}`}>
        {label}
      </span>
    )}
  </button>
);

const FaceSVG = ({ onTap }) => {
  const [tapped, setTapped] = useState(null);

  const regions = [
    { id: 'forehead', label: 'Forehead', cx: 100, cy: 52, rx: 44, ry: 20 },
    { id: 'leftCheek', label: 'Left cheek', cx: 52, cy: 115, rx: 28, ry: 22 },
    { id: 'rightCheek', label: 'Right cheek', cx: 148, cy: 115, rx: 28, ry: 22 },
    { id: 'nose', label: 'Nose', cx: 100, cy: 108, rx: 18, ry: 18 },
    { id: 'chin', label: 'Chin', cx: 100, cy: 162, rx: 28, ry: 16 },
    { id: 'neck', label: 'Neck', cx: 100, cy: 196, rx: 22, ry: 16 },
  ];

  const handleTap = (r) => {
    setTapped(r.id);
    onTap(r.label);
    setTimeout(() => setTapped(null), 1200);
  };

  return (
    <svg viewBox="0 0 200 230" width="200" height="230" className="drop-shadow-lg">
      <rect x="82" y="175" width="36" height="44" rx="12" fill="#E8C8A0" stroke="#c9a07a" strokeWidth="1.5" />
      <ellipse cx="100" cy="100" rx="72" ry="88" fill="#F5D6B0" stroke="#c9a07a" strokeWidth="1.5" />
      <path d="M40 120 Q30 175 100 195 Q170 175 160 120" fill="#F5D6B0" stroke="#c9a07a" strokeWidth="1.5" />
      <ellipse cx="72" cy="94" rx="13" ry="9" fill="white" stroke="#b5895a" strokeWidth="1" />
      <ellipse cx="128" cy="94" rx="13" ry="9" fill="white" stroke="#b5895a" strokeWidth="1" />
      <circle cx="73" cy="95" r="5" fill="#3B2507" />
      <circle cx="129" cy="95" r="5" fill="#3B2507" />
      {/* Regions */}
      {regions.map(r => (
        <ellipse
          key={r.id}
          cx={r.cx}
          cy={r.cy}
          rx={r.rx}
          ry={r.ry}
          fill={tapped === r.id ? 'rgba(47,111,235,0.25)' : 'rgba(47,111,235,0)'}
          stroke={tapped === r.id ? '#2F6FEB' : 'rgba(47,111,235,0.25)'}
          strokeWidth={tapped === r.id ? 2 : 1}
          className="cursor-pointer transition-all duration-300"
          onClick={() => handleTap(r)}
        />
      ))}
    </svg>
  );
};

const BottomSheet = ({ onScan, onDismiss }) => {
  const { t } = useLanguage();
  return (
    <div className="absolute bottom-24 left-0 right-0 px-5 z-30 animate-springUp">
      <div className="glass-navy rounded-3xl p-6 shadow-2xl border border-white/20">
        <div className="w-12 h-1.5 bg-white/30 rounded-full mx-auto mb-5" />
        <div className="flex items-start gap-4 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-electric/20 flex items-center justify-center flex-shrink-0 mt-0.5 border border-electric/40">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
          </div>
          <div>
            <p className="text-base font-heading font-bold text-white mb-1.5">{t('scanPromptTitle', 'Start a face spot assessment')}</p>
            <p className="text-sm text-blue-100/70 leading-relaxed font-medium">{t('scanPromptQuestion', 'Ready to track your skin health today?')}</p>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <button onClick={onScan} className="btn-primary py-4 text-base shadow-glow">{t('startScan', 'Start Scan')}</button>
          <button onClick={onDismiss} className="btn-outline py-4 text-base border-white/30 text-white hover:bg-white/10">{t('showAround', 'Look Around')}</button>
        </div>
      </div>
    </div>
  );
};

export default function MainScanScreen({ onNavigate }) {
  const { t } = useLanguage();
  const [showSheet, setShowSheet] = useState(true);
  const [activeNav, setActiveNav] = useState('body');
  const streak = getScanStreak();
  
  const [uploadResult, setUploadResult] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const handleFileUpload = async (file) => {
    if (!file) return;

    setIsUploading(true);
    setErrorMsg(null);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('http://localhost:8000/analyze', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data = await res.json();
      saveResultToHistory(data);
      setUploadResult(data);
    } catch (err) {
      console.error(err);
      setErrorMsg('Unable to reach analysis server. Please check your connection.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-cream overflow-hidden relative screen-enter">
      {/* Header */}
      <div className="px-6 pt-12 pb-4 bg-white shadow-sm rounded-b-3xl relative z-20">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-4">
            <div className="relative">
              <img src="https://ui-avatars.com/api/?name=Deepika&background=1A2E5A&color=fff&rounded=true&size=128" alt="Avatar" className="w-12 h-12 rounded-full border-2 border-white shadow-md" />
              <div className="absolute top-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full"></div>
            </div>
            <div>
              <p className="text-[11px] text-gray-400 font-sans uppercase tracking-widest font-bold mb-0.5">Welcome back</p>
              <div className="flex items-center gap-2">
                <p className="text-lg font-bold text-navy font-heading">Deepika</p>
              </div>
              <p className="text-[11px] font-medium text-gray-500 mt-0.5">Last scan: Today</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
             {streak > 0 && (
              <span className="text-xs font-bold text-electric bg-electric/10 px-2.5 py-1 rounded-lg flex items-center gap-1.5 shadow-sm">
                🔥 {streak} {streak === 1 ? 'Day' : 'Days'} Streak
              </span>
            )}
          </div>
        </div>

        {/* Info Banner */}
        <div className="rounded-2xl bg-gradient-to-br from-navy to-electric p-4 flex items-center gap-4 shadow-lg active:scale-95 transition-transform cursor-pointer">
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
             <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
          </div>
          <div className="flex-1">
            <p className="text-sm font-heading font-bold text-white mb-0.5">Set Scan Reminder</p>
            <p className="text-[11px] text-blue-100 font-medium">Keep your streak going and stay healthy</p>
          </div>
          <button className="flex-shrink-0 bg-white text-navy rounded-full p-2 hover:bg-gray-100 transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
          </button>
        </div>
      </div>

      {/* Face map area */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 relative">
        <div className="absolute w-64 h-64 rounded-full bg-electric/10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 blur-[50px] pointer-events-none" />
        <div className="scale-110 mb-6 drop-shadow-2xl">
          <FaceSVG onTap={() => {}} />
        </div>
        
        <div className="mt-2 w-full z-10" 
             onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
             onDragLeave={() => setIsDragOver(false)}
             onDrop={(e) => { e.preventDefault(); setIsDragOver(false); handleFileUpload(e.dataTransfer.files[0]); }}>
          <label className={`w-full py-6 flex flex-col items-center justify-center gap-3 cursor-pointer bg-white/80 backdrop-blur-md rounded-2xl border-2 transition-all duration-300 ${isDragOver ? 'border-electric bg-electric/5 scale-105 shadow-glow' : 'border-dashed border-gray-300 hover:border-electric/50 hover:bg-white'} ${isUploading ? 'opacity-70 pointer-events-none animate-pulseBorder' : ''} shadow-sm`}>
            {isUploading ? (
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-4 border-electric/30 border-t-electric rounded-full animate-spin"></div>
                <span className="text-sm font-bold text-electric">Analyzing image...</span>
              </div>
            ) : (
              <>
                <div className="w-12 h-12 rounded-full bg-electric/10 flex items-center justify-center text-electric">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                </div>
                <div className="text-center">
                  <span className="text-base font-bold text-navy block mb-0.5">Upload or Drop Image</span>
                  <span className="text-[11px] text-gray-500 font-medium">Select a photo for instant AI analysis</span>
                </div>
              </>
            )}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e.target.files[0])} disabled={isUploading} />
          </label>
          {errorMsg && <p className="text-red-500 text-xs text-center mt-3 font-semibold bg-red-50 p-3 rounded-xl border border-red-200 animate-fadeIn">{errorMsg}</p>}
        </div>
      </div>


      {showSheet && (
        <BottomSheet
          onScan={() => { setShowSheet(false); onNavigate('camera'); }}
          onDismiss={() => setShowSheet(false)}
        />
      )}

      {/* Bottom Nav */}
      <div className="h-20 glass border-t border-white/60 flex items-center justify-around px-4 z-20">
        <BottomNavItem
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={activeNav === 'body' ? '#2F6FEB' : '#9CA3AF'} strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>}
          label={t('navMyBody')} active={activeNav === 'body'} onClick={() => setActiveNav('body')}
        />
        <BottomNavItem
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={activeNav === 'inbox' ? '#2F6FEB' : '#9CA3AF'} strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>}
          label="History" active={activeNav === 'inbox'} onClick={() => onNavigate('history')}
        />
        <BottomNavItem
          isCam
          icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>}
          onClick={() => { setShowSheet(false); onNavigate('camera'); }}
        />
        <BottomNavItem
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={activeNav === 'uv' ? '#2F6FEB' : '#9CA3AF'} strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/></svg>}
          label={t('navUVIndex')} active={activeNav === 'uv'} onClick={() => setActiveNav('uv')}
        />
        <BottomNavItem
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={activeNav === 'account' ? '#2F6FEB' : '#9CA3AF'} strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>}
          label={t('navAccount')} active={activeNav === 'account'} onClick={() => setActiveNav('account')}
        />
      </div>

      <ResultOverlay result={uploadResult} onClose={() => setUploadResult(null)} />
    </div>

  );
}
