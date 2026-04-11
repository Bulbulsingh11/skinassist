import React, { useState } from 'react';
import { useLanguage } from '../LanguageContext';

const skinTones = [
  { labelIdx: 'en_Ivory',        hex: '#FDEBD0', textHex: '#8B4513' },
  { labelIdx: 'en_Fair',         hex: '#F5CBA7', textHex: '#8B4513' },
  { labelIdx: 'en_Light',        hex: '#E8A87C', textHex: '#7B3F00' },
  { labelIdx: 'en_Light Beige',  hex: '#D4845A', textHex: '#5C2700' },
  { labelIdx: 'en_Medium Beige', hex: '#C26A3A', textHex: '#3E1800' },
  { labelIdx: 'en_Medium',       hex: '#A0522D', textHex: '#F5CBA7' },
  { labelIdx: 'en_Tan',          hex: '#7B3F00', textHex: '#FDEBD0' },
  { labelIdx: 'en_Deep Tan',     hex: '#5C2700', textHex: '#F5CBA7' },
  { labelIdx: 'en_Deep',         hex: '#3E1800', textHex: '#F5CBA7' },
  { labelIdx: 'en_Rich Deep',    hex: '#1C0900', textHex: '#E8A87C' },
];

const ProgressDots = ({ current, total }) => (
  <div className="flex gap-2 justify-center">
    {Array.from({ length: total }).map((_, i) => (
      <div
        key={i}
        className={`rounded-full transition-all duration-300 ${
          i === current
            ? 'w-6 h-2.5 bg-electric'
            : i < current
            ? 'w-2.5 h-2.5 bg-electric/40'
            : 'w-2.5 h-2.5 bg-gray-200'
        }`}
      />
    ))}
  </div>
);

/* ─── Step 1: Skin Tone ─── */
function SkinToneStep({ onNext }) {
  const { t } = useLanguage();
  const [idx, setIdx] = useState(4);
  const tone = skinTones[idx];

  return (
    <div className="screen-enter flex flex-col min-h-screen bg-cream px-6 pt-10 pb-8">
      <div className="mb-6"><ProgressDots current={0} total={3} /></div>

      <div className="flex-1">
        <p className="text-xs font-semibold text-electric uppercase tracking-widest mb-2">1 / 3</p>
        <h1 className="font-heading text-2xl font-bold text-navy mb-1 leading-snug">
          {t('skinToneTitle')}
        </h1>
        <p className="text-sm text-gray-400 mb-8">{t('skinToneSub')}</p>

        {/* Big preview square */}
        <div className="flex justify-center mb-6">
          <div
            className="w-36 h-36 rounded-3xl shadow-card transition-all duration-300"
            style={{ background: tone.hex }}
          >
            <div className="w-full h-full rounded-3xl flex items-end justify-center pb-3">
              <span
                className="text-xs font-semibold px-3 py-1 rounded-full"
                style={{ background: 'rgba(0,0,0,0.18)', color: tone.textHex }}
              >
                {tone.labelIdx.replace('en_', '')}
              </span>
            </div>
          </div>
        </div>

        {/* Swatch strip */}
        <div className="flex gap-1.5 justify-center mb-4">
          {skinTones.map((t, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              className={`rounded-full transition-all duration-200 ${
                i === idx ? 'ring-2 ring-electric ring-offset-2 scale-110' : ''
              }`}
              style={{
                width: i === idx ? 28 : 24,
                height: i === idx ? 28 : 24,
                background: t.hex,
                border: '2px solid rgba(255,255,255,0.7)',
                boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              }}
            />
          ))}
        </div>

        {/* Slider */}
        <div className="mb-8 px-1">
          <input
            type="range"
            min="0"
            max={skinTones.length - 1}
            value={idx}
            onChange={e => setIdx(Number(e.target.value))}
            className="w-full h-3 rounded-full appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, #FDEBD0, #C26A3A, #1C0900)`,
              outline: 'none',
            }}
          />
          <p className="text-[11px] text-gray-400 mt-3 text-center italic">
            {t('skinToneInstruction')}
          </p>
        </div>
      </div>

      <button onClick={() => onNext({ skinTone: tone })} className="btn-primary">
        {t('confirmSkinTone')}
      </button>
    </div>
  );
}

