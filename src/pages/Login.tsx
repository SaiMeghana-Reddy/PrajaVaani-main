import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Mic,
  Phone,
  Shield,
  Square,
  User,
} from 'lucide-react';
import { LanguagePicker } from '../components/LanguagePicker';
import { api } from '../utils/api';
import type { LanguageCode } from '../utils/i18n';
import { correctIndianSpeech, type SpeechContext } from '../voice/speechCorrection';
import { detectVoiceSupport, extractDigitsFromSpeech, VoiceEngine } from '../voice/VoiceEngine';

export type CitizenAuthUser = {
  role: 'citizen';
  phone: string;
  name: string;
  area: string;
};

export type OfficerAuthUser = {
  role: 'officer';
  email: string;
  name: string;
};

interface LoginProps {
  mode: 'citizen' | 'officer';
  language: LanguageCode;
  initialPhone: string;
  initialName: string;
  initialArea: string;
  onLanguageChange: (lang: LanguageCode) => void;
  onCitizenSuccess: (user: CitizenAuthUser) => void;
  onOfficerSuccess: (user: OfficerAuthUser) => void;
  onSwitchMode: (mode: 'citizen' | 'officer') => void;
  onBack: () => void;
}

type CitizenStep = 'name' | 'phone' | 'area' | 'otp';

const PROMPTS: Record<CitizenStep, Record<LanguageCode, string>> = {
  name: {
    en: 'Please say your name.',
    te: 'దయచేసి మీ పేరు చెప్పండి.',
    hi: 'कृपया अपना नाम बताइए।',
  },
  phone: {
    en: 'Please say your 10 digit mobile number.',
    te: 'దయచేసి మీ 10 అంకెల మొబైల్ నంబర్ చెప్పండి.',
    hi: 'कृपया अपना 10 अंकों का मोबाइल नंबर बोलिए।',
  },
  area: {
    en: 'Which town, village, or ward are you from?',
    te: 'మీ గ్రామం, పట్టణం లేదా వార్డు పేరు చెప్పండి.',
    hi: 'आप किस शहर, गाँव या वार्ड से हैं?',
  },
  otp: {
    en: 'OTP sent. Please say your 6 digit verification code.',
    te: 'OTP పంపబడింది. దయచేసి మీ 6 అంకెల కోడ్ చెప్పండి.',
    hi: 'OTP भेज दिया गया है। कृपया अपना 6 अंकों का कोड बोलिए।',
  },
};

const STEP_ORDER: CitizenStep[] = ['name', 'phone', 'area', 'otp'];

