import React, { createContext, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const I18nContext = createContext(undefined);

export const useI18n = () => {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
};

export const I18nProvider = ({ children }) => {
  const { i18n, t } = useTranslation();
  const [language, setLanguageState] = useState(i18n.language || 'en');

  const setLanguage = (lang) => {
    const next = lang === 'hi' ? 'hi' : 'en';
    i18n.changeLanguage(next);
    setLanguageState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('kk_lang', next);
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
};
