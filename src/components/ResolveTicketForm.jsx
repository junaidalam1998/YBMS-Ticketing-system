import React from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';

export default function ResolveTicketForm({
  ticket,
  resolutionSummary,
  resolving,
  onChange,
  onSubmit,
}) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            {ticket.status === 'Resolved' ? 'Update Resolution Summary' : 'Mark as Resolved'}
          </h2>
          <p className="text-xs text-slate-500">
            Record root cause and fix details so staff can reference this later.
          </p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        <div>
          <label htmlFor="resolution_summary" className="block text-sm font-medium text-slate-700 mb-1">
            Resolution Summary <span className="text-red-500">*</span>
          </label>
          <textarea
            id="resolution_summary"
            name="resolution_summary"
            rows={3}
            required
            disabled={resolving}
            value={resolutionSummary}
            onChange={(event) => onChange(event.target.value)}
            placeholder="e.g. Replaced burnt contactor switch on Pump #2 and tested water pressure."
            className="block w-full rounded-lg border border-slate-300 bg-white p-3 text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={resolving || !resolutionSummary.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {resolving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {resolving
              ? 'Saving...'
              : ticket.status === 'Resolved'
                ? 'Save Resolution Note'
                : 'Mark as Resolved'}
          </button>
        </div>
      </form>
    </section>
  );
}
