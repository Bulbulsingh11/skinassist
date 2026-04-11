import React, { createContext, useContext, useState, useEffect } from 'react';
import translations from './translations';

const LanguageContext = createContext();

export const useLanguage = () => useContext(LanguageContext);

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState('en');
  const [isFading, setIsFading] = useState(false);

  const t = (key) => {
    return translations[lang][key] || key;
  };

  const toggleLang = () => {
    setIsFading(true);
    setTimeout(() => {
      setLang((prev) => (prev === 'en' ? 'hi' : 'en'));
      setIsFading(false);
    }, 150);
  };

  useEffect(() => {
    const font = lang === 'hi' ? "'Noto Sans Devanagari', sans-serif" : "'DM Sans', sans-serif";
    document.body.style.fontFamily = font;
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, t, toggleLang, isFading }}>
      <div className={`transition-opacity duration-150 ${isFading ? 'opacity-0' : 'opacity-100'}`}>
        {children}
      </div>
    </LanguageContext.Provider>
  );
};
