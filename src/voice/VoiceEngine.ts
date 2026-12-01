import type { LanguageCode } from '../utils/i18n';
import { pickBestAlternative, type SpeechContext } from './speechCorrection';

export const BCP47_LANG: Record<LanguageCode, string> = {
  te: 'te-IN',
  hi: 'hi-IN',
  en: 'en-IN',
};

export interface VoiceSupport {
  stt: boolean;
  tts: {
    te: boolean;
    hi: boolean;
    en: boolean;
  };
}

export type SttErrorCode =
  | 'not-supported'
  | 'no-speech'
  | 'not-allowed'
  | 'network'
  | 'aborted'
  | 'unknown';

interface RecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }> & { isFinal: boolean }> }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionCtor = new () => RecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function detectVoiceSupport(): VoiceSupport {
  const stt = getSpeechRecognitionCtor() !== null;
  const tts = { te: false, hi: false, en: false };

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const voices = window.speechSynthesis.getVoices();
    if (voices.length === 0) {
      tts.en = true;
    } else {
      for (const v of voices) {
        const l = v.lang.toLowerCase();
        if (l.startsWith('te')) tts.te = true;
        if (l.startsWith('hi')) tts.hi = true;
        if (l.startsWith('en')) tts.en = true;
      }
    }
  }

  return { stt, tts };
}

export function extractDigitsFromSpeech(input: string): string {
  const digitWordMap: Record<string, string> = {
    '0': '0', zero: '0', oh: '0', o: '0', sunna: '0', సున్నా: '0', shunya: '0', शून्य: '0',
    '1': '1', one: '1', okati: '1', ఒకటి: '1', ek: '1', एक: '1',
    '2': '2', two: '2', to: '2', too: '2', rendu: '2', రెండు: '2', do: '2', दो: '2',
    '3': '3', three: '3', moodu: '3', మూడు: '3', teen: '3', तीन: '3',
    '4': '4', four: '4', for: '4', naalugu: '4', నాలుగు: '4', chaar: '4', चार: '4',
    '5': '5', five: '5', aidu: '5', ఐదు: '5', paanch: '5', पांच: '5', पाँच: '5',
    '6': '6', six: '6', aaru: '6', ఆరు: '6', chhe: '6', छह: '6',
    '7': '7', seven: '7', edu: '7', ఏడు: '7', saat: '7', सात: '7',
    '8': '8', eight: '8', enimidi: '8', ఎనిమిది: '8', aath: '8', आठ: '8',
    '9': '9', nine: '9', tommidi: '9', తొమ్మిది: '9', nau: '9', नौ: '9',
  };
  const regionalDigits: Record<string, string> = {
    '౦': '0', '౧': '1', '౨': '2', '౩': '3', '౪': '4', '౫': '5', '౬': '6', '౭': '7', '౮': '8', '౯': '9',
    '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
  };

  let mapped = '';
  for (const ch of input.normalize('NFC')) {
    mapped += regionalDigits[ch] ?? ch;
  }

  const tokens = mapped.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  let out = '';
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (/^\d+$/.test(tok)) {
      out += tok;
      continue;
    }
    if ((tok === 'double' || tok === 'triple') && i + 1 < tokens.length) {
      const next = tokens[i + 1];
      const d = /^\d$/.test(next) ? next : digitWordMap[next];
      if (d) {
        out += tok === 'double' ? d + d : d + d + d;
        i++;
        continue;
      }
    }
    if (digitWordMap[tok] !== undefined) {
      out += digitWordMap[tok];
    }
  }
  return out;
}

export function playChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playNote = (freq: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.1, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    playNote(523.25, now, 0.14);
    playNote(659.25, now + 0.14, 0.2);
    setTimeout(() => ctx.close().catch(() => undefined), 500);
  } catch {
    // AudioContext unavailable
  }
}

export class VoiceEngine {
  private activeRec: RecognitionInstance | null = null;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private noInputTimer: ReturnType<typeof setTimeout> | null = null;
  private postSpeechTimer: ReturnType<typeof setTimeout> | null = null;
  private speakTimer: ReturnType<typeof setTimeout> | null = null;
  private generation = 0;