/* ─── Step 2: Eye Color ─── */
function EyeColorStep({ onNext, onBack }) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState(null);

  const eyeOptions = [
    { label: t('eyeOption1'), val: 'light' },
    { label: t('eyeOption2'), val: 'medium' },
    { label: t('eyeOption3'), val: 'hazel' },
    { label: t('eyeOption4'), val: 'dark' },
  ];

  return (
    <div className="screen-enter flex flex-col min-h-screen bg-cream px-6 pt-10 pb-8">
      <div className="mb-6"><ProgressDots current={1} total={3} /></div>

      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-electric mb-6 w-fit">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2F6FEB" strokeWidth="2.5"><path d="M19 12H5M12 5l-7 7 7 7" /></svg>
        {t('skip')}
      </button>

      <div className="flex-1">
        <p className="text-xs font-semibold text-electric uppercase tracking-widest mb-2">2 / 3</p>
        <h1 className="font-heading text-2xl font-bold text-navy mb-1">{t('eyeColorTitle')}</h1>
        <p className="text-sm text-gray-400 mb-8">{t('eyeColorSub')}</p>

        <div className="flex flex-col gap-3">
          {eyeOptions.map((ec, i) => (
            <button
              key={i}
              onClick={() => setSelected(i)}
              className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all duration-200 text-left ${
                selected === i
                  ? 'border-electric bg-electric/8 shadow-glow'
                  : 'border-gray-100 bg-white hover:border-electric/30'
              }`}
            >
              <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all ${
                selected === i ? 'border-electric' : 'border-gray-200'
              }`}
                style={{
                  background: [
                    'radial-gradient(circle, #87CEEB, #6495ED)',
                    'radial-gradient(circle, #4169E1, #1E3A8A)',
                    'radial-gradient(circle, #8B6914, #5C3D11)',
                    'radial-gradient(circle, #3B1A08, #1C0900)',
                  ][i],
                }}
              />
              <span className={`text-sm font-medium ${selected === i ? 'text-navy' : 'text-gray-600'}`}>
                {ec.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={() => selected !== null && onNext({ eyeColor: eyeOptions[selected].label })}
        disabled={selected === null}
        className="btn-primary mt-8"
      >
        {t('confirmEyeColor')}
      </button>
    </div>
  );
}

/* ─── Step 3: Hair Color ─── */
function HairColorStep({ onNext, onBack }) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState(null);

  const hairOptions = [
    { label: t('hairOption1'), swatch: '#FF9999' },
    { label: t('hairOption2'), swatch: '#FFD700' },
    { label: t('hairOption3'), swatch: '#C8A055' },
    { label: t('hairOption4'), swatch: '#5C3317' },
    { label: t('hairOption5'), swatch: '#1a1a1a' },
  ];

  return (
    <div className="screen-enter flex flex-col min-h-screen bg-cream px-6 pt-10 pb-8">
      <div className="mb-6"><ProgressDots current={2} total={3} /></div>

      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-electric mb-6 w-fit">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2F6FEB" strokeWidth="2.5"><path d="M19 12H5M12 5l-7 7 7 7" /></svg>
        {t('skip')}
      </button>

      <div className="flex-1">
        <p className="text-xs font-semibold text-electric uppercase tracking-widest mb-2">3 / 3</p>
        <h1 className="font-heading text-2xl font-bold text-navy mb-1">{t('hairColorTitle')}</h1>
        <p className="text-sm text-gray-400 mb-8">{t('hairColorSub')}</p>

        <div className="flex flex-col gap-3">
          {hairOptions.map((hc, i) => (
            <button
              key={i}
              onClick={() => setSelected(i)}
              className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all duration-200 text-left ${
                selected === i
                  ? 'border-electric bg-electric/8 shadow-glow'
                  : 'border-gray-100 bg-white hover:border-electric/30'
              }`}
            >
              <div
                className="w-8 h-8 rounded-full border-2 border-white shadow-sm flex-shrink-0"
                style={{ background: hc.swatch }}
              />
              <span className={`text-sm font-medium ${selected === i ? 'text-navy' : 'text-gray-600'}`}>
                {hc.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={() => selected !== null && onNext({ hairColor: hairOptions[selected].label })}
        disabled={selected === null}
        className="btn-primary mt-8"
      >
        {t('confirmHairColor')}
      </button>
    </div>
  );
}

/* ─── Confirmation Card ─── */
function ConfirmationCard({ profile, onStart, onChange }) {
  const { t } = useLanguage();

  return (
    <div className="screen-enter flex flex-col min-h-screen bg-cream px-6 pt-12 pb-8">
      <div className="relative z-10 flex-1 flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-full bg-green-50 border-4 border-green-100 flex items-center justify-center mb-6">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2.5">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        </div>

        <h1 className="font-heading text-2xl font-bold text-navy mb-2">{t('customTitle')}</h1>
        <p className="text-sm text-gray-500 mb-8 leading-relaxed">
          {t('customSub')}
        </p>

        {/* Summary card */}
        <div className="med-card w-full mb-8 text-left">
          {/* Skin Tone Row */}
          <div className="flex items-center justify-between py-3 border-b border-gray-50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg shadow-sm border-2 border-white" style={{ background: profile.skinTone?.hex }} />
              <div>
                <p className="text-xs text-gray-400">{t('skinToneLabel')}</p>
                <p className="text-sm font-semibold text-navy">{profile.skinTone?.labelIdx.replace('en_', '')}</p>
              </div>
            </div>
            <button onClick={() => onChange(0)} className="text-xs text-electric font-semibold">{t('changeLabel')}</button>
          </div>

          {/* Eye Color Row */}
          <div className="flex items-center justify-between py-3 border-b border-gray-50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2F6FEB" strokeWidth="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-gray-400">{t('eyeColorLabel')}</p>
                <p className="text-sm font-semibold text-navy">{profile.eyeColor}</p>
              </div>
            </div>
            <button onClick={() => onChange(1)} className="text-xs text-electric font-semibold">{t('changeLabel')}</button>
          </div>

          {/* Hair Color Row */}
          <div className="flex items-center justify-between pt-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-gray-400">{t('hairColorLabel')}</p>
                <p className="text-sm font-semibold text-navy">{profile.hairColor}</p>
              </div>
            </div>
            <button onClick={() => onChange(2)} className="text-xs text-electric font-semibold">{t('changeLabel')}</button>
          </div>
        </div>
      </div>

      <button onClick={onStart} className="btn-primary">
        {t('startApp')}
      </button>
    </div>
  );
}

/* ─── Main Export: Profile Setup Wizard ─── */
export default function ProfileSetupScreen({ onNavigate }) {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState({});

  const handleStep1 = ({ skinTone }) => {
    setProfile(p => ({ ...p, skinTone }));
    setStep(1);
  };
  const handleStep2 = ({ eyeColor }) => {
    setProfile(p => ({ ...p, eyeColor }));
    setStep(2);
  };
  const handleStep3 = ({ hairColor }) => {
    setProfile(p => ({ ...p, hairColor }));
    setStep(3);
  };
  const handleChange = (s) => setStep(s);

  if (step === 0) return <SkinToneStep onNext={handleStep1} />;
  if (step === 1) return <EyeColorStep onNext={handleStep2} onBack={() => setStep(0)} />;
  if (step === 2) return <HairColorStep onNext={handleStep3} onBack={() => setStep(1)} />;
  return (
    <ConfirmationCard
      profile={profile}
      onStart={() => onNavigate('scan')}
      onChange={handleChange}
    />
  );
}
