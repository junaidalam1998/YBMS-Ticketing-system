import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from './supabaseClient';
import Login from './components/Login';
import ProfileSetup from './components/ProfileSetup';
import NewTicketModal from './components/NewTicketModal';
import TicketDetail from './components/TicketDetail';
import {
  ShieldAlert,
  Plus,
  LogOut,
  Search,
  MapPin,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ChevronRight,
  X,
} from 'lucide-react';

const SEVERITY_ORDER = {
  Critical: 0,
  High: 1,
  Normal: 2,
};

const SEVERITY_BADGE = {
  Critical: 'bg-red-100 text-red-800 border-red-200',
  High: 'bg-amber-100 text-amber-800 border-amber-200',
  Normal: 'bg-sky-100 text-sky-800 border-sky-200',
};

const STATUS_BADGE = {
  Open: 'bg-rose-50 text-rose-700 border-rose-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

function formatTimeAgo(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [ticketsError, setTicketsError] = useState(null);

  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'resolved'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);

  const fetchProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      return;
    }

    setProfileLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, role')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('Failed to load profile:', error.message);
        setProfile(null);
      } else {
        setProfile(data || null);
      }
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      if (!mounted) return;
      setSession(currentSession);
      setAuthLoading(false);
      if (currentSession?.user?.id) {
        fetchProfile(currentSession.user.id);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setAuthLoading(false);
      if (!nextSession?.user) {
        setSelectedTicketId(null);
        setTickets([]);
        setProfile(null);
      } else {
        fetchProfile(nextSession.user.id);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const fetchTickets = useCallback(async () => {
    if (!session?.user || !profile?.full_name || !profile?.role) return;
    setLoadingTickets(true);
    setTicketsError(null);

    try {
      const { data, error } = await supabase
        .from('tickets')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        setTicketsError(error.message || 'Failed to load incidents.');
      } else {
        setTickets(data || []);
      }
    } catch {
      setTicketsError('Network error while loading incidents.');
    } finally {
      setLoadingTickets(false);
    }
  }, [session?.user, profile?.full_name, profile?.role]);

  useEffect(() => {
    if (session?.user && profile?.full_name && profile?.role) {
      fetchTickets();
    }
  }, [session?.user, profile?.full_name, profile?.role, fetchTickets]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const selectedTicket = useMemo(() => {
    if (selectedTicketId === null) return null;
    return tickets.find((t) => t.id === selectedTicketId) || null;
  }, [tickets, selectedTicketId]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const byTab = tickets.filter((ticket) =>
      activeTab === 'active'
        ? ticket.status !== 'Resolved'
        : ticket.status === 'Resolved'
    );

    const searched = q
      ? byTab.filter((ticket) => {
          const siteName = (ticket.site_name || '').toLowerCase();
          const unitZone = (ticket.unit_zone || '').toLowerCase();
          const title = (ticket.title || '').toLowerCase();
          const idMatch = String(ticket.id || '').includes(q.replace(/^#/, ''));
          return (
            title.includes(q) ||
            unitZone.includes(q) ||
            siteName.includes(q) ||
            idMatch
          );
        })
      : byTab;

    if (activeTab === 'active') {
      return [...searched].sort((a, b) => {
        const sevA = SEVERITY_ORDER[a.severity] ?? 99;
        const sevB = SEVERITY_ORDER[b.severity] ?? 99;
        if (sevA !== sevB) return sevA - sevB;
        return new Date(b.created_at) - new Date(a.created_at);
      });
    }

    return searched;
  }, [tickets, activeTab, searchQuery]);

  const activeCount = useMemo(
    () => tickets.filter((t) => t.status !== 'Resolved').length,
    [tickets]
  );

  const resolvedCount = useMemo(
    () => tickets.filter((t) => t.status === 'Resolved').length,
    [tickets]
  );

  if (authLoading || (session?.user && profileLoading)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-slate-900" />
          Checking session...
        </div>
      </div>
    );
  }

  if (!session?.user) {
    return <Login />;
  }

  if (!profile?.full_name || !profile?.role) {
    return (
      <ProfileSetup
        user={session.user}
        onProfileSaved={(savedProfile) => setProfile(savedProfile)}
      />
    );
  }

  const userFullName = profile.full_name;
  const userRole = profile.role;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Header */}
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
              <p className="hidden sm:block text-xs text-slate-400 mt-1 truncate">
                {userFullName} · {userRole}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsNewModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-950 shadow-sm hover:bg-amber-300 transition-colors"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>+ Log Crisis</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6">
        {selectedTicket ? (
          <div className="space-y-4">
            {/* Detail Header */}
            <div className="bg-white rounded-2xl border border-slate-200 px-5 py-4 shadow-2xs flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="font-semibold text-slate-900">
                  {selectedTicket.site_name || 'Unassigned Site'}
                </span>
                {selectedTicket.unit_zone && (
                  <span className="text-slate-500">
                    / {selectedTicket.unit_zone}
                  </span>
                )}
              </div>
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-700">
                #{selectedTicket.id}
              </span>
            </div>

            <TicketDetail
              ticket={selectedTicket}
              onBack={() => setSelectedTicketId(null)}
              onUpdate={fetchTickets}
              userFullName={userFullName}
              userRole={userRole}
            />
          </div>
        ) : (
          <div className="space-y-5">
            {/* Tabs & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              {/* Tabs */}
              <div
                role="tablist"
                aria-label="Incident feed views"
                className="inline-grid grid-cols-2 rounded-xl bg-slate-200/80 p-1 w-full sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'active'}
                  onClick={() => setActiveTab('active')}
                  className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all ${
                    activeTab === 'active'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                  <span>Active Crises</span>
                  <span className="ml-0.5 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">
                    {activeCount}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'resolved'}
                  onClick={() => setActiveTab('resolved')}
                  className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all ${
                    activeTab === 'resolved'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Resolved Archive</span>
                  <span className="ml-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">
                    {resolvedCount}
                  </span>
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-80">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Search className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, unit/zone, or site..."
                  aria-label="Search incidents by title, unit/zone, or site name"
                  className="block w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-9 text-base sm:text-sm text-slate-900 placeholder-slate-400 shadow-2xs focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Error Banner */}
            {ticketsError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700"
              >
                <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>{ticketsError}</span>
              </div>
            )}

            {/* Ticket Feed */}
            {loadingTickets && tickets.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 py-14 flex flex-col items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin text-slate-700" />
                <span>Loading incident feed...</span>
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-800">
                  {searchQuery
                    ? 'No matching incidents found'
                    : activeTab === 'active'
                    ? 'No active crises right now'
                    : 'No resolved incidents in archive yet'}
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {searchQuery
                    ? 'Try clearing or adjusting your search term to find other sites, units, or titles.'
                    : activeTab === 'active'
                    ? 'All reported issues are currently resolved or no incidents have been logged.'
                    : 'Resolved tickets with their final root-cause notes will appear here.'}
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {filteredTickets.map((ticket) => {
                  const siteName = ticket.site_name || 'Unassigned Site';
                  const sevClass =
                    SEVERITY_BADGE[ticket.severity] ||
                    'bg-slate-100 text-slate-800 border-slate-200';
                  const statClass =
                    STATUS_BADGE[ticket.status] ||
                    'bg-slate-100 text-slate-700 border-slate-200';

                  return (
                    <li key={ticket.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedTicketId(ticket.id)}
                        className="w-full text-left bg-white hover:bg-slate-50/90 rounded-2xl border border-slate-200 hover:border-slate-300 p-4 sm:p-5 shadow-2xs transition-all group"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-2 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                #{ticket.id}
                              </span>
                              <span
                                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${sevClass}`}
                              >
                                {ticket.severity}
                              </span>
                              <span
                                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${statClass}`}
                              >
                                {ticket.status}
                              </span>
                              {ticket.created_at && (
                                <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                                  <Clock className="h-3.5 w-3.5" />
                                  {formatTimeAgo(ticket.created_at)}
                                </span>
                              )}
                            </div>

                            <h2 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-slate-700 truncate">
                              {ticket.title}
                            </h2>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600">
                              <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                                <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                {siteName}
                              </span>
                              {ticket.unit_zone && (
                                <span className="text-slate-500">
                                  {ticket.unit_zone}
                                </span>
                              )}
                            </div>

                            {activeTab === 'resolved' &&
                              ticket.resolution_summary && (
                                <p className="text-xs text-emerald-800 bg-emerald-50/80 border border-emerald-200/80 rounded-lg px-3 py-2 line-clamp-2">
                                  <span className="font-semibold">Fix: </span>
                                  {ticket.resolution_summary}
                                </p>
                              )}
                          </div>

                          <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </main>

      {/* New Crisis Modal */}
      <NewTicketModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onTicketCreated={() => {
          setActiveTab('active');
          fetchTickets();
        }}
        userFullName={userFullName}
        userRole={userRole}
      />
    </div>
  );
}