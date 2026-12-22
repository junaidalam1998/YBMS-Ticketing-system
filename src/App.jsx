import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from './supabaseClient';
import { useOfficeSync } from './lib/useOfficeSync';
import { useStaffSession } from './lib/useStaffSession';
import AppHeader from './components/AppHeader';
import IncidentFeed from './components/IncidentFeed';
import Login from './components/Login';
import NewTicketModal from './components/NewTicketModal';
import ProfileSetup from './components/ProfileSetup';
import TicketDetail from './components/TicketDetail';
import { Loader2, MapPin } from 'lucide-react';

const SEVERITY_ORDER = { Critical: 0, High: 1, Normal: 2 };

export default function App() {
  const { session, authLoading, profile, profileLoading, setProfile } = useStaffSession();
  const [companyName, setCompanyName] = useState('');
  const [staff, setStaff] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [ticketsError, setTicketsError] = useState(null);
  const [activeTab, setActiveTab] = useState('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [timelineRefreshKey, setTimelineRefreshKey] = useState(0);

  const fetchTickets = useCallback(async () => {
    if (!session?.user || !profile?.full_name || !profile?.role) return;
    setLoadingTickets(true);
    setTicketsError(null);
    try {
      const { data, error } = await supabase.from('tickets').select('*').order('created_at', { ascending: false });
      if (error) setTicketsError(error.message || 'Failed to load incidents.');
      else setTickets(data || []);
    } catch {
      setTicketsError('Network error while loading incidents.');
    } finally {
      setLoadingTickets(false);
    }
  }, [session?.user, profile?.full_name, profile?.role]);

  useEffect(() => {
    if (session?.user && profile?.full_name && profile?.role) fetchTickets();
  }, [session?.user, profile?.full_name, profile?.role, fetchTickets]);

  useEffect(() => {
    if (!session?.user) {
      setSelectedTicketId(null);
      setTickets([]);
      setCompanyName('');
      setStaff([]);
    }
  }, [session?.user]);

  useEffect(() => {
    if (!profile?.org_id) {
      setCompanyName('');
      setStaff([]);
      return undefined;
    }
    let cancelled = false;
    Promise.all([
      supabase.from('organizations').select('id, name').eq('id', profile.org_id).maybeSingle(),
      supabase.from('profiles').select('id, full_name, role').eq('org_id', profile.org_id).order('full_name'),
    ]).then(([orgResult, staffResult]) => {
      if (cancelled) return;
      setCompanyName(orgResult.data?.name || '');
      setStaff(staffResult.data || []);
    });
    return () => {
      cancelled = true;
    };
  }, [profile?.org_id]);

  useOfficeSync({
    orgId: profile?.org_id,
    onTicketsChange: fetchTickets,
    onTimelineChange: (ticketId) => {
      if (ticketId === selectedTicketId) setTimelineRefreshKey((value) => value + 1);
    },
  });

  const selectedTicket = useMemo(
    () => (selectedTicketId === null ? null : tickets.find((ticket) => ticket.id === selectedTicketId) || null),
    [tickets, selectedTicketId]
  );

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const byTab = tickets.filter((ticket) => {
      if (activeTab === 'assigned') return ticket.assigned_to === profile?.id;
      if (activeTab === 'resolved') return ticket.status === 'Resolved';
      return ticket.status !== 'Resolved';
    });
    const searched = q
      ? byTab.filter((ticket) => {
          const siteName = (ticket.site_name || '').toLowerCase();
          const unitZone = (ticket.unit_zone || '').toLowerCase();
          const title = (ticket.title || '').toLowerCase();
          return title.includes(q) || unitZone.includes(q) || siteName.includes(q) || String(ticket.id).includes(q.replace(/^#/, ''));
        })
      : byTab;
    if (activeTab !== 'active') return searched;
    return [...searched].sort((a, b) => {
      const sevA = SEVERITY_ORDER[a.severity] ?? 99;
      const sevB = SEVERITY_ORDER[b.severity] ?? 99;
      if (sevA !== sevB) return sevA - sevB;
      return new Date(b.created_at) - new Date(a.created_at);
    });
  }, [tickets, activeTab, searchQuery, profile?.id]);

  const assignedCount = useMemo(
    () => tickets.filter((ticket) => ticket.assigned_to === profile?.id).length,
    [tickets, profile?.id]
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

  if (!session?.user) return <Login />;
  if (!profile?.full_name || !profile?.role) {
    return <ProfileSetup user={session.user} onProfileSaved={setProfile} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <AppHeader
        companyName={companyName}
        userFullName={profile.full_name}
        userRole={profile.role}
        onLogCrisis={() => setIsNewModalOpen(true)}
        onLogout={() => supabase.auth.signOut()}
      />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6">
        {selectedTicket ? (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 px-5 py-4 shadow-2xs flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="font-semibold text-slate-900">{selectedTicket.site_name || 'Unassigned Site'}</span>
                {selectedTicket.unit_zone && <span className="text-slate-500">/ {selectedTicket.unit_zone}</span>}
              </div>
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-700">#{selectedTicket.id}</span>
            </div>
            <TicketDetail
              ticket={selectedTicket}
              onBack={() => setSelectedTicketId(null)}
              onUpdate={fetchTickets}
              userFullName={profile.full_name}
              userRole={profile.role}
              orgId={profile.org_id}
              actorEmail={profile.email || session.user.email}
              companyName={companyName}
              staff={staff}
              timelineRefreshKey={timelineRefreshKey}
            />
          </div>
        ) : (
          <IncidentFeed
            tickets={tickets}
            filteredTickets={filteredTickets}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            loading={loadingTickets}
            error={ticketsError}
            staff={staff}
            assignedCount={assignedCount}
            onOpenTicket={setSelectedTicketId}
          />
        )}
      </main>
      <NewTicketModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onTicketCreated={() => {
          setActiveTab('active');
          fetchTickets();
        }}
        userFullName={profile.full_name}
        userRole={profile.role}
        orgId={profile.org_id}
      />
    </div>
  );
}
