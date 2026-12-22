import React from 'react';
import { AlertTriangle, Camera, FileText, Loader2, MapPin } from 'lucide-react';

export default function NewTicketForm({
  sites,
  siteId,
  siteName,
  unitZone,
  title,
  severity,
  description,
  photoFile,
  fileInputKey,
  submitting,
  error,
  onSiteId,
  onSiteName,
  onUnitZone,
  onTitle,
  onSeverity,
  onDescription,
  onPhotoChange,
  onClearPhoto,
  onClose,
  onSubmit,
}) {
  return (
    <form onSubmit={onSubmit} className="p-5 space-y-4 overflow-y-auto">
      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="site_id" className="block text-sm font-medium text-slate-700 mb-1">
            Site <span className="text-red-500">*</span>
          </label>
          <select
            id="site_id"
            value={siteId}
            disabled={submitting}
            onChange={(event) => onSiteId(event.target.value)}
            className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-base sm:text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          >
            <option value="">New site</option>
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.name}
              </option>
            ))}
          </select>
          {!siteId && (
            <input
              id="site_name"
              type="text"
              required
              disabled={submitting}
              value={siteName}
              onChange={(event) => onSiteName(event.target.value)}
              placeholder="e.g. Gulshan Lakeview Tower"
              className="mt-2 block w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          )}
        </div>
        <div>
          <label htmlFor="severity" className="block text-sm font-medium text-slate-700 mb-1">
            Severity <span className="text-red-500">*</span>
          </label>
          <select
            id="severity"
            required
            disabled={submitting}
            value={severity}
            onChange={(event) => onSeverity(event.target.value)}
            className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-base sm:text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          >
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Normal">Normal</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="unit_zone" className="block text-sm font-medium text-slate-700 mb-1">
          Unit / Zone <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            id="unit_zone"
            type="text"
            required
            disabled={submitting}
            value={unitZone}
            onChange={(event) => onUnitZone(event.target.value)}
            placeholder="e.g. Lift 1, Generator Room, Flat 3A"
            className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
        </div>
      </div>

      <div>
        <label htmlFor="title" className="block text-sm font-medium text-slate-700 mb-1">
          Incident Title <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <FileText className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            id="title"
            type="text"
            required
            disabled={submitting}
            value={title}
            onChange={(event) => onTitle(event.target.value)}
            placeholder="e.g. Submersible water pump tripped"
            className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
        </div>
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-slate-700 mb-1">
          Initial Report / Details
        </label>
        <textarea
          id="description"
          rows={3}
          disabled={submitting}
          value={description}
          onChange={(event) => onDescription(event.target.value)}
          placeholder="Describe what happened, noise/error indicators, or immediate safety actions taken..."
          className="block w-full rounded-lg border border-slate-300 bg-white p-3 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
        />
      </div>

      <div>
        <label htmlFor="incident_photo" className="block text-sm font-medium text-slate-700 mb-1">
          Photo Proof <span className="text-slate-400 font-normal">(optional)</span>
        </label>
        <div className="flex items-center gap-2">
          <label htmlFor="incident_photo" className="flex-1 flex items-center gap-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 hover:bg-slate-100/70 px-3.5 py-2.5 text-sm text-slate-700 cursor-pointer transition-colors">
            <Camera className="h-4 w-4 text-slate-500 shrink-0" />
            <span className="truncate">{photoFile ? photoFile.name : 'Capture or choose photo'}</span>
          </label>
          {photoFile && !submitting && (
            <button type="button" onClick={onClearPhoto} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
              Remove
            </button>
          )}
        </div>
        <input
          key={fileInputKey}
          id="incident_photo"
          type="file"
          accept="image/*"
          capture="environment"
          disabled={submitting}
          onChange={onPhotoChange}
          className="sr-only"
        />
      </div>

      <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 border-t border-slate-100">
        <button type="button" onClick={onClose} disabled={submitting} className="w-full sm:w-auto rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors">
          Cancel
        </button>
        <button type="submit" disabled={submitting} className="w-full sm:w-auto inline-flex justify-center items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
          {submitting ? (photoFile ? 'Uploading & Saving...' : 'Submitting...') : 'Create Ticket'}
        </button>
      </div>
    </form>
  );
}
