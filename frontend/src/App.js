import React, { useState } from 'react';
import './index.css';
import { LanguageProvider } from './LanguageContext';
import LanguageToggle from './components/LanguageToggle';
import SignUpScreen from './screens/SignUpScreen';
import EmailVerifyScreen from './screens/EmailVerifyScreen';
import ProfileSetupScreen from './screens/ProfileSetupScreen';
import MainScanScreen from './screens/MainScanScreen';
import CameraScreen from './screens/CameraScreen';
import HistoryScreen from './screens/HistoryScreen';

export default function App() {
  const [screen, setScreen] = useState('signup');
  const [userData, setUserData] = useState({});
  const [key, setKey] = useState(0); // force re-mount for animation

  const navigate = (to, data = {}) => {
    setUserData(prev => ({ ...prev, ...data }));
    setScreen(to);
    setKey(k => k + 1);
  };

  return (
    <LanguageProvider>
      <div key={key} className="relative w-full min-h-screen">
        <LanguageToggle />
        
        {screen === 'signup'   && <SignUpScreen      onNavigate={navigate} />}
        {screen === 'verify'   && <EmailVerifyScreen onNavigate={navigate} email={userData.email} />}
        {screen === 'profile'  && <ProfileSetupScreen onNavigate={navigate} />}
        {screen === 'scan'     && <MainScanScreen    onNavigate={navigate} />}
        {screen === 'camera'   && <CameraScreen      onNavigate={navigate} />}
        {screen === 'history'  && <HistoryScreen     onNavigate={navigate} />}

        {/* Dev nav strip — remove in production */}
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 z-50 flex gap-1 pb-1" style={{ width: 390 }}>
          {['signup','verify','profile','scan','camera','history'].map(s => (
            <button
              key={s}
              onClick={() => navigate(s)}
              className={`flex-1 text-[9px] py-1 font-bold uppercase tracking-tight rounded-t-md transition-colors ${
                screen === s ? 'bg-electric text-white' : 'bg-navy/70 text-white/60 hover:bg-navy'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </LanguageProvider>
  );
}
