import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { ComplaintCard } from '../components/ComplaintCard';
import { MicButton } from '../components/MicButton';
import { api, type ComplaintItem, type StatusHistoryItem } from '../utils/api';
import { UI_STRINGS, type LanguageCode } from '../utils/i18n';
import { VOICE_PROMPTS } from '../voice/prompts';
import type { VoiceMode } from '../voice/useDialog';
import { detectVoiceSupport, VoiceEngine } from '../voice/VoiceEngine';

interface TrackProps {
  language: LanguageCode;
  initialId?: string;
  citizenPhone?: string;
}

export const Track: React.FC<TrackProps> = ({ language, initialId, citizenPhone }) => {
  const t = UI_STRINGS[language];
  const engineRef = useRef<VoiceEngine | null>(null);
  if (!engineRef.current) engineRef.current = new VoiceEngine();

  const [query, setQuery] = useState(initialId || '');
  const [voiceMode, setVoiceMode] = useState<VoiceMode>('idle');
  const [sttSupported] = useState(() => detectVoiceSupport().stt);
  const [result, setResult] = useState<{
    complaint: ComplaintItem;
    history: StatusHistoryItem[];
    more?: ComplaintItem[];
  } | null>(null);
  const [myComplaints, setMyComplaints] = useState<ComplaintItem[]>([]);
  const [recentList, setRecentList] = useState<ComplaintItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [spokenNotice, setSpokenNotice] = useState<string>(VOICE_PROMPTS.statusAsk(language));

  const activeIdRef = useRef<string | null>(initialId || null);

  const performLookup = useCallback(
    async (raw: string, speakResult: boolean) => {
      const cleaned = raw.trim();
      if (!cleaned) return;
      setVoiceMode('thinking');
      setErrorMsg(null);
      try {
        const res = await api.lookupStatus(cleaned);
        activeIdRef.current = res.complaint.id;
        setResult({
          complaint: res.complaint,
          history: res.history,
          more: res.complaints,
        });
        const spoken = VOICE_PROMPTS.statusFound(language, res.complaint.id, res.complaint.status);
        setSpokenNotice(spoken);
        if (speakResult) {
          setVoiceMode('speaking');
          await engineRef.current!.speak(spoken, language);
        }
        setVoiceMode('idle');
      } catch {
        setResult(null);
        const notFound = VOICE_PROMPTS.statusNotFound(language);
        setErrorMsg(notFound);
        setSpokenNotice(notFound);
        if (speakResult) {
          setVoiceMode('speaking');
          await engineRef.current!.speak(notFound, language);
        }
        setVoiceMode('idle');
      }
    },
    [language],
  );

  const refreshLists = useCallback(async () => {
    try {
      const allRes = await api.listComplaints();
      setRecentList(allRes.complaints.slice(0, 8));

      if (citizenPhone && citizenPhone.length === 10) {
        const mineRes = await api.listComplaints({ phone: citizenPhone });
        setMyComplaints(mineRes.complaints);
      } else {
        setMyComplaints([]);
      }

      if (activeIdRef.current) {
        const latest = await api.getComplaint(activeIdRef.current);
        setResult((prev) =>
          prev
            ? { ...prev, complaint: latest.complaint, history: latest.history }
            : { complaint: latest.complaint, history: latest.history },
        );
      }
    } catch {
      // ignore poll failure
    }
  }, [citizenPhone]);

  useEffect(() => {
    refreshLists();
    const id = setInterval(refreshLists, 5000);
    return () => clearInterval(id);
  }, [refreshLists]);

  useEffect(() => {
    if (initialId) {
      setQuery(initialId);
      performLookup(initialId, false);
    }
  }, [initialId, performLookup]);

  useEffect(() => {
    return () => engineRef.current?.stop();
  }, []);

  const handleVoiceCheck = async () => {
    if (voiceMode === 'listening') {
      engineRef.current?.finishListening();
      return;
    }

    const askPrompt = VOICE_PROMPTS.statusAsk(language);
    setSpokenNotice(askPrompt);
    setVoiceMode('speaking');
    await engineRef.current!.speak(askPrompt, language);

    if (!sttSupported) {
      setVoiceMode('idle');
      return;
    }

    engineRef.current!.listen(
      language,
      {
        onStart: () => setVoiceMode('listening'),
        onInterim: (txt) => setQuery(txt),
        onResult: (txt) => {
          setQuery(txt);
          performLookup(txt, true);
        },
        onError: () => {
          setVoiceMode('idle');
          setErrorMsg(VOICE_PROMPTS.errNoSpeechFallback(language));
        },
      },
      3800,
      'digits',
    );
  };

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto w-full pb-10 animate-slide-up">
      <section className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center text-center gap-4 shadow-sm">
        <div className="w-full flex justify-between items-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Live Status Sync</span>
          </span>
          <button
            type="button"
            onClick={refreshLists}
            className="min-h-[34px] px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} />
            <span>Refresh</span>
          </button>
        </div>

        <p className="text-lg font-semibold text-slate-900 m-0">{spokenNotice}</p>

        {sttSupported && (
          <MicButton
            mode={voiceMode}
            language={language}
            onClick={handleVoiceCheck}
            label={voiceMode === 'idle' ? t.checkStatusByVoice : undefined}
          />
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            performLookup(query, true);
          }}
          className="flex gap-2 w-full mt-1"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:border-indigo-700 outline-none"
          />
          <button
            type="submit"
            className="min-h-[48px] min-w-[48px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center justify-center cursor-pointer"
          >
            <Search size={18} />
          </button>
        </form>
      </section>

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 text-sm font-medium text-rose-800">
          {errorMsg}
        </div>
      )}

      {result && <ComplaintCard complaint={result.complaint} history={result.history} language={language} />}

      {result?.more && result.more.length > 1 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 m-0">
            Other complaints from this mobile
          </h3>
          {result.more.slice(1).map((c) => (
            <ComplaintCard key={c.id} complaint={c} language={language} />
          ))}
        </section>
      )}

      {myComplaints.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 m-0">
              My Submitted Grievances (+91 {citizenPhone})
            </h3>
            <span className="text-xs font-semibold text-indigo-700">
              {myComplaints.length} total
            </span>
          </div>
          <div className="flex flex-col gap-3">
            {myComplaints.map((c) => (
              <div
                key={c.id}
                onClick={() => {
                  setQuery(c.id);
                  performLookup(c.id, true);
                }}
                className="cursor-pointer"
              >
                <ComplaintCard complaint={c} language={language} />
              </div>
            ))}
          </div>
        </section>
      )}

      {recentList.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 m-0">
            Public Registry (Tap ID to check)
          </h3>
          <div className="flex flex-wrap gap-2">
            {recentList.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setQuery(item.id);
                  performLookup(item.id, true);
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-indigo-700 hover:text-white border border-slate-200 text-slate-800 font-semibold text-xs cursor-pointer transition-colors"
              >
                <span className="tabular-nums font-bold">{item.id}</span> · {t.categories[item.category]} ·{' '}
                {t.statuses[item.status]}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
