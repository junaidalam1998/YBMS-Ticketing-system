import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import { X, AlertTriangle, Loader2, MapPin, Building2, FileText } from 'lucide-react';

export default function NewTicketModal({ isOpen, onClose, onTicketCreated, userEmail }) {
  const [siteName, setSiteName] = useState('');
  const [unitZone, setUnitZone] = useState('');
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState('High');
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const resetForm = () => {
    setSiteName('');
    setUnitZone('');
    setTitle('');
    setSeverity('High');
    setDescription('');
    setError(null);
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose?.();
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
      const { error: insertError } = await supabase.from('tickets').insert([
        {
          site_name: trimmedSiteName,
          unit_zone: unitZone.trim(),
          title: title.trim(),
          severity,
          description: description.trim(),
          status: 'Open',
          created_by: userEmail || '',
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
              Reporting as <span className="font-medium text-slate-700">{userEmail}</span>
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
                  Submitting...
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