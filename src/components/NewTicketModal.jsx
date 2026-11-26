import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import {
  X,
  AlertTriangle,
  Loader2,
  MapPin,
  Building2,
  FileText,
  Camera,
} from 'lucide-react';

function buildUniquePhotoPath(file) {
  const extFromName = file?.name?.split('.').pop()?.toLowerCase() || '';
  const extFromType = file?.type?.split('/').pop()?.toLowerCase() || 'jpg';
  const ext = (extFromName || extFromType).replace(/[^a-z0-9]/g, '') || 'jpg';
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `tickets/${Date.now()}-${randomPart}.${ext}`;
}

export default function NewTicketModal({
  isOpen,
  onClose,
  onTicketCreated,
  userFullName,
  userRole,
}) {
  const [siteName, setSiteName] = useState('');
  const [unitZone, setUnitZone] = useState('');
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState('High');
  const [description, setDescription] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const reporterLabel = userFullName
    ? userRole
      ? `${userFullName} (${userRole})`
      : userFullName
    : 'Staff';

  const resetForm = () => {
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

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0] || null;
    setPhotoFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const trimmedSiteName = siteName.trim();
    if (!trimmedSiteName) {
      setError('Please enter a site name.');
      return;
    }

    setSubmitting(true);

    try {
      let photoUrl = null;

      if (photoFile) {
        const filePath = buildUniquePhotoPath(photoFile);
        const { error: uploadError } = await supabase.storage
          .from('incident-photos')
          .upload(filePath, photoFile, {
            contentType: photoFile.type || undefined,
            upsert: false,
          });

        if (uploadError) {
          setError(uploadError.message || 'Could not upload photo proof.');
          return;
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from('incident-photos').getPublicUrl(filePath);

        photoUrl = publicUrl || null;
      }

      const { error: insertError } = await supabase.from('tickets').insert([
        {
          site_name: trimmedSiteName,
          unit_zone: unitZone.trim(),
          title: title.trim(),
          severity,
          description: description.trim(),
          photo_url: photoUrl,
          status: 'Open',
          created_by: reporterLabel,
        },
      ]);

      if (insertError) {
        setError(insertError.message || 'Could not create ticket.');
        return;
      }

      resetForm();
      onTicketCreated?.();
      onClose?.();
    } catch {
      setError('An unexpected error occurred while submitting the ticket.');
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
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50/70">
          <div>
            <h2
              id="new-ticket-modal-title"
              className="text-base sm:text-lg font-bold text-slate-900"
            >
              Log New Incident
            </h2>
            <p className="text-xs text-slate-500">
              Reporting as{' '}
              <span className="font-medium text-slate-700">{reporterLabel}</span>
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700"
            >
              <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Site & Severity Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="site_name"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Site <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Building2 className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  id="site_name"
                  name="site_name"
                  type="text"
                  required
                  disabled={submitting}
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  placeholder="e.g. Gulshan Lakeview Tower"
                  className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="severity"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Severity <span className="text-red-500">*</span>
              </label>
              <select
                id="severity"
                name="severity"
                required
                disabled={submitting}
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-base sm:text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Normal">Normal</option>
              </select>
            </div>
          </div>

          {/* Unit / Zone */}
          <div>
            <label
              htmlFor="unit_zone"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Unit / Zone <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <MapPin className="h-4 w-4 text-slate-400" />
              </div>
              <input
                id="unit_zone"
                name="unit_zone"
                type="text"
                required
                disabled={submitting}
                value={unitZone}
                onChange={(e) => setUnitZone(e.target.value)}
                placeholder="e.g. Lift 1, Generator Room, Flat 3A"
                className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="title"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Incident Title <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <FileText className="h-4 w-4 text-slate-400" />
              </div>
              <input
                id="title"
                name="title"
                type="text"
                required
                disabled={submitting}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Submersible water pump tripped"
                className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Initial Report / Details
            </label>
            <div className="relative">
              <textarea
                id="description"
                name="description"
                rows={3}
                disabled={submitting}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened, noise/error indicators, or immediate safety actions taken..."
                className="block w-full rounded-lg border border-slate-300 bg-white p-3 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
          </div>

          {/* Optional Photo Proof */}
          <div>
            <label
              htmlFor="incident_photo"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Photo Proof <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <div className="flex items-center gap-2">
              <label
                htmlFor="incident_photo"
                className="flex-1 flex items-center gap-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 hover:bg-slate-100/70 px-3.5 py-2.5 text-sm text-slate-700 cursor-pointer transition-colors"
              >
                <Camera className="h-4 w-4 text-slate-500 shrink-0" />
                <span className="truncate">
                  {photoFile ? photoFile.name : 'Capture or choose photo'}
                </span>
              </label>
              {photoFile && !submitting && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoFile(null);
                    setFileInputKey((k) => k + 1);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Remove
                </button>
              )}
            </div>
            <input
              key={fileInputKey}
              id="incident_photo"
              name="incident_photo"
              type="file"
              accept="image/*"
              capture="environment"
              disabled={submitting}
              onChange={handlePhotoChange}
              className="sr-only"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="w-full sm:w-auto rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex justify-center items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {photoFile ? 'Uploading & Saving...' : 'Submitting...'}
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4" />
                  Create Ticket
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}