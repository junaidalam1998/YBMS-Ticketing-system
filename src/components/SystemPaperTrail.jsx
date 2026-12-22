import React, { useEffect, useState } from 'react';
import { Loader2, ScrollText } from 'lucide-react';
import { supabase } from '../supabaseClient';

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

function formatAction(action) {
  if (action === 'ticket_fields_changed') return 'Ticket record changed';
  if (action === 'dossier_exported') return 'Official PDF saved';
  return action || 'System event';
}

function formatDetails(details) {
  const changes = details?.changes;
  if (!changes || typeof changes !== 'object') {
    if (details?.filename) return details.filename;
    return details ? JSON.stringify(details) : 'No field details recorded.';
  }
  return Object.entries(changes)
    .map(([field, value]) => `${field}: ${value?.from ?? '—'} → ${value?.to ?? '—'}`)
    .join(' · ');
}

export default function SystemPaperTrail({ ticketId, refreshKey }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadLogs() {
      if (!ticketId) return;
      setLoading(true);
      setError(null);
      const { data, error: queryError } = await supabase
        .from('audit_logs')
        .select('id, actor_email, action, details, created_at')
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true });

      if (cancelled) return;
      if (queryError) {
        setError(queryError.message || 'Could not load the system paper trail.');
        setLogs([]);
      } else {
        setLogs(data || []);
      }
      setLoading(false);
    }

    loadLogs();
    return () => {
      cancelled = true;
    };
  }, [ticketId, refreshKey]);

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
      <div className="flex items-start gap-2">
        <ScrollText className="h-5 w-5 text-slate-700 shrink-0 mt-0.5" />
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">System Paper Trail</h2>
          <p className="text-xs text-slate-500">
            Permanent chronological log of status, severity, assignment, and resolution changes.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading paper trail...
        </div>
      ) : error ? (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      ) : logs.length === 0 ? (
        <p className="text-sm text-slate-500 italic">No system events recorded for this ticket yet.</p>
      ) : (
        <ol className="relative border-l-2 border-slate-200 ml-2.5 space-y-5">
          {logs.map((entry) => (
            <li key={entry.id} className="pl-5 relative">
              <span
                className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-full bg-slate-900 ring-4 ring-white"
                aria-hidden="true"
              />
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-500 mb-1">
                <span className="font-semibold text-slate-800">{entry.actor_email || 'system'}</span>
                <time dateTime={entry.created_at}>{formatDateTime(entry.created_at)}</time>
              </div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                {formatAction(entry.action)}
              </p>
              <p className="text-sm text-slate-700 whitespace-pre-line bg-slate-50 rounded-lg border border-slate-200/70 p-3">
                {formatDetails(entry.details)}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