  stop(): void {
    this.generation++;
    this.clearListenTimers();
    if (this.speakTimer) {
      clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }
    if (this.activeUtterance) {
      this.activeUtterance.onend = null;
      this.activeUtterance.onerror = null;
      this.activeUtterance = null;
    }
    if (this.activeRec) {
      try {
        this.activeRec.abort();
      } catch {
        // ignore
      }
      this.activeRec = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  finishListening(): void {
    if (this.activeRec) {
      try {
        this.activeRec.stop();
      } catch {
        this.stop();
      }
    }
  }

  private clearListenTimers(): void {
    if (this.noInputTimer) {
      clearTimeout(this.noInputTimer);
      this.noInputTimer = null;
    }
    if (this.postSpeechTimer) {
      clearTimeout(this.postSpeechTimer);
      this.postSpeechTimer = null;
    }
  }

  /**
   * Polls until speechSynthesis reports idle, then waits an acoustic tail guard
   * so residual speaker output never leaks into SpeechRecognition.
   */
  private waitForSpeechQuiet(tailDelayMs: number, gen: number): Promise<void> {
    return new Promise((resolve) => {
      const startWait = Date.now();
      const check = () => {
        if (gen !== this.generation) {
          resolve();
          return;
        }
        const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
        const stillTalking = Boolean(synth && (synth.speaking || synth.pending));
        if (!stillTalking || Date.now() - startWait > 4000) {
          setTimeout(resolve, tailDelayMs);
          return;
        }
        setTimeout(check, 60);
      };
      check();
    });
  }

  speak(
    text: string,
    lang: LanguageCode,
    opts?: { onStart?: () => void; onMissingVoice?: () => void },
  ): Promise<void> {
    this.stopSpeechOnly();
    const gen = this.generation;

    return new Promise((resolve) => {
      const finishAfterAudioStops = async () => {
        if (this.speakTimer) {
          clearTimeout(this.speakTimer);
          this.speakTimer = null;
        }
        if (this.activeUtterance) {
      this.activeUtterance.onend = null;
      this.activeUtterance.onerror = null;
      this.activeUtterance = null;
    }
        await this.waitForSpeechQuiet(650, gen);
        resolve();
      };

      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        opts?.onMissingVoice?.();
        playChime();
        opts?.onStart?.();
        this.speakTimer = setTimeout(() => {
          void finishAfterAudioStops();
        }, 650);
        return;
      }

      const synth = window.speechSynthesis;
      const voices = synth.getVoices();
      const target = BCP47_LANG[lang].toLowerCase();
      const shortPrefix = lang.toLowerCase();

      const chosenVoice =
        voices.find((v) => v.lang.toLowerCase() === target) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(shortPrefix));

      if (voices.length > 0 && !chosenVoice) {
        opts?.onMissingVoice?.();
        playChime();
        opts?.onStart?.();
        this.speakTimer = setTimeout(() => {
          void finishAfterAudioStops();
        }, 750);
        return;
      }

      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        void finishAfterAudioStops();
      };

      const utter = new SpeechSynthesisUtterance(text);
      // Retain strong reference so Chromium does not GC utterance before onend fires
      this.activeUtterance = utter;
      utter.lang = BCP47_LANG[lang];
      if (chosenVoice) utter.voice = chosenVoice;
      utter.rate = 1.0;
      utter.pitch = 1;
      utter.onstart = () => opts?.onStart?.();
      utter.onend = done;
      utter.onerror = () => {
        playChime();
        done();
      };

      const wordCount = Math.max(4, text.split(/\s+/).length);
      const maxWaitMs = Math.max(8000, Math.min(20000, wordCount * 1100));
      this.speakTimer = setTimeout(done, maxWaitMs);

      opts?.onStart?.();
      try {
        synth.resume();
        synth.speak(utter);
      } catch {
        playChime();
        done();
      }
    });
  }

  private stopSpeechOnly(): void {
    if (this.speakTimer) {
      clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }
    if (this.activeUtterance) {
      this.activeUtterance.onend = null;
      this.activeUtterance.onerror = null;
      this.activeUtterance = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  listen(
    lang: LanguageCode,
    callbacks: {
      onStart?: () => void;
      onInterim?: (text: string) => void;
      onResult: (text: string, confidence: number) => void;
      onError: (code: SttErrorCode) => void;
    },
    noInputTimeoutMs = 3800,
    context: SpeechContext = 'issue',
  ): void {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      callbacks.onError('not-supported');
      return;
    }

    if (this.activeRec) {
      try {
        this.activeRec.abort();
      } catch {
        // ignore
      }
      this.activeRec = null;
    }
    this.clearListenTimers();
    const myGen = this.generation;

    const beginRecognition = () => {
      if (myGen !== this.generation) return;

      const rec = new Ctor();
      rec.lang = BCP47_LANG[lang];
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 5;

      let settled = false;
      let sawSpeech = false;
      let latestTranscript = '';
      let latestConfidence = 1;

      const succeed = (txt: string, conf: number) => {
        if (settled) return;
        settled = true;
        this.clearListenTimers();
        this.activeRec = null;
        callbacks.onResult(txt.trim(), conf);
      };

      const fail = (code: SttErrorCode) => {
        if (settled) return;
        settled = true;
        this.clearListenTimers();
        this.activeRec = null;
        callbacks.onError(code);
      };

      this.noInputTimer = setTimeout(() => {
        if (!settled && !sawSpeech && !latestTranscript) {
          try {
            rec.stop();
          } catch {
            // ignore
          }
          fail('no-speech');
        }
      }, noInputTimeoutMs);

      const schedulePostSpeechFinalize = () => {
        if (this.postSpeechTimer) clearTimeout(this.postSpeechTimer);
        this.postSpeechTimer = setTimeout(() => {
          if (!settled && latestTranscript.trim()) {
            try {
              rec.stop();
            } catch {
              // ignore
            }
            succeed(latestTranscript, latestConfidence);
          }
        }, 2200);
      };

      rec.onstart = () => {
        callbacks.onStart?.();
      };

      rec.onspeechstart = () => {
        sawSpeech = true;
        if (this.noInputTimer) {
          clearTimeout(this.noInputTimer);
          this.noInputTimer = null;
        }
      };

      rec.onspeechend = () => {
        try {
          rec.stop();
        } catch {
          // ignore
        }
      };

      rec.onresult = (event) => {
        sawSpeech = true;
        if (this.noInputTimer) {
          clearTimeout(this.noInputTimer);
          this.noInputTimer = null;
        }

        const lastIdx = event.results.length - 1;
        const altBucket: Array<{ transcript: string; confidence: number }> = [];
        let prefix = '';
        for (let i = 0; i < lastIdx; i++) {
          prefix += `${event.results[i][0]?.transcript || ''} `;
        }

        const lastResult = event.results[lastIdx];
        for (let j = 0; j < lastResult.length; j++) {
          const alt = lastResult[j];
          if (!alt?.transcript) continue;
          altBucket.push({
            transcript: `${prefix}${alt.transcript}`.trim(),
            confidence: alt.confidence || 0,
          });
        }
        if (altBucket.length === 0 && prefix.trim()) {
          altBucket.push({ transcript: prefix.trim(), confidence: 1 });
        }

        const best = pickBestAlternative(altBucket, context);
        if (best.transcript) {
          latestTranscript = best.transcript;
          latestConfidence = best.confidence;
          callbacks.onInterim?.(latestTranscript);
          schedulePostSpeechFinalize();
        }

        if (lastResult.isFinal && best.transcript) {
          succeed(best.transcript, best.confidence);
        }
      };

      rec.onerror = (ev) => {
        if (latestTranscript.trim()) {
          succeed(latestTranscript, latestConfidence);
          return;
        }
        const code = ev.error || 'unknown';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          fail('not-allowed');
        } else if (code === 'no-speech') {
          fail('no-speech');
        } else if (code === 'network') {
          fail('network');
        } else if (code === 'aborted') {
          fail('aborted');
        } else {
          fail('unknown');
        }
      };

      rec.onend = () => {
        this.clearListenTimers();
        this.activeRec = null;
        if (!settled) {
          if (latestTranscript.trim()) {
            succeed(latestTranscript, latestConfidence);
          } else {
            fail('no-speech');
          }
        }
      };

      this.activeRec = rec;
      try {
        rec.start();
      } catch {
        fail('unknown');
      }
    };

    // Never open microphone while TTS is still speaking
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    if (synth && (synth.speaking || synth.pending)) {
      void this.waitForSpeechQuiet(500, myGen).then(beginRecognition);
    } else {
      beginRecognition();
    }
  }
}
