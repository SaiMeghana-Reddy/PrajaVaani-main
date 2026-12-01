import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Droplets,
  Flame,
  HeartPulse,
  HelpCircle,
  Keyboard,
  Lightbulb,
  Mic,
  RefreshCw,
  RotateCcw,
  Route,
  School,
  Trash2,
  Waves,
  X,
} from 'lucide-react';
import { MicButton } from '../components/MicButton';
import { Transcript } from '../components/Transcript';
import { LANGUAGE_LABELS, UI_STRINGS, type Category, type LanguageCode } from '../utils/i18n';
import { useDialog } from '../voice/useDialog';

interface TalkProps {
  language: LanguageCode;
  phone: string;
  citizenName?: string;
  defaultArea?: string;
  autoStart: boolean;
  onConsumedAutoStart: () => void;
  onLanguageChange: (lang: LanguageCode) => void;
  onTrackId: (id: string) => void;
}

const CATEGORY_ICONS: Record<Category, React.ReactNode> = {
  roads: <Route size={16} />,
  water: <Droplets size={16} />,
  electricity: <Flame size={16} />,
  streetlights: <Lightbulb size={16} />,
  sanitation: <Trash2 size={16} />,
  drainage: <Waves size={16} />,
  health: <HeartPulse size={16} />,
  education: <School size={16} />,
  other: <HelpCircle size={16} />,
};

const ALL_CATEGORIES: Category[] = [
  'roads',
  'water',
  'electricity',
  'streetlights',
  'sanitation',
  'drainage',
  'health',
  'education',
  'other',
];

