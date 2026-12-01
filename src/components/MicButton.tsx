import React from 'react';
import { Loader2, Mic, Square, Volume2 } from 'lucide-react';
import type { VoiceMode } from '../voice/useDialog';
import type { LanguageCode } from '../utils/i18n';
import { UI_STRINGS } from '../utils/i18n';

interface MicButtonProps {
  mode: VoiceMode;
  language: LanguageCode;
  secondsLeft?: number;
  disabled?: boolean;
  onClick: () => void;
  label?: string;
}

export const MicButton: React.FC<MicButtonProps> = ({
  mode,
  language,
  secondsLeft = 0,
  disabled = false,
  onClick,
  label,
}) => {
  const t = UI_STRINGS[language];

  const statusLabel =
    label ||
    (mode === 'listening'
      ? secondsLeft > 0
        ? `${t.listening} ${secondsLeft}s · Tap to finish`
        : `${t.listening} · Tap to finish`
      : mode === 'speaking'
      ? t.speaking
      : mode === 'thinking'
      ? t.thinking
      : t.tapMicHint);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex items-center justify-center">
        {mode === 'listening' && (
          <span className="absolute inset-0 rounded-full bg-rose-500 animate-pulse-ring pointer-events-none" />
        )}
        <button
          type="button"
          onClick={onClick}
          disabled={disabled || mode === 'thinking'}
          aria-label={statusLabel}
          className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-md ${
            mode === 'listening'
              ? 'bg-rose-600 text-white ring-4 ring-rose-100 scale-105'
              : mode === 'speaking'
              ? 'bg-indigo-700 text-white ring-4 ring-indigo-100'
              : mode === 'thinking'
              ? 'bg-amber-600 text-white ring-4 ring-amber-100 cursor-wait'
              : 'bg-indigo-700 hover:bg-indigo-800 text-white ring-4 ring-indigo-50 active:scale-95'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {mode === 'listening' ? (
            <Square size={26} strokeWidth={2.5} className="fill-white" />
          ) : mode === 'speaking' ? (
            <Volume2 size={30} strokeWidth={2.2} />
          ) : mode === 'thinking' ? (
            <Loader2 size={30} strokeWidth={2.2} className="animate-spin" />
          ) : (
            <Mic size={30} strokeWidth={2.2} />
          )}
        </button>
      </div>

      <span
        className={`text-xs font-semibold px-3 py-1 rounded-full ${
          mode === 'listening'
            ? 'bg-rose-50 text-rose-700 border border-rose-200'
            : mode === 'speaking'
            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
            : mode === 'thinking'
            ? 'bg-amber-50 text-amber-800 border border-amber-200'
            : 'text-slate-500'
        }`}
      >
        {statusLabel}
      </span>
    </div>
  );
};
