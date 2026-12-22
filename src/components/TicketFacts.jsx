import React from 'react';
import { Clock, FileCheck2, Image as ImageIcon, MapPin, User } from 'lucide-react';

const SEVERITY_STYLES = {
  Critical: 'bg-red-100 text-red-800 border-red-200',
  High: 'bg-amber-100 text-amber-800 border-amber-200',
  Normal: 'bg-sky-100 text-sky-800 border-sky-200',
};

const STATUS_STYLES = {
  Open: 'bg-rose-50 text-rose-700 border-rose-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

function formatDateTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function TicketFacts({ ticket }) {
  const severityBadgeClass = SEVERITY_STYLES[ticket.severity] || 'bg-slate-100 text-slate-800 border-slate-200';
  const statusBadgeClass = STATUS_STYLES[ticket.status] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700">
            #{ticket.id}
          </span>
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${severityBadgeClass}`}>
            {ticket.severity}
          </span>
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${statusBadgeClass}`}>
            {ticket.status}
          </span>
        </div>
        {ticket.created_at && (
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            {formatDateTime(ticket.created_at)}
          </span>
        )}
      </div>

      <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">{ticket.title}</h1>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600 pt-1 border-t border-slate-100">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
          <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
          {ticket.site_name || 'Unassigned Site'}
          {ticket.unit_zone && <span className="text-slate-500 font-normal">— {ticket.unit_zone}</span>}
        </span>
        {ticket.created_by && (
          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-slate-500">
            <User className="h-4 w-4 text-slate-400 shrink-0" />
            Reported by {ticket.created_by}
          </span>
        )}
      </div>

      {ticket.description && (
        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 text-sm text-slate-700 whitespace-pre-line">
          {ticket.description}
        </div>
      )}

      {ticket.photo_url && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <ImageIcon className="h-3.5 w-3.5 text-slate-400" />
            Attached Photo Proof
          </div>
          <a
            href={ticket.photo_url}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
          >
            <img
              src={ticket.photo_url}
              alt={`Incident photo for ${ticket.title || `ticket #${ticket.id}`}`}
              className="w-full max-h-96 object-cover"
            />
          </a>
        </div>
      )}

      {ticket.status === 'Resolved' && ticket.resolution_summary && (
        <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-800">
            <FileCheck2 className="h-4 w-4 text-emerald-600" />
            Resolution Summary
          </div>
          <p className="text-sm text-emerald-950 whitespace-pre-line">{ticket.resolution_summary}</p>
        </div>
      )}
    </section>
  );
}
