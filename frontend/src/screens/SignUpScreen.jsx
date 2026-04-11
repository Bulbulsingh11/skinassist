import React, { useState } from 'react';
import { useLanguage } from '../LanguageContext';

const EyeIcon = ({ show }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {show ? (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ) : (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </>
    )}
  </svg>
);

const MediScanLogo = () => (
  <div className="flex flex-col items-center gap-2">
    <div className="w-16 h-16 rounded-2xl bg-navy flex items-center justify-center shadow-glow">
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
        <circle cx="18" cy="14" r="7" stroke="#2F6FEB" strokeWidth="2.5" />
        <path d="M10 14 Q10 8 18 8 Q26 8 26 14" stroke="#F8FAFF" strokeWidth="1.5" fill="none" />
        <circle cx="18" cy="14" r="2.5" fill="#2F6FEB" />
        <path d="M6 28 Q6 22 18 22 Q30 22 30 28" stroke="#2F6FEB" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <circle cx="28" cy="10" r="4" fill="#2F6FEB" />
        <path d="M26 10 h4 M28 8 v4" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </div>
    <div className="text-center">
      <p className="font-heading text-2xl font-bold text-navy tracking-tight">MediScan</p>
      <p className="text-xs font-sans font-medium text-electric tracking-widest uppercase">Assist</p>
    </div>
  </div>
);

export default function SignUpScreen({ onNavigate }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({ name: '', email: '', dob: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });
  const isValid = form.name && form.email && form.dob && form.password && agreed;

  return (
    <div className="screen-enter flex flex-col min-h-screen bg-cream px-6 pt-12 pb-8 overflow-y-auto">
      {/* Decorative background blobs */}
      <div className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-5 bg-electric" style={{ filter: 'blur(60px)', transform: 'translate(30%, -30%)' }} />
      <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full opacity-5 bg-navy" style={{ filter: 'blur(50px)', transform: 'translate(-30%, 30%)' }} />

      <div className="relative z-10">
        <div className="flex justify-center mb-8">
          <MediScanLogo />
        </div>

        <div className="mb-6 text-center">
          <h1 className="font-heading text-2xl font-bold text-navy mb-1">{t('signUpTitle')}</h1>
          <p className="text-sm text-gray-500 font-sans">{t('welcomeBody')}</p>
        </div>

        <div className="flex flex-col gap-4">
          {/* Full Name */}
          <div>
            <label className="block text-xs font-semibold text-navy/70 mb-1.5 ml-1">{t('fullName')}</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder={t('fullName')}
              className="med-input"
            />
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-semibold text-navy/70 mb-1.5 ml-1">{t('email')}</label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              className="med-input"
            />
          </div>

          {/* Date of Birth */}
          <div>
            <label className="block text-xs font-semibold text-navy/70 mb-1.5 ml-1">{t('dob')}</label>
            <input
              name="dob"
              type="date"
              value={form.dob}
              onChange={handleChange}
              className="med-input"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-semibold text-navy/70 mb-1.5 ml-1">{t('password')}</label>
            <div className="relative">
              <input
                name="password"
                type={showPass ? 'text' : 'password'}
                value={form.password}
                onChange={handleChange}
                placeholder={t('passwordHint')}
                className="med-input pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-electric transition-colors"
              >
                <EyeIcon show={showPass} />
              </button>
            </div>
          </div>

          {/* Terms Checkbox */}
          <div className="flex flex-col gap-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <div
                onClick={() => setAgreed(!agreed)}
                className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
                  agreed ? 'bg-electric border-electric' : 'border-gray-300 bg-white'
                }`}
              >
                {agreed && (
                  <svg width="12" height="10" viewBox="0 0 12 10" fill="none">
                    <path d="M1 5L4.5 8.5L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              <span className="text-sm text-gray-500 leading-relaxed">
                {t('termsText')}
              </span>
            </label>
            <p className="text-[11px] text-gray-400 leading-tight">
              {t('newsletterText')}
            </p>
          </div>

          {/* CTA */}
          <button
            onClick={() => isValid && onNavigate('verify', form)}
            disabled={!isValid}
            className="btn-primary mt-2"
          >
            {t('getStarted')}
          </button>

          <p className="text-center text-sm text-gray-500 mt-1">
            <button onClick={() => onNavigate('verify', form)} className="text-electric font-semibold">
              {t('signInExisting')}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
