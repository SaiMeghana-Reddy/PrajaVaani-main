import React from 'react';
import { LANGUAGE_LABELS, type LanguageCode } from '../utils/i18n';

interface LanguagePickerProps {
  language: LanguageCode;
  onChange: (lang: LanguageCode) => void;
  compact?: boolean;
}

const LANGS: LanguageCode[] = ['te', 'hi', 'en'];

const SHORT_LABELS: Record<LanguageCode, string> = {
  te: 'తె',
  hi: 'हि',
  en: 'EN',
};

export const LanguagePicker: React.FC<LanguagePickerProps> = ({ language, onChange, compact = false }) => {
  if (compact) {
    return (
      <div
        className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200"
        role="group"
        aria-label="Language"
      >
        {LANGS.map((code) => {
          const active = language === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => onChange(code)}
              title={LANGUAGE_LABELS[code]}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {SHORT_LABELS[code]}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="inline-flex flex-wrap gap-2" role="group" aria-label="Language">
      {LANGS.map((code) => {
        const active = language === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => onChange(code)}
            className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold text-sm transition-all cursor-pointer border ${
              active
                ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400 hover:text-slate-900'
            }`}
          >
            {LANGUAGE_LABELS[code]}
          </button>
        );
      })}
    </div>
  );
};
