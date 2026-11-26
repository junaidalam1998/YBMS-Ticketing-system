import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import {
  ArrowLeft,
  MapPin,
  Clock,
  User,
  Send,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  FileCheck2,
  Image as ImageIcon,
} from 'lucide-react';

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

export default function TicketDetail({
  ticket,
  onBack,
  onUpdate,
  userFullName,
  userRole,
}) {
  const [updates, setUpdates] = useState([]);
  const [loadingUpdates, setLoadingUpdates] = useState(true);
  const [updatesError, setUpdatesError] = useState(null);

  const [updateText, setUpdateText] = useState('');
  const [postingUpdate, setPostingUpdate] = useState(false);

  const [resolutionSummary, setResolutionSummary] = useState(
    ticket?.resolution_summary || ''
  );
  const [resolving, setResolving] = useState(false);

  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  const authorLabel = userFullName
    ? userRole
      ? `${userFullName} (${userRole})`
      : userFullName
    : 'Staff';

  const fetchUpdates = useCallback(async () => {
    if (!ticket?.id) return;
    setLoadingUpdates(true);
    setUpdatesError(null);

    try {
      const { data, error } = await supabase
        .from('ticket_updates')
        .select('id, ticket_id, author_email, update_text, created_at')
        .eq('ticket_id', ticket.id)
        .order('created_at', { ascending: true });

      if (error) {
        setUpdatesError(error.message || 'Failed to load timeline updates.');
      } else {
        setUpdates(data || []);
      }
    } catch {
      setUpdatesError('Network error while loading timeline updates.');
    } finally {
      setLoadingUpdates(false);
    }
  }, [ticket?.id]);

  useEffect(() => {
    setResolutionSummary(ticket?.resolution_summary || '');
    setActionError(null);
    setActionSuccess(null);
    fetchUpdates();
  }, [ticket?.id, ticket?.resolution_summary, fetchUpdates]);

  if (!ticket) return null;

  const siteName = ticket.site_name || 'Unassigned Site';

  const handleAddUpdate = async (e) => {
    e.preventDefault();
    const trimmed = updateText.trim();
    if (!trimmed) return;

    setPostingUpdate(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const { error } = await supabase.from('ticket_updates').insert([
        {
          ticket_id: ticket.id,
          author_email: authorLabel,
          update_text: trimmed,
        },
      ]);

      if (error) {
        setActionError(error.message || 'Could not post timeline update.');
        return;
      }

      setUpdateText('');
      await fetchUpdates();
      onUpdate?.();
    } catch {
      setActionError('An unexpected error occurred while posting the update.');
    } finally {
      setPostingUpdate(false);
    }
  };

  const handleResolveTicket = async (e) => {
    e.preventDefault();
    const trimmedSummary = resolutionSummary.trim();
    if (!trimmedSummary) {
      setActionError('Please enter a resolution summary before marking as resolved.');
      return;
    }

    setResolving(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const { error } = await supabase
        .from('tickets')
        .update({
          status: 'Resolved',
          resolution_summary: trimmedSummary,
        })
        .eq('id', ticket.id);

      if (error) {
        setActionError(error.message || 'Could not mark ticket as resolved.');
        return;
      }

      setActionSuccess('Ticket marked as Resolved and resolution note saved.');
      onUpdate?.();
    } catch {
      setActionError('An unexpected error occurred while resolving the ticket.');
    } finally {
      setResolving(false);
    }
  };

  const severityBadgeClass =
    SEVERITY_STYLES[ticket.severity] ||
    'bg-slate-100 text-slate-800 border-slate-200';
  const statusBadgeClass =
    STATUS_STYLES[ticket.status] ||
    'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-10">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Feed
        </button>

        <span className="font-mono text-sm font-semibold text-slate-500">
          #{ticket.id}
        </span>
      </div>

      {/* Feedback Banners */}
      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700"
        >
          <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      {actionSuccess && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Incident Header Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700">
              #{ticket.id}
            </span>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${severityBadgeClass}`}
            >
              {ticket.severity}
            </span>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${statusBadgeClass}`}
            >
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

        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
          {ticket.title}
        </h1>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600 pt-1 border-t border-slate-100">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
            <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
            {siteName}
            {ticket.unit_zone && (
              <span className="text-slate-500 font-normal">
                — {ticket.unit_zone}
              </span>
            )}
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
            <p className="text-sm text-emerald-950 whitespace-pre-line">
              {ticket.resolution_summary}
            </p>
          </div>
        )}
      </section>

      {/* Chronological Timeline Log */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Incident Timeline
          </h2>
          <span className="text-xs font-medium text-slate-500">
            {updates.length} {updates.length === 1 ? 'update' : 'updates'}
          </span>
        </div>

        {loadingUpdates ? (
          <div className="flex items-center justify-center py-8 text-sm text-slate-500 gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading timeline...
          </div>
        ) : updatesError ? (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
            {updatesError}
          </div>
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
                  <span className="font-semibold text-slate-800">
                    {item.author_email || 'Staff'}
                  </span>
                  <time dateTime={item.created_at}>
                    {formatDateTime(item.created_at)}
                  </time>
                </div>
                <p className="text-sm text-slate-700 whitespace-pre-line bg-slate-50 rounded-lg border border-slate-200/70 p-3">
                  {item.update_text}
                </p>
              </li>
            ))}
          </ol>
        )}

        {/* Add Timeline Note Form */}
        <form
          onSubmit={handleAddUpdate}
          className="pt-4 border-t border-slate-100 space-y-3"
        >
          <label
            htmlFor="update_text"
            className="block text-sm font-medium text-slate-700"
          >
            Post Timeline Update
          </label>
          <textarea
            id="update_text"
            name="update_text"
            rows={2}
            required
            disabled={postingUpdate}
            value={updateText}
            onChange={(e) => setUpdateText(e.target.value)}
            placeholder="e.g. Electrician on site, checking main breaker panel..."
            className="block w-full rounded-lg border border-slate-300 bg-white p-3 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-400 truncate">
              Posting as {authorLabel}
            </span>
            <button
              type="submit"
              disabled={postingUpdate || !updateText.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
            >
              {postingUpdate ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Posting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Add Update
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Mark as Resolved Section */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {ticket.status === 'Resolved'
                ? 'Update Resolution Summary'
                : 'Mark as Resolved'}
            </h2>
            <p className="text-xs text-slate-500">
              Record root cause and fix details so staff can reference this later.
            </p>
          </div>
        </div>

        <form onSubmit={handleResolveTicket} className="space-y-3">
          <div>
            <label
              htmlFor="resolution_summary"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Resolution Summary <span className="text-red-500">*</span>
            </label>
            <textarea
              id="resolution_summary"
              name="resolution_summary"
              rows={3}
              required
              disabled={resolving}
              value={resolutionSummary}
              onChange={(e) => setResolutionSummary(e.target.value)}
              placeholder="e.g. Replaced burnt contactor switch on Pump #2 and tested water pressure across floors 1–10."
              className="block w-full rounded-lg border border-slate-300 bg-white p-3 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={resolving || !resolutionSummary.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {resolving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  {ticket.status === 'Resolved'
                    ? 'Save Resolution Note'
                    : 'Mark as Resolved'}
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}