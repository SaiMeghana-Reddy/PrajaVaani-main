import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, ShieldAlert, User, Users } from 'lucide-react';
import { api, type ComplaintItem } from '../utils/api';
import { UI_STRINGS, type ComplaintStatus, type LanguageCode } from '../utils/i18n';

interface AdminProps {
  language: LanguageCode;
  officerEmail?: string;
}

const STATUSES: ComplaintStatus[] = ['Submitted', 'Under Review', 'In Progress', 'Resolved'];

export const Admin: React.FC<AdminProps> = ({ language, officerEmail }) => {
  const t = UI_STRINGS[language];
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listComplaints(statusFilter ? { status: statusFilter } : undefined);
      setComplaints(res.complaints);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (id: string, nextStatus: ComplaintStatus) => {
    setSavingId(id);
    setSavedBanner(null);
    try {
      const note = (draftNotes[id] || '').trim();
      await api.updateStatus(id, nextStatus, note || undefined);
      setDraftNotes((prev) => ({ ...prev, [id]: '' }));
      setSavedBanner(`Updated ${id} to "${nextStatus}" — reflected live on Citizen Tracker.`);
      await load();
    } finally {
      setSavingId(null);
    }
  };

  const totalCount = complaints.length;
  const highPriorityCount = complaints.filter((c) => c.severity >= 4 && c.status !== 'Resolved').length;
  const inProgressCount = complaints.filter((c) => c.status === 'In Progress').length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto w-full pb-12 animate-slide-up">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-[-0.02em] m-0">
            Officer Grievance Queue
          </h1>
          <p className="text-xs text-slate-500 m-0 mt-1">
            Signed in as <strong>{officerEmail || 'officer@ap.gov.in'}</strong> · Sorted by severity &amp; citizen reports
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-white font-semibold text-sm text-slate-800"
          >
            <option value="">{t.allStatuses}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t.statuses[s]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={load}
            className="min-h-[42px] px-3.5 rounded-xl bg-white border border-slate-300 text-slate-700 font-semibold text-sm flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs font-medium text-slate-500">Total Queue</span>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{totalCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs font-medium text-slate-500">High / Critical Open</span>
          <div className="text-2xl font-bold text-rose-600 tabular-nums mt-1">{highPriorityCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs font-medium text-slate-500">In Progress</span>
          <div className="text-2xl font-bold text-indigo-700 tabular-nums mt-1">{inProgressCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs font-medium text-slate-500">Resolved</span>
          <div className="text-2xl font-bold text-emerald-600 tabular-nums mt-1">{resolvedCount}</div>
        </div>
      </div>

      {savedBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 size={17} className="text-emerald-600 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {complaints.map((c) => (
          <article
            key={c.id}
            className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold tabular-nums text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                  {c.id}
                </span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                  {t.categories[c.category] || c.category}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                  <ShieldAlert size={13} />
                  {c.severity}/5
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                  <Users size={13} />
                  {c.reportCount}
                </span>
              </div>

              <span className="text-xs font-medium text-slate-500">{c.department}</span>
            </div>

            <p className="text-base font-medium text-slate-900 m-0">{c.transcript}</p>
            <p className="text-xs text-slate-600 m-0 flex flex-wrap items-center gap-3">
              <span>Location: <strong className="text-slate-800">{c.location}</strong></span>
              {(c.citizenName || c.phone) && (
                <span className="inline-flex items-center gap-1">
                  <User size={13} className="text-slate-400" />
                  {c.citizenName || 'Citizen'} {c.phone ? `(${c.phone})` : ''}
                </span>
              )}
            </p>
            {c.severityReasons.length > 0 && (
              <p className="text-xs text-slate-500 bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-lg m-0">
                Priority basis: {c.severityReasons.join(' · ')}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100">
              <input
                type="text"
                value={draftNotes[c.id] || ''}
                onChange={(e) => setDraftNotes((prev) => ({ ...prev, [c.id]: e.target.value }))}
                placeholder={t.statusNotePlaceholder}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 outline-none focus:border-indigo-700"
              />
              <select
                value={c.status}
                disabled={savingId === c.id}
                onChange={(e) => handleStatusChange(c.id, e.target.value as ComplaintStatus)}
                className="min-h-[44px] px-4 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-semibold text-sm cursor-pointer focus:border-indigo-700"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t.statuses[s]}
                  </option>
                ))}
              </select>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
