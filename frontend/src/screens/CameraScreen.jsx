import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../LanguageContext';
import ResultOverlay from './ResultOverlay';
import { saveResultToHistory } from '../historyManager';

const ScanningDots = () => (
  <div className="flex gap-2 justify-center items-center">
    {[0, 1, 2].map(i => (
      <div key={i} className="w-2 h-2 rounded-full bg-electric animate-dotWave" style={{ animationDelay: `${i * 0.16}s` }} />
    ))}
  </div>
);

export default function CameraScreen({ onNavigate }) {
  const { t } = useLanguage();
  const [phase, setPhase] = useState('scanning');
  const [hasCamera, setHasCamera] = useState(false);
  const [wsResult, setWsResult] = useState(null);
  const [wsError, setWsError] = useState(null);
  
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const wsRef = useRef(null);
  const canvasRef = useRef(document.createElement('canvas'));

  // Camera handling
  useEffect(() => {
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          streamRef.current = stream;
          setHasCamera(true);
        }
      } catch (err) {
        console.error("Camera access error:", err);
        setHasCamera(false);
      }
    }

    startCamera();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // WebSocket Connection
  useEffect(() => {
    let ws = new WebSocket('ws://localhost:8000/ws');
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data && data.disease) {
          saveResultToHistory(data);
          setWsResult(data);
          setPhase('result');
        }
      } catch (err) {
        console.error('WS parse error', err);
      }
    };

    ws.onerror = () => {
      setWsError('Lost connection to live scan server. Please check your network.');
    };

    return () => {
      ws.close();
    };
  }, []);

  // Frame Capture Loop
  useEffect(() => {
    if (!hasCamera || phase === 'result') return;

    const interval = setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ws = wsRef.current;
      
      if (!video || !ws || ws.readyState !== WebSocket.OPEN) return;
      
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob((blob) => {
          if (blob && ws.readyState === WebSocket.OPEN) {
            ws.send(blob);
          }
        }, 'image/jpeg', 0.8);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [hasCamera, phase]);

  const handleRescan = () => {
    setWsResult(null);
    setPhase('scanning');
  };


  return (
    <div className="flex flex-col h-screen bg-black relative overflow-hidden">
      {/* Real-time Video Feed */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${hasCamera ? 'opacity-100' : 'opacity-0'}`}
        style={{ transform: 'scaleX(-1)' }} // Mirror effect
      />
      
      {!hasCamera && (
        <div className="absolute inset-0 bg-[#0a0f1c] flex items-center justify-center">
          <p className="text-white/40 text-xs italic tracking-wide">Camera access required</p>
        </div>
      )}

      {/* Dim overlay outside the oval */}
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'rgba(0,0,0,0.3)' }} />

      {/* Back button */}
      <button 
        onClick={() => { 
          window.speechSynthesis.cancel(); 
          if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
          onNavigate('scan'); 
        }} 
        className="absolute top-14 left-5 z-40 w-10 h-10 rounded-full bg-white/10 backdrop-blur flex items-center justify-center border border-white/20 transition-all hover:bg-white/20"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M19 12H5M12 5l-7 7 7 7" /></svg>
      </button>

      <div className="flex-1 flex flex-col items-center justify-center relative z-10">
        {/* Error Message */}
        {wsError && (
          <div className="absolute top-4 w-full px-6 z-50">
            <div className="bg-red-500 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-lg border border-red-600 text-center">
              {wsError}
            </div>
          </div>
        )}

        {/* Face oval guide */}
        <div className="relative flex items-center justify-center rounded-[40px] overflow-hidden" style={{ width: 240, height: 320 }}>
          {/* Scanning Line overlay */}
          {phase === 'scanning' && (
            <div className="absolute left-0 right-0 h-1 bg-electric shadow-[0_0_15px_rgba(47,111,235,0.8)] z-40 animate-scanLine" />
          )}

          {/* Pulsing frame border */}
          <div 
            className="absolute inset-0 rounded-[40px] border-4 border-electric/80 animate-pulseBorder z-30" 
            style={{ boxShadow: '0 0 0 100vh rgba(15, 24, 41, 0.6)' }} 
          />
          
          {/* Corner brackets */}
          {[0, 90, 180, 270].map(deg => (
            <div key={deg} className="absolute w-10 h-10 border-t-4 border-l-4 border-electric rounded-tl-2xl z-30 shadow-[0_0_10px_rgba(47,111,235,0.5)]" style={{ transform: `rotate(${deg}deg)`, top: deg === 0 || deg === 90 ? -2 : 'auto', bottom: deg === 180 || deg === 270 ? -2 : 'auto', left: deg === 0 || deg === 270 ? -2 : 'auto', right: deg === 90 || deg === 180 ? -2 : 'auto' }} />
          ))}

          {/* Reference face outline (very faint) */}
          <svg width="180" height="240" viewBox="0 0 160 220" style={{ opacity: 0.15 }} className="z-10">
            <ellipse cx="80" cy="110" rx="60" ry="80" fill="none" stroke="white" strokeWidth="2" strokeDasharray="5,5" />
          </svg>
        </div>

        {/* Instructions / Status */}
        <div className="mt-12 text-center px-6 z-40 relative animate-slideUp">
          <div className="glass px-6 py-4 rounded-3xl shadow-2xl border border-electric/30">
            {phase === 'scanning' ? (
              <>
                <p className="text-white text-base font-bold mb-3 font-heading">{t('cameraInstruction', 'Position your face in the frame')}</p>
                <div className="bg-navy/50 py-2 px-4 rounded-full inline-flex items-center gap-3">
                  <ScanningDots />
                  <p className="text-electric text-[11px] uppercase font-black tracking-widest animate-pulse">{t('analyzing', 'Analyzing...')}</p>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center">
                <p className="text-electric text-[10px] font-bold uppercase tracking-widest mb-2">Scan Complete</p>
                <button 
                  onClick={handleRescan} 
                  className="bg-electric/20 text-electric text-[11px] font-bold px-5 py-2 rounded-full border border-electric/40 active:scale-95 transition-all"
                >
                  NEXT DEMO SCAN
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Real Result Display */}
      {wsResult && (
        <ResultOverlay result={wsResult} onClose={handleRescan} />
      )}

      <style>{`

        .shadow-card-up {
          box-shadow: 0 -10px 40px rgba(0,0,0,0.15);
        }
      `}</style>
    </div>
  );
}
