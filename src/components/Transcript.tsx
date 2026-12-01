import React, { useEffect, useState } from 'react';
import { Pencil, Send } from 'lucide-react';
import type { LanguageCode } from '../utils/i18n';
import { UI_STRINGS } from '../utils/i18n';

interface TranscriptProps {
  language: LanguageCode;
  interimText: string;
  issueText: string;
  locationText: string;
  placeholder: string;
  showTextInput: boolean;
  lowConfidenceCandidate: { field: 'issue' | 'location'; text: string } | null;
  onSubmitText: (text: string) => void;
  onEditProblem?: () => void;
  onEditLocation?: () => void;
  onConfirmLowConfidence: (edited: string) => void;
  onRetryLowConfidence: () => void;
}

export const Transcript: React.FC<TranscriptProps> = ({
  language,
  interimText,
  issueText,
  locationText,
  placeholder,
  showTextInput,
  lowConfidenceCandidate,
  onSubmitText,
  onEditProblem,
  onEditLocation,
  onConfirmLowConfidence,
  onRetryLowConfidence,
}) => {
  const t = UI_STRINGS[language];
  const [draft, setDraft] = useState('');
  const [editLow, setEditLow] = useState('');

  useEffect(() => {
    if (lowConfidenceCandidate) {
      setEditLow(lowConfidenceCandidate.text);
    }
  }, [lowConfidenceCandidate]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSubmitText(draft.trim());
    setDraft('');
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      {interimText && (
        <div className="bg-rose-50/80 border border-rose-200 rounded-xl px-4 py-3 text-base font-medium text-rose-950">
          <span className="text-[11px] uppercase font-semibold tracking-wider text-rose-600 block mb-0.5">
            {t.listening}
          </span>
          {interimText}
        </div>
      )}

      {lowConfidenceCandidate && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col gap-3">
          <p className="text-sm font-semibold text-amber-950 m-0">
            Verify captured text:
          </p>
          <input
            type="text"
            value={editLow}
            onChange={(e) => setEditLow(e.target.value)}
            className="w-full min-h-[46px] px-3.5 py-2 rounded-lg border border-amber-300 bg-white text-base text-slate-900 outline-none focus:border-indigo-600"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onConfirmLowConfidence(editLow)}
              className="min-h-[44px] flex-1 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm cursor-pointer"
            >
              {t.confirmBtn}
            </button>
            <button
              type="button"
              onClick={onRetryLowConfidence}
              className="min-h-[44px] flex-1 px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold text-sm cursor-pointer"
            >
              {t.reRecordBtn}
            </button>
          </div>
        </div>
      )}

      {(issueText || locationText) && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          {issueText && (
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {t.stepProblem}
                </span>
                <p className="text-base font-medium text-slate-900 m-0 mt-0.5">{issueText}</p>
              </div>
              {onEditProblem && (
                <button
                  type="button"
                  onClick={onEditProblem}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                  title="Edit problem"
                >
                  <Pencil size={15} />
                </button>
              )}
            </div>
          )}
          {locationText && (
            <div className="border-t border-slate-100 pt-2.5 flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {t.stepPlace}
                </span>
                <p className="text-base font-medium text-slate-900 m-0 mt-0.5">{locationText}</p>
              </div>
              {onEditLocation && (
                <button
                  type="button"
                  onClick={onEditLocation}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                  title="Edit location"
                >
                  <Pencil size={15} />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {showTextInput && (
        <form onSubmit={handleSend} className="flex gap-2 w-full">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={placeholder}
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base text-slate-900 focus:border-indigo-700 focus:ring-2 focus:ring-indigo-100 outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label={t.sendText}
            className="min-h-[48px] min-w-[48px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send size={17} />
            <span className="hidden sm:inline">{t.sendText}</span>
          </button>
        </form>
      )}
    </div>
  );
};
