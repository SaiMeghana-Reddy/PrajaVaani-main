import React from 'react';
import { Building2, Clock, MapPin, ShieldAlert, Users } from 'lucide-react';
import type { ComplaintItem, StatusHistoryItem } from '../utils/api';
import type { ComplaintStatus, LanguageCode } from '../utils/i18n';
import { UI_STRINGS } from '../utils/i18n';

interface ComplaintCardProps {
  complaint: ComplaintItem;
  history?: StatusHistoryItem[];
  language: LanguageCode;
}

const STATUS_BADGE: Record<ComplaintStatus, string> = {
  Submitted: 'bg-slate-100 text-slate-700 border-slate-200',
  'Under Review': 'bg-amber-50 text-amber-800 border-amber-200',
  'In Progress': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

const STEPS: ComplaintStatus[] = ['Submitted', 'Under Review', 'In Progress', 'Resolved'];

export const ComplaintCard: React.FC<ComplaintCardProps> = ({ complaint, history, language }) => {
  const t = UI_STRINGS[language];
  const stepIdx = Math.max(0, STEPS.indexOf(complaint.status));
  const severityLabel =
    complaint.severity >= 5
      ? 'Critical'
      : complaint.severity === 4
      ? 'High'
      : complaint.severity === 3
      ? 'Medium'
      : 'Low';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold tabular-nums tracking-wide text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
            {complaint.id}
          </span>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
            {t.categories[complaint.category] || complaint.category}
          </span>
        </div>
        <span
          className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${STATUS_BADGE[complaint.status]}`}
        >
          {t.statuses[complaint.status] || complaint.status}
        </span>
      </div>

      {/* 4-step Status Progress Bar */}
      <div className="grid grid-cols-4 gap-1.5" aria-label="Resolution progress">
        {STEPS.map((s, idx) => (
          <div key={s} className="flex flex-col gap-1">
            <div
              className={`h-1.5 rounded-full transition-colors ${
                idx <= stepIdx
                  ? complaint.status === 'Resolved'
                    ? 'bg-emerald-600'
                    : 'bg-indigo-600'
                  : 'bg-slate-200'
              }`}
            />
            <span
              className={`text-[10px] font-medium truncate ${
                idx === stepIdx ? 'text-slate-900 font-semibold' : 'text-slate-400'
              }`}
            >
              {t.statuses[s]}
            </span>
          </div>
        ))}
      </div>

      <p className="text-base font-medium text-slate-900 m-0 leading-relaxed">{complaint.transcript}</p>

      <div className="grid sm:grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
        <div className="flex items-center gap-1.5">
          <MapPin size={14} className="text-slate-400 shrink-0" />
          <span className="truncate">{complaint.location}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Building2 size={14} className="text-slate-400 shrink-0" />
          <span className="truncate">{complaint.department}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <ShieldAlert size={14} className="text-amber-600 shrink-0" />
          <span>
            {t.severityLabel}: <strong className="text-slate-800">{severityLabel} ({complaint.severity}/5)</strong>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Users size={14} className="text-slate-400 shrink-0" />
          <span>
            {complaint.reportCount} {t.reportsCount}
          </span>
        </div>
      </div>

      {complaint.severityReasons.length > 0 && (
        <p className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 m-0">
          Priority basis: {complaint.severityReasons.join(' · ')}
        </p>
      )}

      {history && history.length > 0 && (
        <div className="border-t border-slate-100 pt-3 flex flex-col gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 m-0 flex items-center gap-1.5">
            <Clock size={13} />
            {t.timelineTitle}
          </h4>
          <ul className="list-none p-0 m-0 flex flex-col gap-2">
            {history.map((item) => (
              <li
                key={item.id}
                className="text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-100 flex flex-col gap-0.5"
              >
                <div className="flex justify-between gap-2 font-semibold text-slate-900">
                  <span>{t.statuses[item.status] || item.status}</span>
                  <span className="text-[11px] font-normal text-slate-400 tabular-nums">
                    {new Date(item.at).toLocaleString()}
                  </span>
                </div>
                {item.note && <p className="text-slate-600 m-0">{item.note}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
