import React from 'react';
import { useLanguage } from '../LanguageContext';

const LanguageToggle = () => {
  const { lang, toggleLang } = useLanguage();

  return (
    <div className="fixed top-4 right-4 z-[100] scale-90 sm:scale-100">
      <button
        onClick={toggleLang}
        className="glass-navy px-3 py-1.5 rounded-full flex items-center gap-2 shadow-lg hover:shadow-electric/30 transition-all border border-electric/20"
      >
        <span
          className={`text-xs transition-all duration-200 ${
            lang === 'en'
              ? 'text-white font-bold border-b-2 border-electric'
              : 'text-white/60 font-medium'
          }`}
        >
          EN
        </span>
        <div className="w-px h-3 bg-white/20" />
        <span
          className={`text-xs transition-all duration-200 ${
            lang === 'hi'
              ? 'text-white font-bold border-b-2 border-electric'
              : 'text-white/60 font-medium'
          }`}
        >
          हि
        </span>
      </button>
    </div>
  );
};

export default LanguageToggle;
