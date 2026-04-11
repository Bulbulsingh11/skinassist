export function saveResultToHistory(result) {
  if (!result || !result.disease) return;
  const history = JSON.parse(localStorage.getItem('skinassist_history') || '[]');
  const now = new Date();
  
  // Create history entry
  const entry = {
    id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2),
    date: now.toISOString().split('T')[0],
    timestamp: now.getTime(),
    disease: result.disease,
    confidence: result.confidence,
    risk_label: result.risk_label,
    risk_color: result.risk_color,
    advice: result.advice,
    top3: result.top3 || [],
    heatmap_overlay: result.heatmap_overlay,
    original_image: result.original_image
  };
  
  // Prevent duplicate
  const isDuplicate = history.some(h => 
    h.disease === entry.disease && 
    (now.getTime() - h.timestamp < 10000)
  );
  
  if (!isDuplicate) {
    history.push(entry);
    localStorage.setItem('skinassist_history', JSON.stringify(history));
  }
}

export function getHistory() {
  return JSON.parse(localStorage.getItem('skinassist_history') || '[]');
}

export function clearHistory() {
  localStorage.removeItem('skinassist_history');
}

export function getScanStreak() {
  const history = getHistory();
  if (history.length === 0) return 0;
  
  const dates = [...new Set(history.map(h => h.date))].sort((a, b) => new Date(b) - new Date(a));
  
  let streak = 0;
  let currentDate = new Date();
  currentDate.setHours(0,0,0,0);
  
  // Check if there is a scan today or yesterday to start the streak count
  let d0 = new Date(dates[0]);
  d0.setHours(0,0,0,0);
  const diffTime = Math.abs(currentDate - d0);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
  
  if (diffDays > 1) {
    return 0; // Streak broken
  }
  
  streak = 1;
  for (let i = 1; i < dates.length; i++) {
    const prevDate = new Date(dates[i-1]);
    prevDate.setHours(0,0,0,0);
    const currDate = new Date(dates[i]);
    currDate.setHours(0,0,0,0);
    
    const diff = Math.abs(prevDate - currDate);
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    
    if (days === 1) {
      streak++;
    } else {
      break;
    }
  }
  
  return streak;
}
