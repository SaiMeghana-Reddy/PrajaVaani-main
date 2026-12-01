import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Layers,
  Mic,
  Search,
  Volume2,
} from 'lucide-react';
import { LanguagePicker } from '../components/LanguagePicker';
import { UI_STRINGS, type LanguageCode } from '../utils/i18n';
import { detectVoiceSupport } from '../voice/VoiceEngine';

interface WelcomeProps {
  language: LanguageCode;
  loggedInPhone: string;
  loggedInName?: string;
  onLanguageChange: (lang: LanguageCode) => void;
  onCitizenPortal: () => void;
  onGoTrack: () => void;
}

export const Welcome: React.FC<WelcomeProps> = ({
  language,
  loggedInPhone,
  loggedInName,
  onLanguageChange,
  onCitizenPortal,
  onGoTrack,
}) => {
  const t = UI_STRINGS[language];
  const sttSupported = detectVoiceSupport().stt;

  const heroHeadline =
    language === 'te'
      ? 'మీ గొంతుతో ఫిర్యాదు చేయండి. పరిష్కారాన్ని ట్రాక్ చేయండి.'
      : language === 'hi'
      ? 'बोलकर शिकायत दर्ज करें। हर चरण लाइव ट्रैक करें।'
      : 'Speak your civic issue. Track every step to resolution.';

  const heroDesc =
    language === 'te'
      ? 'తెలుగు, హిందీ లేదా ఇంగ్లీషులో మాట్లాడి స్థానిక రోడ్లు, నీరు, విద్యుత్ సమస్యలను నమోదు చేయండి. వెంటనే ట్రాకింగ్ ID పొందండి.'
      : language === 'hi'
      ? 'तेलुगु, हिंदी या अंग्रेज़ी में बोलकर सड़क, पानी, बिजली की समस्याएँ दर्ज करें और तुरंत ट्रैकिंग ID प्राप्त करें।'
      : 'Report roads, water, sanitation, or power issues in Telugu, Hindi, or English—no forms required. Receive a voice-confirmed ID and follow live updates.';

  return (
    <div className="max-w-5xl mx-auto w-full flex flex-col gap-12 py-4">
      {!sttSupported && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-3 text-amber-900 text-sm font-medium">
          <AlertTriangle size={18} className="shrink-0 text-amber-600" />
          <span>{t.browserUnsupportedBanner}</span>
        </div>
      )}

      {/* Editorial Hero */}
      <section className="grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 flex flex-col gap-5 items-start">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
            <span>Citizen Grievance Portal · Telugu · Hindi · English</span>
          </span>

          <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-[-0.025em] leading-[1.12] m-0">
            {heroHeadline}
          </h1>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed m-0 max-w-xl">
            {heroDesc}
          </p>

          <div className="pt-1">
            <LanguagePicker language={language} onChange={onLanguageChange} />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1 w-full sm:w-auto">
            <button
              type="button"
              onClick={onCitizenPortal}
              className="min-h-[50px] px-6 py-3 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-semibold text-base flex items-center justify-center gap-2.5 shadow-sm cursor-pointer transition-colors"
            >
              <Mic size={19} />
              <span>
                {loggedInPhone
                  ? `File Grievance (${loggedInName || 'Citizen'})`
                  : 'Sign In & Speak Grievance'}
              </span>
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={onGoTrack}
              className="min-h-[50px] px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-base flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Search size={18} className="text-slate-500" />
              <span>{t.checkStatusByVoice}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 hidden lg:block">
          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white p-2.5 shadow-[0_12px_36px_-14px_rgba(15,23,42,0.12)]">
            <img
              src="/hero_civic_dashboard.png"
              alt="PrajaVaani Civic Platform"
              className="w-full h-auto rounded-xl object-cover"
            />
          </div>
        </div>
      </section>

      {/* Clean 3-Column Citizen Flow */}
      <section className="grid sm:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
            <Mic size={20} />
          </div>
          <h2 className="text-base font-bold text-slate-900 m-0">1. Voice-Guided Sign In</h2>
          <p className="text-sm text-slate-600 m-0 leading-relaxed">
            Speak or type your name, mobile number, area, and demo OTP (123456) with zero complex forms.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
            <Layers size={20} />
          </div>
          <h2 className="text-base font-bold text-slate-900 m-0">2. Auto-Categorize &amp; Dedupe</h2>
          <p className="text-sm text-slate-600 m-0 leading-relaxed">
            Trilingual local NLP routes your issue to the department, scores priority, and links neighbour reports.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Volume2 size={20} />
          </div>
          <h2 className="text-base font-bold text-slate-900 m-0">3. Live Voice Tracking</h2>
          <p className="text-sm text-slate-600 m-0 leading-relaxed">
            Ask your complaint ID by voice anytime. Official progress updates reflect live on your tracker.
          </p>
        </div>
      </section>

      {/* Quiet Trust Strip */}
      <section className="bg-white border border-slate-200 rounded-2xl px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs font-medium text-slate-600">
        <div className="flex items-center gap-2">
          <CheckCircle2 size={15} className="text-emerald-600" />
          <span>Works offline-capable with built-in local NLP (no external API keys)</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle2 size={15} className="text-emerald-600" />
          <span>Full keyboard fallback when mic is unavailable</span>
        </div>
      </section>
    </div>
  );
};
