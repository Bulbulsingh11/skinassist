import React from 'react';

export default function ResultOverlay({ result, onClose }) {
  if (!result) return null;

  const bgClasses = {
    LOW: 'bg-green-50 border-green-200 text-green-700 glow-low',
    MEDIUM: 'bg-amber-50 border-amber-200 text-amber-700 glow-medium',
    HIGH: 'bg-red-50 border-red-200 text-red-700 glow-high',
  };

  const ringClasses = {
    LOW: 'ring-green-400',
    MEDIUM: 'ring-amber-400',
    HIGH: 'ring-red-400',
  };

  const riskClass = bgClasses[result.risk_label] || 'bg-gray-50 border-gray-200 text-gray-700';
  const riskRing = ringClasses[result.risk_label] || 'ring-gray-400';

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-white overflow-y-auto w-full h-full animate-slideUp">
      <div className="sticky top-0 z-10 glass px-4 py-3 flex justify-between items-center border-b border-gray-100">
        <h2 className="font-heading font-bold text-navy text-xl">Analysis Result</h2>
        <button onClick={onClose} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>

      <div className="p-5 flex flex-col gap-6">
        {/* Main Result */}
        <div className="text-center animate-fadeIn" style={{ animationDelay: '0.1s', opacity: 0 }}>
          <h1 className="text-3xl font-heading font-black text-navy mb-2">{result.disease}</h1>
          <div className={`inline-flex items-center gap-2 px-5 py-2 rounded-full border mb-4 font-bold tracking-wider text-sm ${riskClass}`}>
            RISK: {result.risk_label}
          </div>
          
          <div className="w-full bg-gray-100 rounded-full h-3.5 mb-2 overflow-hidden shadow-inner">
            <div className={`h-full rounded-full animate-progressWidth ${result.risk_color === 'red' ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]' : result.risk_color === 'green' ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.8)]' : 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.8)]'}`} style={{ width: `${result.confidence}%` }}></div>
          </div>
          <p className="text-xs text-gray-500 font-bold text-right tracking-tight">{result.confidence.toFixed(1)}% Confidence</p>
        </div>

        {/* Advice */}
        <div className={`p-4 rounded-xl border animate-fadeIn ${riskClass}`} style={{ animationDelay: '0.2s', opacity: 0, boxShadow: 'none' }}>
          <p className="text-sm font-semibold italic text-center">"{result.advice}"</p>
        </div>

        {/* Images Side by Side */}
        <div className="flex gap-3 animate-fadeIn" style={{ animationDelay: '0.3s', opacity: 0 }}>
          <div className="flex-1">
            <p className="text-xs text-navy font-bold uppercase mb-2 text-center tracking-wider">Original</p>
            <img src={`data:image/jpeg;base64,${result.original_image}`} className="w-full h-40 rounded-xl object-cover border-2 border-white shadow-md" alt="Original" />
          </div>
          <div className="flex-1">
            <p className="text-xs text-navy font-bold uppercase mb-2 text-center tracking-wider">Heatmap</p>
            <img src={`data:image/jpeg;base64,${result.heatmap_overlay}`} className={`w-full h-40 rounded-xl object-cover border-2 shadow-glow ${riskRing}`} alt="Heatmap" />
          </div>
        </div>

        {/* Top Predictions */}
        {result.top3 && result.top3.length > 0 && (
          <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
            <h3 className="font-bold text-navy text-sm mb-3 uppercase tracking-wider">Top Predictions</h3>
            <div className="flex flex-col gap-2">
              {result.top3.map((pred, i) => (
                <div key={i} className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-gray-700">{pred.disease}</span>
                    <span className="text-gray-500">{pred.confidence.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div className="bg-electric h-1.5 rounded-full" style={{ width: `${pred.confidence}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Model Note Warning */}
        {result.model_note && (
          <div className="p-4 bg-navy text-white rounded-2xl flex gap-3 shadow-md animate-fadeIn" style={{ animationDelay: '0.4s', opacity: 0 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2" className="flex-shrink-0 mt-0.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <p className="text-xs font-medium text-white/90 leading-relaxed">{result.model_note}</p>
          </div>
        )}
        
        <div className="pt-2 animate-fadeIn" style={{ animationDelay: '0.5s', opacity: 0 }}>
          <button onClick={onClose} className="btn-primary py-4 text-base shadow-glow w-full mb-3">Scan Again</button>
          <div className="pb-10 pt-2 text-center text-xs text-gray-400 font-medium">
            This AI is for informational purposes and not a substitute for medical advice.
          </div>
        </div>
      </div>
    </div>
  );
}
