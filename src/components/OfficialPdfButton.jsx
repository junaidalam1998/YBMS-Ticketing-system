import React, { useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { exportIncidentPdf } from '../lib/exportIncidentPdf';
import { staffLabel } from './AssignStaff';

export default function OfficialPdfButton({
  ticket,
  updates,
  orgId,
  actorEmail,
  companyName,
  staff,
  onExported,
}) {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);

  const handleExport = async () => {
    if (!ticket?.id) return;
    setExporting(true);
    setError(null);

    try {
      const { data: auditLogs, error: auditQueryError } = await supabase
        .from('audit_logs')
        .select('id, actor_email, action, details, created_at')
        .eq('ticket_id', ticket.id)
        .order('created_at', { ascending: true });

      if (auditQueryError) {
        throw new Error(auditQueryError.message || 'Could not load the paper trail.');
      }

      const assignee = staff.find((person) => person.id === ticket.assigned_to);

      await exportIncidentPdf({
        organizationName: companyName,
        ticket,
        updates,
        auditLogs: auditLogs || [],
        assigneeName: assignee ? staffLabel(assignee) : ticket.assigned_to,
      });

      const { error: auditError } = await supabase.from('audit_logs').insert([
        {
          org_id: orgId,
          ticket_id: ticket.id,
          actor_email: actorEmail || 'Staff',
          action: 'dossier_exported',
          details: {
            ticket_id: ticket.id,
            filename: `YBMS-Incident-Ticket-${ticket.id}.pdf`,
          },
        },
      ]);

      if (auditError) {
        setError(auditError.message || 'PDF saved, but the export event could not be recorded.');
      } else {
        onExported?.();
      }
    } catch (err) {
      setError(err?.message || 'Could not save the official PDF.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleExport}
        disabled={exporting}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 shadow-2xs hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {exporting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <FileDown className="h-4 w-4 text-slate-600" />
        )}
        {exporting ? 'Preparing PDF...' : 'Print / Save Official PDF'}
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
