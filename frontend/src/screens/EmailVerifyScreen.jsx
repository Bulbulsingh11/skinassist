import React, { useState, useEffect } from 'react';
import { useLanguage } from '../LanguageContext';

const AnimatedEnvelope = () => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setOpen(o => !o), 2000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="w-28 h-28 relative flex items-center justify-center">
      {/* Envelope body */}
      <div className="w-24 h-16 bg-white rounded-xl border-2 border-electric shadow-glow relative overflow-visible">
        {/* Flap */}
        <div
          className="absolute -top-0.5 left-0 right-0 h-10 transition-all duration-700 ease-in-out origin-top"
          style={{
            background: open ? 'transparent' : '#2F6FEB',
            clipPath: 'polygon(0 0, 50% 70%, 100% 0)',
            transform: open ? 'perspective(200px) rotateX(-160deg)' : 'perspective(200px) rotateX(0deg)',
            transformOrigin: 'top',
            zIndex: open ? 1 : 10,
          }}
        />
        {/* Closed flap bottom */}
        <div
          className="absolute top-0 left-0 right-0 h-10"
          style={{
            background: '#1A2E5A',
            clipPath: 'polygon(0 0, 50% 70%, 100% 0)',
            zIndex: 0,
          }}
        />
        {/* Bottom fold */}
        <div
          className="absolute bottom-0 left-0 right-0 h-9 rounded-b-xl"
          style={{
            background: '#e8f0ff',
            clipPath: 'polygon(0 100%, 50% 30%, 100% 100%)',
          }}
        />
        {/* Letter peeking out */}
        <div
          className="absolute left-3 right-3 bg-white border border-electric/30 rounded-md transition-all duration-700"
          style={{
            bottom: open ? '2.5rem' : '0.75rem',
            top: open ? '-1.5rem' : '0.75rem',
            zIndex: 5,
          }}
        >
          <div className="p-1.5 flex flex-col gap-1">
            <div className="h-1 bg-electric/30 rounded-full w-3/4" />
            <div className="h-1 bg-electric/20 rounded-full w-1/2" />
            <div className="h-1 bg-electric/20 rounded-full w-2/3" />
          </div>
        </div>
        {/* Left/right side folds */}
        <div className="absolute top-0 bottom-0 left-0 w-10 bg-blue-50 border-r border-blue-100"
          style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }} />
        <div className="absolute top-0 bottom-0 right-0 w-10 bg-blue-50 border-l border-blue-100"
          style={{ clipPath: 'polygon(0 50%, 100% 0, 100% 100%)' }} />
      </div>
    </div>
  );
};

export default function EmailVerifyScreen({ onNavigate, email = 'deepika@email.com' }) {
  const { t } = useLanguage();
  const [resent, setResent] = useState(false);

  const handleResend = () => {
    setResent(true);
    setTimeout(() => setResent(false), 3000);
  };

  return (
    <div className="screen-enter flex flex-col min-h-screen bg-cream px-6 pt-16 pb-8">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full opacity-5 bg-electric" style={{ filter: 'blur(70px)' }} />

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Animated envelope */}
        <div className="mb-6">
          <AnimatedEnvelope />
        </div>

        {/* Blue ring decoration */}
        <div className="w-36 h-36 rounded-full border-2 border-electric/20 absolute top-8 animate-pulse2" />

        <div className="mb-8">
          <h1 className="font-heading text-2xl font-bold text-navy mb-3">{t('verifyTitle')}</h1>
          <p className="text-sm text-gray-500 leading-relaxed mb-2">
            {t('verifyBody')}
          </p>
          <div className="inline-flex items-center gap-2 bg-electric/10 px-4 py-2 rounded-full">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2F6FEB" strokeWidth="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <polyline points="22,6 12,13 2,6" />
            </svg>
            <span className="text-sm font-semibold text-electric">{email}</span>
          </div>
        </div>

        {/* Info card */}
        <div className="med-card w-full mb-8 text-left bg-blue-50 border border-blue-100">
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-electric/15 flex items-center justify-center flex-shrink-0 mt-0.5">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2F6FEB" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold text-navy mb-0.5">{t('faqText')}</p>
            </div>
          </div>
        </div>

        <div className="w-full flex flex-col gap-3">
          <button onClick={() => onNavigate('signup')} className="btn-outline">
            {t('editEmail')}
          </button>
          <button
            onClick={handleResend}
            className="btn-primary"
            style={{ background: resent ? '#22C55E' : undefined }}
          >
            {resent ? '✓' : t('resendMail')}
          </button>
        </div>

        <button
          onClick={() => onNavigate('signup')}
          className="mt-6 text-sm text-gray-400 hover:text-navy transition-colors font-medium"
        >
          {t('signOut')}
        </button>

        <button
          onClick={() => onNavigate('scan')}
          className="mt-4 text-sm font-semibold text-electric hover:text-navy transition-colors underline decoration-electric/30 underline-offset-4"
        >
          Skip for now
        </button>
      </div>
    </div>
  );
}
