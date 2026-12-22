import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { createIncident } from '../lib/createIncident';
import NewTicketForm from './NewTicketForm';
import { X } from 'lucide-react';

export default function NewTicketModal({
  isOpen,
  onClose,
  onTicketCreated,
  userFullName,
  userRole,
  orgId,
}) {
  const [sites, setSites] = useState([]);
  const [siteId, setSiteId] = useState('');
  const [siteName, setSiteName] = useState('');
  const [unitZone, setUnitZone] = useState('');
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState('High');
  const [description, setDescription] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelled = false;
    supabase
      .from('sites')
      .select('id, name')
      .order('name', { ascending: true })
      .then(({ data }) => {
        if (!cancelled) setSites(data || []);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const reporterLabel = userFullName
    ? userRole
      ? `${userFullName} (${userRole})`
      : userFullName
    : 'Staff';

  const resetForm = () => {
    setSiteId('');
    setSiteName('');
    setUnitZone('');
    setTitle('');
    setSeverity('High');
    setDescription('');
    setPhotoFile(null);
    setFileInputKey((k) => k + 1);
    setError(null);
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose?.();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await createIncident({
        orgId,
        sites,
        siteId,
        siteName,
        unitZone,
        title,
        severity,
        description,
        photoFile,
        reporterLabel,
      });
      resetForm();
      onTicketCreated?.();
      onClose?.();
    } catch (err) {
      setError(err?.message || 'An unexpected error occurred while submitting the ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-[1px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-ticket-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50/70">
          <div>
            <h2 id="new-ticket-modal-title" className="text-base sm:text-lg font-bold text-slate-900">
              Log New Incident
            </h2>
            <p className="text-xs text-slate-500">
              Reporting as <span className="font-medium text-slate-700">{reporterLabel}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-50 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <NewTicketForm
          sites={sites}
          siteId={siteId}
          siteName={siteName}
          unitZone={unitZone}
          title={title}
          severity={severity}
          description={description}
          photoFile={photoFile}
          fileInputKey={fileInputKey}
          submitting={submitting}
          error={error}
          onSiteId={setSiteId}
          onSiteName={setSiteName}
          onUnitZone={setUnitZone}
          onTitle={setTitle}
          onSeverity={setSeverity}
          onDescription={setDescription}
          onPhotoChange={(event) => setPhotoFile(event.target.files?.[0] || null)}
          onClearPhoto={() => {
            setPhotoFile(null);
            setFileInputKey((key) => key + 1);
          }}
          onClose={handleClose}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}
