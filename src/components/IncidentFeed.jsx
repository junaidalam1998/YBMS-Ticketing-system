import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import TicketCard from './TicketCard';

export default function IncidentFeed({
  tickets,
  filteredTickets,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  loading,
  error,
  staff,
  assignedCount,
  onOpenTicket,
}) {
  const activeCount = tickets.filter((ticket) => ticket.status !== 'Resolved').length;
  const resolvedCount = tickets.filter((ticket) => ticket.status === 'Resolved').length;
  const tabs = [
    { id: 'active', label: 'Active Crises', count: activeCount, icon: AlertTriangle, iconClass: 'text-red-600', countClass: 'bg-red-100 text-red-700' },
    { id: 'assigned', label: 'My Assigned Tickets', count: assignedCount, icon: UserCheck, iconClass: 'text-slate-700', countClass: 'bg-slate-200 text-slate-800' },
    { id: 'resolved', label: 'Resolved Archive', count: resolvedCount, icon: CheckCircle2, iconClass: 'text-emerald-600', countClass: 'bg-emerald-100 text-emerald-700' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div role="tablist" aria-label="Incident feed views" className="inline-grid grid-cols-1 sm:grid-cols-3 rounded-xl bg-slate-200/80 p-1 w-full sm:w-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all ${
                  activeTab === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${tab.iconClass}`} />
                <span>{tab.label}</span>
                <span className={`ml-0.5 rounded-full px-2 py-0.5 text-xs font-bold ${tab.countClass}`}>{tab.count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-80">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-4 w-4 text-slate-400" />
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search title, unit/zone, or site..."
            aria-label="Search incidents by title, unit/zone, or site name"
            className="block w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-9 text-base sm:text-sm text-slate-900 placeholder-slate-400 shadow-2xs focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
          {searchQuery && (
            <button type="button" onClick={() => onSearchChange('')} aria-label="Clear search" className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading && tickets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 py-14 flex flex-col items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-slate-700" />
          <span>Loading incident feed...</span>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-800">
            {searchQuery
              ? 'No matching incidents found'
              : activeTab === 'assigned'
                ? 'No tickets assigned to you'
                : activeTab === 'active'
                  ? 'No active crises right now'
                  : 'No resolved incidents in archive yet'}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {filteredTickets.map((ticket) => (
            <li key={ticket.id}>
              <TicketCard ticket={ticket} staff={staff} onOpen={onOpenTicket} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
