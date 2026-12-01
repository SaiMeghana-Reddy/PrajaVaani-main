import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type ClassifyResponse, type CreateComplaintResponse } from '../utils/api';
import type { Category, LanguageCode } from '../utils/i18n';
import { UI_STRINGS } from '../utils/i18n';
import { detectClientIntent, detectScriptLanguage } from './clientNlp';
import { VOICE_PROMPTS } from './prompts';
import { detectVoiceSupport, VoiceEngine, type SttErrorCode, type VoiceSupport } from './VoiceEngine';

export type DialogState =
  | 'WELCOME'
  | 'LANG'
  | 'ASK_ISSUE'
  | 'HEAR_ISSUE'
  | 'CLASSIFY'
  | 'CLARIFY_CATEGORY'
  | 'ASK_LOCATION'
  | 'HEAR_LOCATION'
  | 'CONFIRM'
  | 'HEAR_CONFIRM'
  | 'SUBMIT'
  | 'DONE';

export type VoiceMode = 'idle' | 'speaking' | 'listening' | 'thinking';

export interface OfflineDraft {
  phone: string;
  language: LanguageCode;
  transcript: string;
  location: string;
  category?: Category;
}

const OFFLINE_DRAFT_KEY = 'prajavaani_offline_draft';

export function useDialog(
  language: LanguageCode,
  phone: string,
  onLanguageChange: (l: LanguageCode) => void,
  citizenName?: string,
) {
  const engineRef = useRef<VoiceEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new VoiceEngine();
  }

  const [state, setState] = useState<DialogState>('ASK_ISSUE');
  const [voiceMode, setVoiceMode] = useState<VoiceMode>('idle');
  const [voiceSupport, setVoiceSupport] = useState<VoiceSupport>(() => detectVoiceSupport());
  const [promptText, setPromptText] = useState<string>(() => VOICE_PROMPTS.askIssue(language));
  const [interimText, setInterimText] = useState<string>('');
  const [issueText, setIssueText] = useState<string>('');
  const [locationText, setLocationText] = useState<string>('');
  const [classification, setClassification] = useState<ClassifyResponse | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [submission, setSubmission] = useState<CreateComplaintResponse | null>(null);

  const [textFallbackMode, setTextFallbackMode] = useState<boolean>(() => !detectVoiceSupport().stt);
  const [missingTtsNotice, setMissingTtsNotice] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [noSpeechFailures, setNoSpeechFailures] = useState<number>(0);
  const [locationRetries, setLocationRetries] = useState<number>(0);
  const [awaitingFieldChoice, setAwaitingFieldChoice] = useState<boolean>(false);
  const [lowConfidenceText, setLowConfidenceText] = useState<{ field: 'issue' | 'location'; text: string } | null>(null);
  const [languageSuggestion, setLanguageSuggestion] = useState<LanguageCode | null>(null);
  const [offlineDraft, setOfflineDraft] = useState<OfflineDraft | null>(() => {
    try {
      const raw = localStorage.getItem(OFFLINE_DRAFT_KEY);
      return raw ? (JSON.parse(raw) as OfflineDraft) : null;
    } catch {
      return null;
    }
  });
  const [listenSecondsLeft, setListenSecondsLeft] = useState<number>(4);

  // Refs to read latest values inside async voice callbacks
  const langRef = useRef(language);
  langRef.current = language;
  const stateRef = useRef(state);
  stateRef.current = state;
  const issueRef = useRef(issueText);
  issueRef.current = issueText;
  const locRef = useRef(locationText);
  locRef.current = locationText;
  const catRef = useRef(selectedCategory);
  catRef.current = selectedCategory;
  const phoneRef = useRef(phone);
  phoneRef.current = phone;
  const citizenNameRef = useRef(citizenName || '');
  citizenNameRef.current = citizenName || '';
  const textFallbackRef = useRef(textFallbackMode);
  textFallbackRef.current = textFallbackMode;
  const awaitingFieldChoiceRef = useRef(awaitingFieldChoice);
  awaitingFieldChoiceRef.current = awaitingFieldChoice;
  const noSpeechCountRef = useRef(noSpeechFailures);
  noSpeechCountRef.current = noSpeechFailures;
  const locRetryRef = useRef(locationRetries);
  locRetryRef.current = locationRetries;

  useEffect(() => {
    const updateSupport = () => {
      const sup = detectVoiceSupport();
      setVoiceSupport(sup);
      if (!sup.stt) setTextFallbackMode(true);
    };
    updateSupport();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', updateSupport);
      return () => window.speechSynthesis.removeEventListener?.('voiceschanged', updateSupport);
    }
  }, []);

  useEffect(() => {
    if (voiceMode !== 'listening') {
      setListenSecondsLeft(0);
      return;
    }
    let elapsed = 0;
    setListenSecondsLeft(0);
    const id = setInterval(() => {
      elapsed += 1;
      setListenSecondsLeft(elapsed);
    }, 1000);
    return () => clearInterval(id);
  }, [voiceMode]);

  useEffect(() => {
    return () => {
      engineRef.current?.stop();
    };
  }, []);

  const speakPrompt = useCallback(async (text: string, langOverride?: LanguageCode) => {
    const activeLang = langOverride || langRef.current;
    setPromptText(text);
    setMissingTtsNotice(false);
    setVoiceMode('speaking');
    await engineRef.current!.speak(text, activeLang, {
      onMissingVoice: () => setMissingTtsNotice(true),
    });
    setVoiceMode('idle');
  }, []);

  const startListeningForCurrentStep = useCallback(
    (overrideState?: DialogState) => {
      const targetState = overrideState || stateRef.current;
      if (textFallbackRef.current || !voiceSupport.stt) return;

      setInterimText('');

      const speechContext =
        targetState === 'ASK_LOCATION' || targetState === 'HEAR_LOCATION' ? 'place' : 'issue';

      engineRef.current!.listen(
        langRef.current,
        {
          onStart: () => setVoiceMode('listening'),
          onInterim: (txt) => setInterimText(txt),
          onResult: (txt, conf) => {
            setInterimText('');
            setVoiceMode('idle');
            setNoSpeechFailures(0);
            setStatusNotice(null);
            handleUserInput(txt, conf, targetState);
          },
          onError: (code) => {
            setInterimText('');
            setVoiceMode('idle');
            handleVoiceError(code, targetState);
          },
        },
        5000,
        speechContext,
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [voiceSupport.stt],
  );

  const speakAndListen = useCallback(
    async (text: string, nextListeningState: DialogState) => {
      setState(nextListeningState);
      await speakPrompt(text);
      if (!textFallbackRef.current && voiceSupport.stt) {
        startListeningForCurrentStep(nextListeningState);
      }
    },
    [speakPrompt, startListeningForCurrentStep, voiceSupport.stt],
  );

  const handleVoiceError = async (code: SttErrorCode, targetState: DialogState) => {
    const lang = langRef.current;
    if (code === 'aborted') return;

    if (code === 'not-allowed') {
      setTextFallbackMode(true);
      const msg = VOICE_PROMPTS.errMicDenied(lang);
      setStatusNotice(msg);
      await speakPrompt(msg);
      return;
    }

    if (code === 'network') {
      setTextFallbackMode(true);
      const msg = VOICE_PROMPTS.errNetwork(lang);
      setStatusNotice(msg);
      await speakPrompt(msg);
      return;
    }

    if (code === 'not-supported') {
      setTextFallbackMode(true);
      setStatusNotice(UI_STRINGS[lang].browserUnsupportedBanner);
      return;
    }

    // no-speech or unknown
    const nextFail = noSpeechCountRef.current + 1;
    setNoSpeechFailures(nextFail);
    if (nextFail >= 2) {
      setTextFallbackMode(true);
      const msg = VOICE_PROMPTS.errNoSpeechFallback(lang);
      setStatusNotice(msg);
      await speakPrompt(msg);
    } else {
      const msg = VOICE_PROMPTS.errNoSpeechOnce(lang);
      setStatusNotice(msg);
      await speakAndListen(msg, targetState);
    }
  };

  const runSubmit = useCallback(async (transcript: string, location: string, category?: Category | null) => {
    const lang = langRef.current;
    setState('SUBMIT');
    setVoiceMode('thinking');
    setStatusNotice(null);

    try {
      const result = await api.createComplaint({
        phone: phoneRef.current || undefined,
        citizenName: citizenNameRef.current || undefined,
        language: lang,
        transcript,
        location,
        categoryOverride: category || undefined,
      });

      localStorage.removeItem(OFFLINE_DRAFT_KEY);
      setOfflineDraft(null);
      setSubmission(result);
      setState('DONE');

      const spoken = result.duplicateOf
        ? VOICE_PROMPTS.duplicateMerged(lang, result.id, result.reportCount)
        : VOICE_PROMPTS.registered(lang, result.id, result.department);
      await speakPrompt(spoken);
    } catch {
      const draft: OfflineDraft = {
        phone: phoneRef.current,
        language: lang,
        transcript,
        location,
        category: category || undefined,
      };
      localStorage.setItem(OFFLINE_DRAFT_KEY, JSON.stringify(draft));
      setOfflineDraft(draft);
      setVoiceMode('idle');
      setState('CONFIRM');
      setStatusNotice(UI_STRINGS[lang].offlineBanner);
    }
  }, [speakPrompt]);

  const processIssueTranscript = async (text: string, fromVoice: boolean, confidence = 1) => {
    const lang = langRef.current;
    const trimmed = text.trim();
    if (!trimmed) return;

    // Low STT confidence guard (< 0.45)
    if (fromVoice && confidence > 0 && confidence < 0.45) {
      setLowConfidenceText({ field: 'issue', text: trimmed });
      setIssueText(trimmed);
      await speakPrompt(VOICE_PROMPTS.lowConfidence(lang, trimmed));
      return;
    }

    // Very short transcript (< 3 words) -> follow-up once
    const words = trimmed.split(/\s+/).filter(Boolean);
    if (words.length < 3 && !issueRef.current) {
      setIssueText(trimmed);
      await speakAndListen(VOICE_PROMPTS.askMoreDetail(lang), 'HEAR_ISSUE');
      return;
    }

    const fullIssue = issueRef.current && words.length < 3 ? `${issueRef.current} ${trimmed}` : trimmed;
    setIssueText(fullIssue);

    // Language script auto-detect check
    const detectedScript = detectScriptLanguage(fullIssue);
    if (detectedScript && detectedScript !== lang) {
      setLanguageSuggestion(detectedScript);
    }

    setState('CLASSIFY');
    setVoiceMode('thinking');

    try {
      const cls = await api.classify(fullIssue, lang);
      setClassification(cls);
      setSelectedCategory(cls.category);

      if (cls.confidence < 0.5) {
        await speakAndListen(VOICE_PROMPTS.clarifyCategory(lang), 'CLARIFY_CATEGORY');
        return;
      }

      const ack = VOICE_PROMPTS.categoryAck(lang, cls.category);
      if (locRef.current) {
        // User came back to fix only the problem
        const confirmMsg = `${ack} ${VOICE_PROMPTS.confirmSummary(lang, fullIssue, locRef.current)}`;
        await speakAndListen(confirmMsg, 'HEAR_CONFIRM');
      } else {
        const nextMsg = `${ack} ${VOICE_PROMPTS.askLocation(lang)}`;
        await speakAndListen(nextMsg, 'HEAR_LOCATION');
      }
    } catch {
      // Offline classification fallback so user can still continue to location
      setVoiceMode('idle');
      setStatusNotice(UI_STRINGS[lang].offlineBanner);
      await speakAndListen(VOICE_PROMPTS.askLocation(lang), 'HEAR_LOCATION');
    }
  };

  const processLocationTranscript = async (text: string, fromVoice: boolean, confidence = 1) => {
    const lang = langRef.current;
    const trimmed = text.trim();

    if (!trimmed) {
      const nextRetry = locRetryRef.current + 1;
      setLocationRetries(nextRetry);
      if (nextRetry <= 2) {
        await speakAndListen(VOICE_PROMPTS.askExactLocation(lang), 'HEAR_LOCATION');
      } else {
        setLocationText('Unknown location');
        await speakAndListen(
          VOICE_PROMPTS.confirmSummary(lang, issueRef.current, 'Unknown location'),
          'HEAR_CONFIRM',
        );
      }
      return;
    }

    if (fromVoice && confidence > 0 && confidence < 0.45) {
      setLowConfidenceText({ field: 'location', text: trimmed });
      setLocationText(trimmed);
      await speakPrompt(VOICE_PROMPTS.lowConfidence(lang, trimmed));
      return;
    }

    setLocationText(trimmed);
    setLocationRetries(0);
    await speakAndListen(VOICE_PROMPTS.confirmSummary(lang, issueRef.current, trimmed), 'HEAR_CONFIRM');
  };

  const handleUserInput = async (rawText: string, confidence = 1, activeState?: DialogState) => {
    const current = activeState || stateRef.current;
    const text = rawText.trim();
    if (!text) return;

    const intent = detectClientIntent(text);
    const lang = langRef.current;

    if (intent === 'restart') {
      resetDialog();
      return;
    }

    if (current === 'ASK_ISSUE' || current === 'HEAR_ISSUE') {
      await processIssueTranscript(text, confidence < 1, confidence);
      return;
    }

    if (current === 'CLARIFY_CATEGORY') {
      // Try classifying again with user's clarification
      await processIssueTranscript(`${issueRef.current} ${text}`, false, 1);
      return;
    }

    if (current === 'ASK_LOCATION' || current === 'HEAR_LOCATION') {
      await processLocationTranscript(text, confidence < 1, confidence);
      return;
    }

    if (current === 'CONFIRM' || current === 'HEAR_CONFIRM') {
      if (awaitingFieldChoiceRef.current) {
        if (intent === 'problem') {
          setAwaitingFieldChoice(false);
          setIssueText('');
          await speakAndListen(VOICE_PROMPTS.askIssue(lang), 'HEAR_ISSUE');
          return;
        }
        if (intent === 'place') {
          setAwaitingFieldChoice(false);
          setLocationText('');
          await speakAndListen(VOICE_PROMPTS.askLocation(lang), 'HEAR_LOCATION');
          return;
        }
        await speakAndListen(VOICE_PROMPTS.askWhichWrong(lang), 'HEAR_CONFIRM');
        return;
      }

      if (intent === 'yes') {
        await runSubmit(issueRef.current, locRef.current, catRef.current);
        return;
      }
      if (intent === 'no') {
        setAwaitingFieldChoice(true);
        await speakAndListen(VOICE_PROMPTS.askWhichWrong(lang), 'HEAR_CONFIRM');
        return;
      }
      if (intent === 'repeat') {
        await speakAndListen(VOICE_PROMPTS.confirmSummary(lang, issueRef.current, locRef.current), 'HEAR_CONFIRM');
        return;
      }

      // Ambiguous answer -> re-ask clearly
      await speakAndListen(VOICE_PROMPTS.confirmSummary(lang, issueRef.current, locRef.current), 'HEAR_CONFIRM');
    }
  };

  const beginVoiceSession = useCallback(async () => {
    setNoSpeechFailures(0);
    setStatusNotice(null);
    const lang = langRef.current;
    const greeting =
      stateRef.current === 'ASK_ISSUE' || stateRef.current === 'HEAR_ISSUE'
        ? `${VOICE_PROMPTS.welcome(lang)}`
        : promptText;
    const target: DialogState =
      stateRef.current === 'ASK_ISSUE' ? 'HEAR_ISSUE' : stateRef.current;
    await speakAndListen(greeting, target);
  }, [promptText, speakAndListen]);

  const toggleMic = useCallback(() => {
    if (voiceMode === 'listening') {
      engineRef.current?.finishListening();
      return;
    }
    if (voiceMode === 'speaking') {
      engineRef.current?.stop();
      setVoiceMode('idle');
      startListeningForCurrentStep();
      return;
    }
    if (stateRef.current === 'ASK_ISSUE' && !issueRef.current) {
      beginVoiceSession();
      return;
    }
    startListeningForCurrentStep();
  }, [beginVoiceSession, startListeningForCurrentStep, voiceMode]);

  const chooseCategory = useCallback(
    async (category: Category) => {
      setSelectedCategory(category);
      const lang = langRef.current;
      const ack = VOICE_PROMPTS.categoryAck(lang, category);
      if (locRef.current) {
        await speakAndListen(`${ack} ${VOICE_PROMPTS.confirmSummary(lang, issueRef.current, locRef.current)}`, 'HEAR_CONFIRM');
      } else {
        await speakAndListen(`${ack} ${VOICE_PROMPTS.askLocation(lang)}`, 'HEAR_LOCATION');
      }
    },
    [speakAndListen],
  );

  const confirmYes = useCallback(async () => {
    engineRef.current?.stop();
    await runSubmit(issueRef.current, locRef.current, catRef.current);
  }, [runSubmit]);

  const confirmNo = useCallback(async () => {
    engineRef.current?.stop();
    setAwaitingFieldChoice(true);
    await speakAndListen(VOICE_PROMPTS.askWhichWrong(langRef.current), 'HEAR_CONFIRM');
  }, [speakAndListen]);

  const fixProblem = useCallback(async () => {
    engineRef.current?.stop();
    setAwaitingFieldChoice(false);
    setIssueText('');
    await speakAndListen(VOICE_PROMPTS.askIssue(langRef.current), 'HEAR_ISSUE');
  }, [speakAndListen]);

  const fixPlace = useCallback(async () => {
    engineRef.current?.stop();
    setAwaitingFieldChoice(false);
    setLocationText('');
    await speakAndListen(VOICE_PROMPTS.askLocation(langRef.current), 'HEAR_LOCATION');
  }, [speakAndListen]);

  const confirmLowConfidence = useCallback(
    async (editedText: string) => {
      const target = lowConfidenceText;
      setLowConfidenceText(null);
      if (!target) return;
      if (target.field === 'issue') {
        setIssueText('');
        await processIssueTranscript(editedText, false, 1);
      } else {
        await processLocationTranscript(editedText, false, 1);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lowConfidenceText],
  );

  const retryLowConfidence = useCallback(async () => {
    const target = lowConfidenceText;
    setLowConfidenceText(null);
    if (!target) return;
    if (target.field === 'issue') {
      setIssueText('');
      await speakAndListen(VOICE_PROMPTS.askIssue(langRef.current), 'HEAR_ISSUE');
    } else {
      setLocationText('');
      await speakAndListen(VOICE_PROMPTS.askLocation(langRef.current), 'HEAR_LOCATION');
    }
  }, [lowConfidenceText, speakAndListen]);

  const acceptSuggestedLanguage = useCallback(() => {
    if (languageSuggestion) {
      onLanguageChange(languageSuggestion);
      setLanguageSuggestion(null);
    }
  }, [languageSuggestion, onLanguageChange]);

  const retryOfflineDraft = useCallback(async () => {
    if (!offlineDraft) return;
    await runSubmit(offlineDraft.transcript, offlineDraft.location, offlineDraft.category);
  }, [offlineDraft, runSubmit]);

  const resetDialog = useCallback(() => {
    engineRef.current?.stop();
    setState('ASK_ISSUE');
    setVoiceMode('idle');
    setPromptText(VOICE_PROMPTS.askIssue(langRef.current));
    setInterimText('');
    setIssueText('');
    setLocationText('');
    setClassification(null);
    setSelectedCategory(null);
    setSubmission(null);
    setStatusNotice(null);
    setNoSpeechFailures(0);
    setLocationRetries(0);
    setAwaitingFieldChoice(false);
    setLowConfidenceText(null);
    setLanguageSuggestion(null);
  }, []);

  return {
    state,
    voiceMode,
    voiceSupport,
    promptText,
    interimText,
    issueText,
    locationText,
    classification,
    selectedCategory,
    submission,
    textFallbackMode,
    setTextFallbackMode,
    missingTtsNotice,
    statusNotice,
    awaitingFieldChoice,
    lowConfidenceText,
    languageSuggestion,
    setLanguageSuggestion,
    offlineDraft,
    listenSecondsLeft,
    beginVoiceSession,
    toggleMic,
    submitTextInput: (txt: string) => handleUserInput(txt, 1),
    chooseCategory,
    confirmYes,
    confirmNo,
    fixProblem,
    fixPlace,
    skipUnknownLocation: () => processLocationTranscript('Unknown location', false, 1),
    confirmLowConfidence,
    retryLowConfidence,
    acceptSuggestedLanguage,
    retryOfflineDraft,
    resetDialog,
  };
}
