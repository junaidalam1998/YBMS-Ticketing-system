import React, { useState, useMemo } from 'react';
import { Download, Calendar } from 'lucide-react';

function toYearMonth(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function getCurrentYearMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function formatMonthLabel(yearMonth) {
  const [yearStr, monthStr] = yearMonth.split('-');
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  if (!year || monthIdx < 0 || monthIdx > 11) return yearMonth;
  const d = new Date(year, monthIdx, 1);
  return d.toLocaleString([], { month: 'long', year: 'numeric' });
}

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '""';
  const str = String(value).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

function formatTicketDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);
  return date.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ExportReport({ tickets = [] }) {
  const currentYm = useMemo(() => getCurrentYearMonth(), []);
  const [selectedMonth, setSelectedMonth] = useState(currentYm);

  const monthOptions = useMemo(() => {
    const set = new Set([currentYm]);
    for (const t of tickets || []) {
      const ym = toYearMonth(t?.created_at);
      if (ym) set.add(ym);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [tickets, currentYm]);

  const matchingTickets = useMemo(() => {
    return (tickets || []).filter(
      (t) => toYearMonth(t?.created_at) === selectedMonth
    );
  }, [tickets, selectedMonth]);

  const handleExport = () => {
    const headers = [
      'ID',
      'Date',
      'Site',
      'Unit/Zone',
      'Title',
      'Severity',
      'Status',
      'Reported By',
      'Resolution Summary',
    ];

    const rows = matchingTickets.map((ticket) => [
      ticket.id ?? '',
      formatTicketDate(ticket.created_at),
      ticket.site_name ?? '',
      ticket.unit_zone ?? '',
      ticket.title ?? '',
      ticket.severity ?? '',
      ticket.status ?? '',
      ticket.created_by ?? '',
      ticket.resolution_summary ?? '',
    ]);

    const csvLines = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((row) => row.map(escapeCsvCell).join(',')),
    ];

    // UTF-8 BOM ensures Excel opens non-ASCII characters cleanly
    const csvContent = '\uFEFF' + csvLines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `YBMS-Report-${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <div className="relative flex items-center">
        <Calendar className="pointer-events-none h-4 w-4 text-slate-400 absolute left-3" />
        <select
          aria-label="Select report month and year"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs sm:text-sm font-medium text-slate-700 shadow-2xs focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
        >
          {monthOptions.map((ym) => (
            <option key={ym} value={ym}>
              {formatMonthLabel(ym)} ({ym})
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={handleExport}
        disabled={matchingTickets.length === 0}
        title={
          matchingTickets.length === 0
            ? `No tickets found for ${selectedMonth}`
            : `Download ${matchingTickets.length} ticket(s) for ${selectedMonth}`
        }
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 shadow-2xs hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        <Download className="h-4 w-4 text-slate-600 shrink-0" />
        <span>Export CSV Report</span>
      </button>
    </div>
  );
}