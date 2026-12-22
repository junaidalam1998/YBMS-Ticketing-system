import React from 'react';
import { LogOut, Plus, ShieldAlert } from 'lucide-react';

export default function AppHeader({
  companyName,
  userFullName,
  userRole,
  onLogCrisis,
  onLogout,
}) {
  return (
    <header className="sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-800 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-lg bg-amber-400/15 border border-amber-400/30 flex items-center justify-center shrink-0">
            <ShieldAlert className="h-5 w-5 text-amber-400" />
          </div>
          <div className="truncate">
            <h1 className="text-base sm:text-lg font-bold tracking-tight leading-none truncate">
              YBMS Incident Log
            </h1>
            <p className="text-xs mt-1 truncate">
              <span className="text-amber-200/90">{companyName || 'Company'}</span>
              <span className="hidden sm:inline text-slate-400">
                {' '}
                · {userFullName} · {userRole}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLogCrisis}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-950 shadow-sm hover:bg-amber-300 transition-colors"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>+ Log Crisis</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
