import React, { useState, useMemo } from 'react';
import { getHistory, clearHistory, getScanStreak } from '../historyManager';
import { useLanguage } from '../LanguageContext';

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

export default function HistoryScreen({ onNavigate }) {
  const { t } = useLanguage();
  const [history, setHistory] = useState(getHistory());
  const [expandedId, setExpandedId] = useState(null);
  const [comparingUrlId, setComparingUrlId] = useState(null);
  const [showMasterCompare, setShowMasterCompare] = useState(false);
  const [activeNav, setActiveNav] = useState('inbox');

  const streak = getScanStreak();
  const sortedHistory = [...history].sort((a, b) => b.timestamp - a.timestamp);
  const canCompareMaster = sortedHistory.length >= 2;

  const handleClear = () => {
    if (window.confirm("Are you sure you want to clear your scan history?")) {
      clearHistory();
      setHistory([]);
    }
  };

  const toggleExpand = (id) => {
    setExpandedId(prev => prev === id ? null : id);
    setComparingUrlId(null);
  };

  const groupedByDate = useMemo(() => {
    const groups = {};
    history.forEach(item => {
      if (!groups[item.date]) groups[item.date] = [];
      groups[item.date].push(item);
    });
    return groups;
  }, [history]);

  // Comparison utility
  const getComparison = (currentScan) => {
    const sameDiseaseScans = history
      .filter(h => h.disease === currentScan.disease && h.timestamp < currentScan.timestamp)
      .sort((a, b) => b.timestamp - a.timestamp);
      
    if (sameDiseaseScans.length === 0) return null;
    
    const prevScan = sameDiseaseScans[0];
    
    // Calculate changes
    const confDiff = currentScan.confidence - prevScan.confidence;
    
    const riskOrder = { 'LOW': 1, 'MEDIUM': 2, 'HIGH': 3 };
    const currRiskVal = riskOrder[currentScan.risk_label] || 0;
    const prevRiskVal = riskOrder[prevScan.risk_label] || 0;
    const riskDiff = currRiskVal - prevRiskVal;

    let trend = 'STABLE';
    if (riskDiff < 0 || (riskDiff === 0 && confDiff < -5)) trend = 'IMPROVING';
    if (riskDiff > 0 || (riskDiff === 0 && confDiff > 5)) trend = 'WORSENING';

    let summaryText = "";
    if (trend === 'IMPROVING') {
      summaryText = `Your skin condition appears to be improving. The risk level has ${riskDiff < 0 ? 'dropped from ' + prevScan.risk_label + ' to ' + currentScan.risk_label : 'remained stable with lower confidence'} since your last scan. Continue monitoring.`;
    } else if (trend === 'WORSENING') {
      summaryText = `Risk has increased. We recommend consulting a dermatologist soon.`;
    } else {
      summaryText = `No significant change detected since your last scan.`;
    }

    return { prevScan, confDiff, riskDiff, trend, summaryText };
  };

  const renderMasterCompare = () => {
    if (!canCompareMaster || !showMasterCompare) return null;
    const latest = sortedHistory[0];
    const prev = sortedHistory[1];
    
    const riskOrder = { 'LOW': 1, 'MEDIUM': 2, 'HIGH': 3 };
    const rL = riskOrder[latest.risk_label] || 0;
    const rP = riskOrder[prev.risk_label] || 0;
    const riskDiff = rL - rP;
    const confDiff = latest.confidence - prev.confidence;
    
    const dL = new Date(latest.timestamp); dL.setHours(0,0,0,0);
    const dP = new Date(prev.timestamp); dP.setHours(0,0,0,0);
    const diffDays = Math.max(0, Math.round((dL - dP) / (1000 * 60 * 60 * 24)));
    
    let trend = 'STABLE';
    let trendIcon = '→';
    let trendColor = 'text-yellow-500';
    let aiSummary = '';
    
    if (riskDiff < 0) {
      trend = 'IMPROVING'; trendIcon = '↓'; trendColor = 'text-green-500';
      aiSummary = `Your condition appears to be improving. Risk dropped from ${prev.risk_label} to ${latest.risk_label} over ${diffDays} days. Keep monitoring.`;
    } else if (riskDiff > 0) {
      trend = 'WORSENING'; trendIcon = '↑'; trendColor = 'text-red-500';
      aiSummary = `Risk has increased from ${prev.risk_label} to ${latest.risk_label}. We recommend consulting a dermatologist.`;
    } else {
      if (Math.abs(confDiff) > 10) {
         aiSummary = `Condition is stable but confidence has shifted. Continue monitoring.`;
         trendIcon = '→'; trendColor = 'text-yellow-500';
      } else {
         aiSummary = `No significant change since your last scan ${diffDays} days ago.`;
         trendIcon = '→'; trendColor = 'text-yellow-500';
      }
    }
    
    const bgClasses = { LOW: 'bg-green-50 text-green-700', MEDIUM: 'bg-amber-50 text-amber-700', HIGH: 'bg-red-50 text-red-700' };
    
    return (
      <div className="mb-6 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 relative animate-slideUp">
        <button onClick={() => setShowMasterCompare(false)} className="absolute top-2 right-2 p-1.5 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
        <h3 className="font-heading font-black text-navy text-sm mb-4 text-center uppercase tracking-wider">Comparing Last 2 Scans</h3>
        
        <div className="flex gap-2 mb-4">
          <div className="flex-1 text-center">
             <span className="text-[9px] font-bold uppercase text-gray-500 block mb-1">Previous ({new Date(prev.timestamp).toLocaleDateString()})</span>
             <img src={`data:image/jpeg;base64,${prev.heatmap_overlay}`} className="w-full h-24 object-cover rounded-xl border border-gray-200" alt="Prev Heatmap" />
          </div>
          <div className="flex-[0.2] flex items-center justify-center">
            <span className="text-gray-300 font-bold text-xl">VS</span>
          </div>
          <div className="flex-1 text-center">
             <span className="text-[9px] font-bold uppercase text-electric block mb-1">Latest ({new Date(latest.timestamp).toLocaleDateString()})</span>
             <img src={`data:image/jpeg;base64,${latest.heatmap_overlay}`} className="w-full h-24 object-cover rounded-xl border-2 border-electric shadow-glow" alt="Latest Heatmap" />
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-2 mb-4">
           <div className="bg-gray-50 p-2 rounded-xl text-center">
              <span className="text-[9px] uppercase text-gray-500 font-bold">Risk Level</span>
              <div className="text-xs font-bold text-navy mt-1 flex items-center justify-center gap-1">
                 <span className={`${bgClasses[prev.risk_label]} px-1 py-0.5 rounded text-[10px]`}>{prev.risk_label}</span> 
                 <span className={`text-sm ${trendColor}`}>{trendIcon}</span> 
                 <span className={`${bgClasses[latest.risk_label]} px-1 py-0.5 rounded text-[10px]`}>{latest.risk_label}</span>
              </div>
           </div>
           <div className="bg-gray-50 p-2 rounded-xl text-center">
              <span className="text-[9px] uppercase text-gray-500 font-bold">Confidence</span>
              <div className="text-sm font-bold text-navy mt-1 flex items-center justify-center gap-1">
                 {prev.confidence.toFixed(0)}% <span className={`text-base text-gray-400`}>→</span> {latest.confidence.toFixed(0)}%
              </div>
           </div>
        </div>
        
        <div className={`p-3 rounded-xl border flex items-start gap-2 ${riskDiff > 0 ? 'bg-red-50 border-red-100' : riskDiff < 0 ? 'bg-green-50 border-green-100' : 'bg-blue-50 border-blue-100'}`}>
           <div className="mt-0.5 opacity-80">
             {riskDiff > 0 ? '⚠️' : riskDiff < 0 ? '✅' : 'ℹ️'}
           </div>
           <p className="text-xs text-navy font-semibold text-left leading-relaxed">{aiSummary}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-screen bg-cream overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-12 pb-4 bg-white/60 backdrop-blur-md shadow-sm z-20">
        <button onClick={() => onNavigate('scan')} className="w-10 h-10 flex items-center justify-center rounded-full bg-white shadow-sm border border-gray-100">
           <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <h1 className="text-xl font-heading font-black text-navy">Timeline & History</h1>
        <button onClick={handleClear} className="text-[10px] font-bold text-red-500 uppercase tracking-wider px-3 py-1.5 rounded-full bg-red-50 border border-red-100">
          Clear
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-24 pt-4 relative">
        <div className="mb-6 flex items-center justify-between bg-gradient-to-r from-electric to-blue-500 p-4 rounded-2xl text-white shadow-md">
          <div className="flex flex-col">
            <span className="text-sm font-semibold opacity-90">Current Streak</span>
            <span className="text-3xl font-black">{streak} {streak === 1 ? 'Day' : 'Days'}</span>
          </div>
          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm">
            🔥
          </div>
        </div>

        {canCompareMaster && !showMasterCompare && (
          <button onClick={() => setShowMasterCompare(true)} className="w-full py-4 mb-6 bg-navy text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
             Compare Last 2 Scans
          </button>
        )}
        
        {renderMasterCompare()}

        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center mt-20 opacity-80 animate-fadeIn">
            <div className="w-32 h-32 rounded-full bg-electric/10 flex items-center justify-center mb-6 shadow-glow">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#2F6FEB" strokeWidth="1.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
            </div>
            <p className="mt-2 text-lg font-bold text-navy font-heading">No scans found</p>
            <p className="text-sm font-medium text-gray-500 mb-6">Upload an image to start tracking your skin health</p>
            <button onClick={() => onNavigate('scan')} className="btn-primary w-2/3 shadow-glow">Start First Scan</button>
          </div>
        ) : (
          Object.keys(groupedByDate).sort((a,b) => new Date(b) - new Date(a)).map(date => (
            <div key={date} className="mb-8">
              <div className="sticky top-0 z-30 flex items-center gap-3 mb-6 pt-2 pb-2 bg-cream/90 backdrop-blur-sm -mx-5 px-5">
                <span className="text-xs font-black text-white bg-navy px-4 py-1.5 rounded-full shadow-md tracking-wider uppercase">{new Date(date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric'})}</span>
                <div className="h-px bg-gray-300 flex-1"></div>
              </div>

              <div className="border-l-2 border-electric ml-3 pl-4 flex flex-col gap-6">
                {groupedByDate[date].sort((a,b) => b.timestamp - a.timestamp).map(item => {
                  const isExpanded = expandedId === item.id;
                  const comparison = getComparison(item);
                  const isComparing = comparingUrlId === item.id;

                  const bgClasses = { LOW: 'bg-green-50 text-green-700 border-green-200', MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200', HIGH: 'bg-red-50 text-red-700 border-red-200' };

                  const borderRiskColor = item.risk_color === 'red' ? 'border-l-red-500' : item.risk_color === 'green' ? 'border-l-green-500' : 'border-l-amber-500';

                  return (
                    <div key={item.id} className="relative z-10 animate-fadeIn" style={{ animationDuration: '0.6s' }}>
                      {/* Timeline dot */}
                      <div className={`absolute -left-[21px] top-5 w-4 h-4 rounded-full border-[3px] border-cream shadow-sm ${item.risk_color === 'red' ? 'bg-red-500' : item.risk_color === 'green' ? 'bg-green-500' : 'bg-amber-500'}`} />
                      
                      <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 p-4 transition-all hover:shadow-md border-l-[6px] ${borderRiskColor} ${isExpanded ? 'shadow-md border-r-electric border-t-electric border-b-electric' : ''}`}>
                        {/* Summary Bar */}
                        <div className="flex justify-between items-start cursor-pointer" onClick={() => toggleExpand(item.id)}>
                          <div>
                            <h3 className="font-heading font-black text-navy text-lg">{item.disease}</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border ${bgClasses[item.risk_label] || bgClasses.LOW}`}>{item.risk_label} RISK</span>
                              <span className="text-xs text-gray-500 font-semibold">{item.confidence.toFixed(1)}% Conf</span>
                            </div>
                          </div>
                          <div className="text-xs text-gray-400 font-semibold pt-1">
                            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>

                        {/* Expanded Content */}
                        {isExpanded && (
                          <div className="mt-4 pt-4 border-t border-gray-100 animate-slideUp">
                            <div className="flex gap-2">
                              {/* Original */}
                              <div className="flex-1">
                                <img src={`data:image/jpeg;base64,${item.original_image}`} alt="Scan" className="w-full h-24 object-cover rounded-xl" />
                              </div>
                              {/* Heatmap */}
                              <div className="flex-[0.5]">
                                <img src={`data:image/jpeg;base64,${item.heatmap_overlay}`} alt="Heatmap" className="w-full h-24 object-cover rounded-xl border border-gray-200" />
                              </div>
                            </div>
                            
                            {comparison && !isComparing && (
                              <button onClick={(e) => { e.stopPropagation(); setComparingUrlId(item.id); }} className="mt-3 w-full py-2 bg-navy/5 text-navy border border-navy/10 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                                Compare with previous scan
                              </button>
                            )}

                            {isComparing && comparison && (
                              <div className="mt-4 bg-gray-50 p-3 rounded-xl border border-gray-200 relative overflow-hidden">
                                <button onClick={() => setComparingUrlId(null)} className="absolute top-2 right-2 p-1 bg-gray-200 rounded-full text-gray-600"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
                                <h4 className="text-xs font-bold text-navy uppercase tracking-wider mb-3">AI Comparison</h4>
                                
                                <div className="flex gap-2 mb-3">
                                  <div className="flex-1 text-center">
                                    <span className="text-[9px] text-gray-500 font-bold uppercase block mb-1">Previous</span>
                                    <img src={`data:image/jpeg;base64,${comparison.prevScan.original_image}`} className="w-full h-16 object-cover rounded-lg grayscale opacity-70" alt="Prev" />
                                    <span className={`text-[10px] font-bold block mt-1 ${bgClasses[comparison.prevScan.risk_label] || ''} rounded p-0.5`}>{comparison.prevScan.risk_label}</span>
                                  </div>
                                  <div className="flex-1 flex flex-col items-center justify-center">
                                    <div className="bg-white p-1.5 rounded-full shadow-sm mb-1">
                                      {comparison.trend === 'IMPROVING' && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2.5"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>}
                                      {comparison.trend === 'WORSENING' && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2.5"><path d="M12 19V5M5 12l7-7 7 7"/></svg>}
                                      {comparison.trend === 'STABLE' && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2.5"><path d="M5 12h14"/></svg>}
                                    </div>
                                    <span className="text-[10px] font-bold text-navy">{comparison.trend}</span>
                                  </div>
                                  <div className="flex-1 text-center">
                                    <span className="text-[9px] text-electric font-bold uppercase block mb-1">Latest</span>
                                    <img src={`data:image/jpeg;base64,${item.original_image}`} className="w-full h-16 object-cover rounded-lg border-2 border-electric" alt="Latest" />
                                    <span className={`text-[10px] font-bold block mt-1 ${bgClasses[item.risk_label] || ''} rounded p-0.5`}>{item.risk_label}</span>
                                  </div>
                                </div>
                                
                                <p className="text-xs text-navy font-medium italic mt-2 border-t border-gray-200 pt-2 text-center bg-white rounded p-2">
                                  {comparison.summaryText}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Bottom Nav */}
      <div className="h-20 glass border-t border-white/60 flex items-center justify-around px-4 z-20">
        <BottomNavItem
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={activeNav === 'body' ? '#2F6FEB' : '#9CA3AF'} strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>}
          label={t('navMyBody')} active={activeNav === 'body'} onClick={() => onNavigate('scan')}
        />
        <BottomNavItem
          icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={activeNav === 'inbox' ? '#2F6FEB' : '#9CA3AF'} strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>}
          label="History" active={activeNav === 'inbox'} onClick={() => {}} 
        />
        <BottomNavItem
          isCam
          icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>}
          onClick={() => { onNavigate('camera'); }}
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
    </div>
  );
}
