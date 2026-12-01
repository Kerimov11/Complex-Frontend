import React from 'react';
import { useLanguage } from '../i18n/LanguageContext';

export default function LanguageSwitcher({ full = false, className = '' }) {
  const { lang, setLang, languages } = useLanguage();

  if (full) {
    return (
      <div
        data-no-translate="true"
        className={`grid grid-cols-3 gap-2 sm:gap-2.5 ${className}`}
      >
        {languages.map((item) => {
          const active = lang === item.code;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => setLang(item.code)}
              className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-2 text-xs font-semibold transition-all sm:flex-row sm:gap-2 sm:px-3 sm:py-2.5 ${
                active
                  ? 'border-sky-400/50 bg-sky-500/20 text-sky-300 shadow-[0_0_15px_rgba(56,189,248,0.18)]'
                  : 'border-slate-800/80 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <span className="font-bold uppercase tracking-wider">{item.label}</span>
              <span className="max-w-full truncate text-[10px] opacity-80 sm:text-[11px]">
                ({item.fullLabel})
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      data-no-translate="true"
      className={`inline-flex items-center rounded-xl bg-slate-900/80 border border-sky-400/20 p-0.5 ${className}`}
      title="Dil seçimi / Language / Язык"
    >
      {languages.map((item) => {
        const active = lang === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLang(item.code)}
            className={`px-2 py-1 rounded-lg text-[11px] font-bold tracking-wider uppercase transition-all ${
              active
                ? 'bg-sky-400 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