export const Login: React.FC<LoginProps> = ({
  mode,
  language,
  initialPhone,
  initialName,
  initialArea,
  onLanguageChange,
  onCitizenSuccess,
  onOfficerSuccess,
  onSwitchMode,
  onBack,
}) => {
  const engineRef = useRef<VoiceEngine | null>(null);
  if (!engineRef.current) engineRef.current = new VoiceEngine();

  const [step, setStep] = useState<CitizenStep>('name');
  const [name, setName] = useState(initialName || '');
  const [phone, setPhone] = useState(initialPhone || '');
  const [area, setArea] = useState(initialArea || '');
  const [otp, setOtp] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [voiceMode, setVoiceMode] = useState<'idle' | 'speaking' | 'listening'>('idle');
  const [voiceActiveStep, setVoiceActiveStep] = useState<CitizenStep | null>(null);
  const [interim, setInterim] = useState('');
  const [sttSupported] = useState(() => detectVoiceSupport().stt);

  const langRef = useRef(language);
  langRef.current = language;
  const phoneRef = useRef(phone);
  phoneRef.current = phone;
  const nameRef = useRef(name);
  nameRef.current = name;
  const areaRef = useRef(area);
  areaRef.current = area;

  useEffect(() => {
    return () => engineRef.current?.stop();
  }, []);

  const submitCitizenLogin = async (pVal: string, otpVal: string, nVal: string, aVal: string) => {
    setError(null);
    if (otpVal !== '123456') {
      setError('Invalid OTP. Use 123456 for demonstration.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.login({
        phone: pVal,
        otp: otpVal,
        name: nVal.trim() || 'Citizen',
        area: aVal.trim(),
        language: langRef.current,
      });
      onCitizenSuccess({
        role: 'citizen',
        phone: res.user.phone,
        name: res.user.name,
        area: res.user.area || aVal.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const askStepByVoice = async (targetStep: CitizenStep, autoAdvance: boolean) => {
    const activeLang = langRef.current;
    setError(null);
    setInterim('');
    setStep(targetStep);
    setVoiceActiveStep(targetStep);
    setVoiceMode('speaking');

    // Wait for TTS + acoustic echo guard so mic NEVER captures our own prompt
    await engineRef.current!.speak(PROMPTS[targetStep][activeLang], activeLang);

    if (!sttSupported) {
      setVoiceMode('idle');
      setVoiceActiveStep(null);
      return;
    }

    const speechCtx: SpeechContext =
      targetStep === 'name'
        ? 'name'
        : targetStep === 'area'
        ? 'place'
        : 'digits';

    engineRef.current!.listen(
      activeLang,
      {
        onStart: () => setVoiceMode('listening'),
        onInterim: (txt) => setInterim(txt),
        onResult: async (txt) => {
          setVoiceMode('idle');
          setVoiceActiveStep(null);
          setInterim('');

          if (targetStep === 'name') {
            const cleanName = correctIndianSpeech(txt, 'name');
            setName(cleanName);
            if (autoAdvance && cleanName) {
              await askStepByVoice('phone', true);
            }
            return;
          }

          if (targetStep === 'phone') {
            const digits = extractDigitsFromSpeech(txt).slice(-10);
            if (digits.length === 10) {
              setPhone(digits);
              if (autoAdvance) {
                await askStepByVoice('area', true);
              }
            } else {
              if (digits) setPhone(digits);
              setError('Please provide 10 digits for your mobile number.');
            }
            return;
          }

          if (targetStep === 'area') {
            const cleanArea = correctIndianSpeech(txt, 'place');
            setArea(cleanArea);
            if (autoAdvance && cleanArea) {
              await askStepByVoice('otp', true);
            }
            return;
          }

          if (targetStep === 'otp') {
            const digits = extractDigitsFromSpeech(txt).slice(0, 6);
            if (digits.length === 6) {
              setOtp(digits);
              await submitCitizenLogin(phoneRef.current, digits, nameRef.current, areaRef.current);
            } else {
              if (digits) setOtp(digits);
              setError('Please say or enter the 6-digit OTP (Demo: 123456).');
            }
          }
        },
        onError: () => {
          setVoiceMode('idle');
          setVoiceActiveStep(null);
          setInterim('');
          setError('No voice detected. Tap the microphone to try again or type below.');
        },
      },
      4000,
      speechCtx,
    );
  };

  const toggleVoiceStep = (targetStep: CitizenStep) => {
    if (voiceActiveStep === targetStep && voiceMode === 'listening') {
      engineRef.current?.finishListening();
      return;
    }
    if (voiceMode === 'speaking') {
      engineRef.current?.stop();
      setVoiceMode('idle');
      setVoiceActiveStep(null);
      return;
    }
    askStepByVoice(targetStep, true);
  };

  const handleOfficerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.officerLogin({ email, password });
      onOfficerSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Officer login failed');
    } finally {
      setLoading(false);
    }
  };

  if (mode === 'officer') {
    return (
      <div className="max-w-md mx-auto w-full py-6 animate-slide-up">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-5 bg-transparent border-0 cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Back to Public Portal</span>
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Shield size={22} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 m-0">Officer Sign In</h1>
              <p className="text-xs text-slate-500 m-0 mt-0.5">
                Authorized municipal &amp; constituency staff only
              </p>
            </div>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium px-3.5 py-2.5 rounded-xl">
              {error}
            </div>
          )}

          <form onSubmit={handleOfficerSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="off-email" className="text-xs font-semibold text-slate-700">
                Official Email
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="off-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="officer@ap.gov.in"
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-slate-900 outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="off-pass" className="text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="off-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-slate-900 outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setEmail('officer@ap.gov.in');
                setPassword('password123');
              }}
              className="min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer border border-slate-200"
            >
              Use Demo Credentials (officer@ap.gov.in)
            </button>

            <button
              type="submit"
              disabled={loading}
              className="min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{loading ? 'Signing in...' : 'Sign In to Officer Console'}</span>
              <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </div>
    );
  }

  const stepIdx = STEP_ORDER.indexOf(step);

  return (
    <div className="max-w-md mx-auto w-full py-4 animate-slide-up">
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={() => {
            engineRef.current?.stop();
            onBack();
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 bg-transparent border-0 cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>

        <LanguagePicker language={language} onChange={onLanguageChange} compact />
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-sm flex flex-col gap-5">
        <div>
          <span className="text-xs font-semibold text-indigo-700">
            Step {stepIdx + 1} of 4 · Citizen Sign In
          </span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-[-0.02em] mt-1 m-0">
            {step === 'name'
              ? 'What is your name?'
              : step === 'phone'
              ? 'Your mobile number'
              : step === 'area'
              ? 'Your town, village, or ward'
              : 'Enter verification code'}
          </h1>
        </div>

        {/* Clean 4-Segment Stepper */}
        <div className="grid grid-cols-4 gap-1.5">
          {STEP_ORDER.map((s, idx) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                engineRef.current?.stop();
                setVoiceMode('idle');
                setVoiceActiveStep(null);
                setError(null);
                setStep(s);
              }}
              className="flex flex-col gap-1 text-left bg-transparent border-0 p-0 cursor-pointer"
            >
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  idx < stepIdx
                    ? 'bg-emerald-600'
                    : idx === stepIdx
                    ? 'bg-indigo-700'
                    : 'bg-slate-200'
                }`}
              />
              <span
                className={`text-[11px] font-semibold capitalize ${
                  idx === stepIdx ? 'text-slate-900' : 'text-slate-400'
                }`}
              >
                {s}
              </span>
            </button>
          ))}
        </div>

        {/* Voice Assist Trigger */}
        {sttSupported && (
          <button
            type="button"
            onClick={() => toggleVoiceStep(step)}
            className={`w-full min-h-[48px] px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors border ${
              voiceMode === 'listening'
                ? 'bg-rose-600 text-white border-rose-600'
                : voiceMode === 'speaking'
                ? 'bg-indigo-700 text-white border-indigo-700'
                : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200'
            }`}
          >
            {voiceMode === 'listening' ? <Square size={15} className="fill-white" /> : <Mic size={17} />}
            <span>
              {voiceMode === 'listening'
                ? 'Listening... Tap when done'
                : voiceMode === 'speaking'
                ? 'Asking prompt...'
                : 'Speak to fill automatically'}
            </span>
          </button>
        )}

        {interim && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-700">
            {interim}
          </div>
        )}

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium px-3.5 py-2.5 rounded-xl">
            {error}
          </div>
        )}

        {/* Step 1: Name */}
        {step === 'name' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              if (!name.trim()) {
                setError('Please enter or speak your name.');
                return;
              }
              setStep('phone');
            }}
            className="flex flex-col gap-3.5"
          >
            <div className="relative flex gap-2">
              <div className="relative flex-1">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Meghana"
                  className="w-full min-h-[48px] pl-10 pr-4 rounded-xl border border-slate-300 text-base text-slate-900 focus:border-indigo-700 outline-none"
                />
              </div>
              {sttSupported && (
                <button
                  type="button"
                  onClick={() => toggleVoiceStep('name')}
                  title="Speak your name"
                  className={`min-h-[48px] min-w-[48px] rounded-xl flex items-center justify-center cursor-pointer border ${
                    voiceActiveStep === 'name' && voiceMode === 'listening'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-600'
                  }`}
                >
                  <Mic size={18} />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Continue</span>
              <ArrowRight size={16} />
            </button>
          </form>
        )}

        {/* Step 2: Phone */}
        {step === 'phone' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              const cleaned = phone.replace(/\D/g, '');
              if (cleaned.length !== 10) {
                setError('Please enter a 10-digit mobile number.');
                return;
              }
              setPhone(cleaned);
              setStep('area');
            }}
            className="flex flex-col gap-3.5"
          >
            <div className="relative flex gap-2">
              <div className="relative flex-1">
                <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile number"
                  className="w-full min-h-[48px] pl-10 pr-4 rounded-xl border border-slate-300 text-base tabular-nums font-medium text-slate-900 focus:border-indigo-700 outline-none"
                />
              </div>
              {sttSupported && (
                <button
                  type="button"
                  onClick={() => toggleVoiceStep('phone')}
                  title="Speak phone number"
                  className={`min-h-[48px] min-w-[48px] rounded-xl flex items-center justify-center cursor-pointer border ${
                    voiceActiveStep === 'phone' && voiceMode === 'listening'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-600'
                  }`}
                >
                  <Mic size={18} />
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('name')}
                className="min-h-[48px] px-4 rounded-xl bg-slate-100 text-slate-700 font-semibold text-sm cursor-pointer border border-slate-200"
              >
                Back
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Area */}
        {step === 'area' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              if (!area.trim()) {
                setError('Please enter or speak your town, village, or ward.');
                return;
              }
              setStep('otp');
            }}
            className="flex flex-col gap-3.5"
          >
            <div className="relative flex gap-2">
              <div className="relative flex-1">
                <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Palasa, Srikakulam"
                  className="w-full min-h-[48px] pl-10 pr-4 rounded-xl border border-slate-300 text-base text-slate-900 focus:border-indigo-700 outline-none"
                />
              </div>
              {sttSupported && (
                <button
                  type="button"
                  onClick={() => toggleVoiceStep('area')}
                  title="Speak area"
                  className={`min-h-[48px] min-w-[48px] rounded-xl flex items-center justify-center cursor-pointer border ${
                    voiceActiveStep === 'area' && voiceMode === 'listening'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-600'
                  }`}
                >
                  <Mic size={18} />
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="min-h-[48px] px-4 rounded-xl bg-slate-100 text-slate-700 font-semibold text-sm cursor-pointer border border-slate-200"
              >
                Back
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Send OTP</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </form>
        )}

        {/* Step 4: OTP */}
        {step === 'otp' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitCitizenLogin(phone, otp, name, area);
            }}
            className="flex flex-col gap-3.5"
          >
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-600 flex flex-wrap justify-between gap-1">
              <span>
                <strong className="text-slate-900">{name}</strong> · +91 {phone} · {area}
              </span>
              <span className="text-indigo-700 font-semibold">Demo OTP: 123456</span>
            </div>

            <div className="relative flex gap-2">
              <div className="relative flex-1">
                <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-digit OTP"
                  className="w-full min-h-[48px] pl-10 pr-4 rounded-xl border border-slate-300 text-lg font-bold tabular-nums tracking-[0.25em] text-slate-900 focus:border-indigo-700 outline-none"
                />
              </div>
              {sttSupported && (
                <button
                  type="button"
                  onClick={() => toggleVoiceStep('otp')}
                  title="Speak 6-digit OTP"
                  className={`min-h-[48px] min-w-[48px] rounded-xl flex items-center justify-center cursor-pointer border ${
                    voiceActiveStep === 'otp' && voiceMode === 'listening'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-600'
                  }`}
                >
                  <Mic size={18} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setOtp('123456')}
              className="min-h-[38px] rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer border border-slate-200"
            >
              Fill Demo OTP (123456)
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('area')}
                className="min-h-[48px] px-4 rounded-xl bg-slate-100 text-slate-700 font-semibold text-sm cursor-pointer border border-slate-200"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="flex-1 min-h-[48px] rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 size={17} />
                <span>{loading ? 'Verifying...' : 'Verify & Continue'}</span>
              </button>
            </div>
          </form>
        )}

        <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs text-slate-500">
          <span>Local-only session · No external keys</span>
          <button
            type="button"
            onClick={() => {
              engineRef.current?.stop();
              onSwitchMode('officer');
            }}
            className="text-slate-600 hover:text-slate-900 font-semibold underline bg-transparent border-0 cursor-pointer"
          >
            Officer Sign In
          </button>
        </div>
      </div>
    </div>
  );
};
