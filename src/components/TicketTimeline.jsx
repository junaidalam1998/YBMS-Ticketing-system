import React from 'react';
import { Loader2, Send } from 'lucide-react';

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

export default function TicketTimeline({
  updates,
  loading,
  error,
  updateText,
  posting,
  authorLabel,
  onChange,
  onSubmit,
}) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base sm:text-lg font-bold text-slate-900">Incident Timeline</h2>
        <span className="text-xs font-medium text-slate-500">
          {updates.length} {updates.length === 1 ? 'update' : 'updates'}
        </span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-8 text-sm text-slate-500 gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading timeline...
        </div>
      ) : error ? (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">{error}</div>
      ) : updates.length === 0 ? (
        <p className="text-sm text-slate-500 italic py-2">
          No timeline updates logged yet. Add the first field update below.
        </p>
      ) : (
        <ol className="relative border-l-2 border-slate-200 ml-2.5 space-y-5">
          {updates.map((item) => (
            <li key={item.id} className="pl-5 relative">
              <span
                className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-full bg-slate-900 ring-4 ring-white"
                aria-hidden="true"
              />
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-500 mb-1">
                <span className="font-semibold text-slate-800">{item.author_email || 'Staff'}</span>
                <time dateTime={item.created_at}>{formatDateTime(item.created_at)}</time>
              </div>
              <p className="text-sm text-slate-700 whitespace-pre-line bg-slate-50 rounded-lg border border-slate-200/70 p-3">
                {item.update_text}
              </p>
            </li>
          ))}
        </ol>
      )}

      <form onSubmit={onSubmit} className="pt-4 border-t border-slate-100 space-y-3">
        <label htmlFor="update_text" className="block text-sm font-medium text-slate-700">
          Post Timeline Update
        </label>
        <textarea
          id="update_text"
          name="update_text"
          rows={2}
          required
          disabled={posting}
          value={updateText}
          onChange={(event) => onChange(event.target.value)}
          placeholder="e.g. Electrician on site, checking main breaker panel..."
          className="block w-full rounded-lg border border-slate-300 bg-white p-3 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-slate-400 truncate">Posting as {authorLabel}</span>
          <button
            type="submit"
            disabled={posting || !updateText.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            {posting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {posting ? 'Posting...' : 'Add Update'}
          </button>
        </div>
      </form>
    </section>
  );
}