export const Talk: React.FC<TalkProps> = ({
  language,
  phone,
  citizenName,
  defaultArea,
  autoStart,
  onConsumedAutoStart,
  onLanguageChange,
  onTrackId,
}) => {
  const t = UI_STRINGS[language];
  const dialog = useDialog(language, phone, onLanguageChange, citizenName);
  const startedRef = useRef(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (autoStart && !startedRef.current) {
      startedRef.current = true;
      onConsumedAutoStart();
      if (dialog.voiceSupport.stt) {
        dialog.beginVoiceSession();
      }
    }
  }, [autoStart, onConsumedAutoStart, dialog]);

  const stepIndex =
    dialog.state === 'DONE'
      ? 3
      : dialog.state === 'CONFIRM' || dialog.state === 'HEAR_CONFIRM' || dialog.state === 'SUBMIT'
      ? 2
      : dialog.state === 'ASK_LOCATION' || dialog.state === 'HEAR_LOCATION'
      ? 1
      : 0;

  const steps = [t.stepProblem, t.stepPlace, t.stepConfirm, t.stepDone];

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const activeCategory = dialog.selectedCategory || dialog.classification?.category;
  const isConfirmStep = dialog.state === 'CONFIRM' || dialog.state === 'HEAR_CONFIRM';
  const isLocationStep = dialog.state === 'ASK_LOCATION' || dialog.state === 'HEAR_LOCATION';

  return (
    <div className="flex flex-col gap-4 max-w-xl mx-auto w-full pb-10 animate-slide-up">
      {/* Minimal Header Strip */}
      <div className="flex items-center justify-between gap-2">
        <div className="grid grid-cols-4 gap-1.5 flex-1">
          {steps.map((label, idx) => (
            <div key={label} className="flex flex-col gap-1">
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  idx < stepIndex
                    ? 'bg-emerald-600'
                    : idx === stepIndex
                    ? 'bg-indigo-700'
                    : 'bg-slate-200'
                }`}
              />
              <span
                className={`text-[11px] font-semibold truncate ${
                  idx === stepIndex ? 'text-slate-900' : 'text-slate-400'
                }`}
              >
                {label}
              </span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={dialog.resetDialog}
          title="Start new complaint"
          className="min-h-[38px] px-3 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RotateCcw size={14} />
          <span>Reset</span>
        </button>
      </div>

      {/* Offline Draft Retry */}
      {dialog.offlineDraft && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-amber-900 font-medium text-sm">
            <AlertTriangle size={18} className="shrink-0 text-amber-600" />
            <span>{t.offlineBanner}</span>
          </div>
          <button
            type="button"
            onClick={dialog.retryOfflineDraft}
            className="min-h-[38px] px-4 rounded-lg bg-amber-700 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={14} />
            <span>{t.retrySync}</span>
          </button>
        </div>
      )}

      {!dialog.voiceSupport.stt && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm font-medium text-amber-900">
          {t.browserUnsupportedBanner}
        </div>
      )}
      {dialog.missingTtsNotice && (
        <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-700">
          {t.ttsMissingNote}
        </div>
      )}
      {dialog.statusNotice && (
        <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800">
          {dialog.statusNotice}
        </div>
      )}

      {dialog.languageSuggestion && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-indigo-950">
            Did you speak {LANGUAGE_LABELS[dialog.languageSuggestion]}?
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={dialog.acceptSuggestedLanguage}
              className="min-h-[36px] px-3 rounded-lg bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              Switch to {LANGUAGE_LABELS[dialog.languageSuggestion]}
            </button>
            <button
              type="button"
              onClick={() => dialog.setLanguageSuggestion(null)}
              className="min-h-[36px] px-3 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
            >
              Keep
            </button>
          </div>
        </div>
      )}

      {dialog.state === 'DONE' && dialog.submission ? (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col items-center text-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 size={28} />
          </div>

          <p className="text-lg font-semibold text-slate-900 m-0">{dialog.promptText}</p>

          {dialog.submission.duplicateOf && (
            <div className="w-full bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-sm font-medium text-amber-900">
              {dialog.submission.reportCount - 1} neighbours already reported this — your report was linked.
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-xl px-5 py-4 w-full flex flex-col items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Tracking ID
            </span>
            <span className="text-3xl font-bold tabular-nums tracking-widest text-indigo-700">
              {dialog.submission.id}
            </span>
            <button
              type="button"
              onClick={() => handleCopyId(dialog.submission!.id)}
              className="min-h-[38px] px-4 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              <span>{copied ? t.copied : t.copyId}</span>
            </button>
          </div>

          <div className="w-full text-left bg-slate-50 border border-slate-100 rounded-xl p-4 flex flex-col gap-1.5 text-sm">
            <div>
              <span className="text-slate-500">{t.departmentLabel}: </span>
              <strong className="text-slate-900">{dialog.submission.department}</strong>
            </div>
            <div>
              <span className="text-slate-500">{t.severityLabel}: </span>
              <strong className="text-slate-900">{dialog.submission.severity}/5</strong>
              {dialog.submission.severityReasons.length > 0 && (
                <span className="text-slate-500 text-xs block mt-0.5">
                  {dialog.submission.severityReasons.join(' · ')}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full pt-1">
            <button
              type="button"
              onClick={() => onTrackId(dialog.submission!.id)}
              className="min-h-[48px] rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-semibold text-sm cursor-pointer"
            >
              {t.trackAnother}
            </button>
            <button
              type="button"
              onClick={dialog.resetDialog}
              className="min-h-[48px] rounded-xl bg-white border border-slate-300 text-slate-800 font-semibold text-sm cursor-pointer"
            >
              {t.newComplaint}
            </button>
          </div>
        </section>
      ) : (
        <>
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col items-center text-center gap-5">
            <p className="text-xl font-semibold text-slate-900 m-0 leading-snug">
              {dialog.promptText}
            </p>

            {activeCategory && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-800 font-semibold text-xs">
                {CATEGORY_ICONS[activeCategory]}
                <span>{t.categories[activeCategory]}</span>
              </div>
            )}

            {dialog.voiceSupport.stt && !dialog.textFallbackMode && (
              <MicButton
                mode={dialog.voiceMode}
                language={language}
                secondsLeft={dialog.listenSecondsLeft}
                onClick={dialog.toggleMic}
              />
            )}

            <button
              type="button"
              onClick={() => dialog.setTextFallbackMode(!dialog.textFallbackMode)}
              className="min-h-[38px] px-3.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              {dialog.textFallbackMode ? <Mic size={15} /> : <Keyboard size={15} />}
              <span>{dialog.textFallbackMode ? t.useVoice : t.typeInstead}</span>
            </button>
          </section>

          {dialog.state === 'CLARIFY_CATEGORY' && (
            <section className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ALL_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => dialog.chooseCategory(cat)}
                  className="min-h-[46px] px-3 py-2 rounded-xl bg-slate-50 hover:bg-indigo-700 hover:text-white border border-slate-200 text-slate-800 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {CATEGORY_ICONS[cat]}
                  <span>{t.categories[cat]}</span>
                </button>
              ))}
            </section>
          )}

          {isLocationStep && (
            <div className="flex flex-col gap-2">
              {defaultArea && (
                <button
                  type="button"
                  onClick={() => dialog.submitTextInput(defaultArea)}
                  className="min-h-[46px] w-full rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 font-semibold text-sm cursor-pointer"
                >
                  Use My Registered Area: {defaultArea}
                </button>
              )}
              <button
                type="button"
                onClick={dialog.skipUnknownLocation}
                className="min-h-[44px] w-full rounded-xl bg-white border border-slate-200 text-slate-600 font-medium text-xs cursor-pointer"
              >
                {t.skipUnknownBtn}
              </button>
            </div>
          )}

          {isConfirmStep && !dialog.awaitingFieldChoice && (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={dialog.confirmYes}
                className="min-h-[52px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                <Check size={18} />
                <span>{t.yesBtn}</span>
              </button>
              <button
                type="button"
                onClick={dialog.confirmNo}
                className="min-h-[52px] rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <X size={18} />
                <span>{t.noBtn}</span>
              </button>
            </div>
          )}

          {isConfirmStep && dialog.awaitingFieldChoice && (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={dialog.fixProblem}
                className="min-h-[48px] rounded-xl bg-slate-900 text-white font-semibold text-sm cursor-pointer"
              >
                {t.fixProblemBtn}
              </button>
              <button
                type="button"
                onClick={dialog.fixPlace}
                className="min-h-[48px] rounded-xl bg-slate-900 text-white font-semibold text-sm cursor-pointer"
              >
                {t.fixPlaceBtn}
              </button>
            </div>
          )}

          <Transcript
            language={language}
            interimText={dialog.interimText}
            issueText={dialog.issueText}
            locationText={dialog.locationText}
            placeholder={isLocationStep ? t.locationInputPlaceholder : t.textInputPlaceholder}
            showTextInput={
              !isConfirmStep &&
              dialog.state !== 'SUBMIT' &&
              (dialog.textFallbackMode ||
                !dialog.voiceSupport.stt ||
                isLocationStep ||
                dialog.state === 'ASK_ISSUE' ||
                dialog.state === 'HEAR_ISSUE')
            }
            lowConfidenceCandidate={dialog.lowConfidenceText}
            onSubmitText={dialog.submitTextInput}
            onEditProblem={dialog.fixProblem}
            onEditLocation={dialog.fixPlace}
            onConfirmLowConfidence={dialog.confirmLowConfidence}
            onRetryLowConfidence={dialog.retryLowConfidence}
          />
        </>
      )}
    </div>
  );
};
