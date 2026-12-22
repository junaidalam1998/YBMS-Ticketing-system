import React from 'react';
import { ChevronRight, Clock, MapPin } from 'lucide-react';
import { staffLabel } from './AssignStaff';

const SEVERITY_BADGE = {
  Critical: 'bg-red-100 text-red-800 border-red-200',
  High: 'bg-amber-100 text-amber-800 border-amber-200',
  Normal: 'bg-sky-100 text-sky-800 border-sky-200',
};

const STATUS_BADGE = {
  Open: 'bg-rose-50 text-rose-700 border-rose-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

function formatTimeAgo(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function TicketCard({ ticket, staff, onOpen }) {
  const assignee = staff.find((person) => person.id === ticket.assigned_to);

  return (
    <button
      type="button"
      onClick={() => onOpen(ticket.id)}
      className="w-full text-left bg-white hover:bg-slate-50/90 rounded-2xl border border-slate-200 hover:border-slate-300 p-4 sm:p-5 shadow-2xs transition-all group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              #{ticket.id}
            </span>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${SEVERITY_BADGE[ticket.severity] || 'bg-slate-100 text-slate-800 border-slate-200'}`}>
              {ticket.severity}
            </span>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${STATUS_BADGE[ticket.status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
              {ticket.status}
            </span>
            {ticket.created_at && (
              <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                {formatTimeAgo(ticket.created_at)}
              </span>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-slate-700 truncate">
            {ticket.title}
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
              <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              {ticket.site_name || 'Unassigned Site'}
            </span>
            {ticket.unit_zone && <span className="text-slate-500">{ticket.unit_zone}</span>}
            <span className="text-slate-500">
              Assigned: {assignee ? staffLabel(assignee) : ticket.assigned_to || 'Unassigned'}
            </span>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
      </div>
    </button>
  );
}
