import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import AssignStaff from './AssignStaff';
import OfficialPdfButton from './OfficialPdfButton';
import ResolveTicketForm from './ResolveTicketForm';
import SystemPaperTrail from './SystemPaperTrail';
import TicketFacts from './TicketFacts';
import TicketTimeline from './TicketTimeline';
import { AlertTriangle, ArrowLeft, CheckCircle2 } from 'lucide-react';

export default function TicketDetail({
  ticket,
  onBack,
  onUpdate,
  userFullName,
  userRole,
  orgId,
  actorEmail,
  companyName,
  staff,
  timelineRefreshKey,
}) {
  const [updates, setUpdates] = useState([]);
  const [loadingUpdates, setLoadingUpdates] = useState(true);
  const [updatesError, setUpdatesError] = useState(null);
  const [updateText, setUpdateText] = useState('');
  const [postingUpdate, setPostingUpdate] = useState(false);
  const [resolutionSummary, setResolutionSummary] = useState(ticket?.resolution_summary || '');
  const [resolving, setResolving] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);
  const [auditRefreshKey, setAuditRefreshKey] = useState(0);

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
      if (error) setUpdatesError(error.message || 'Failed to load timeline updates.');
      else setUpdates(data || []);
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
    setAuditRefreshKey((value) => value + 1);
  }, [ticket?.id, ticket?.resolution_summary, ticket?.status, ticket?.assigned_to, ticket?.severity, fetchUpdates, timelineRefreshKey]);

  if (!ticket) return null;

  const handleAddUpdate = async (event) => {
    event.preventDefault();
    const trimmed = updateText.trim();
    if (!trimmed) return;
    setPostingUpdate(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const { error } = await supabase.from('ticket_updates').insert([
        { ticket_id: ticket.id, author_email: authorLabel, update_text: trimmed },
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

  const handleResolveTicket = async (event) => {
    event.preventDefault();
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
        .update({ status: 'Resolved', resolution_summary: trimmedSummary })
        .eq('id', ticket.id);
      if (error) {
        setActionError(error.message || 'Could not mark ticket as resolved.');
        return;
      }
      setActionSuccess('Ticket marked as Resolved and resolution note saved.');
      setAuditRefreshKey((value) => value + 1);
      onUpdate?.();
    } catch {
      setActionError('An unexpected error occurred while resolving the ticket.');
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-10">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Feed
        </button>
        <span className="font-mono text-sm font-semibold text-slate-500">#{ticket.id}</span>
      </div>

      <OfficialPdfButton
        ticket={ticket}
        updates={updates}
        orgId={orgId}
        actorEmail={actorEmail}
        companyName={companyName}
        staff={staff}
        onExported={() => setAuditRefreshKey((value) => value + 1)}
      />

      {actionError && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
          <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}
      {actionSuccess && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{actionSuccess}</span>
        </div>
      )}

      <TicketFacts ticket={ticket} />

      <AssignStaff
        ticket={ticket}
        orgId={orgId}
        onAssigned={() => {
          setAuditRefreshKey((value) => value + 1);
          onUpdate?.();
        }}
      />

      <TicketTimeline
        updates={updates}
        loading={loadingUpdates}
        error={updatesError}
        updateText={updateText}
        posting={postingUpdate}
        authorLabel={authorLabel}
        onChange={setUpdateText}
        onSubmit={handleAddUpdate}
      />

      <ResolveTicketForm
        ticket={ticket}
        resolutionSummary={resolutionSummary}
        resolving={resolving}
        onChange={setResolutionSummary}
        onSubmit={handleResolveTicket}
      />

      <SystemPaperTrail ticketId={ticket.id} refreshKey={auditRefreshKey} />
    </div>
  );
}
