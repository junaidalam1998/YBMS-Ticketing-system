import { useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';

export function useOfficeSync({ orgId, onTicketsChange, onTimelineChange }) {
  const ticketsRef = useRef(onTicketsChange);
  const timelineRef = useRef(onTimelineChange);

  ticketsRef.current = onTicketsChange;
  timelineRef.current = onTimelineChange;

  useEffect(() => {
    if (!orgId) return undefined;

    const channel = supabase
      .channel(`office-sync-${orgId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tickets',
          filter: `org_id=eq.${orgId}`,
        },
        () => {
          ticketsRef.current?.();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ticket_updates',
        },
        (payload) => {
          const ticketId = payload.new?.ticket_id ?? payload.old?.ticket_id;
          if (ticketId != null) {
            timelineRef.current?.(ticketId);
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          ticketsRef.current?.();
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orgId]);
}
