import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

export function useStaffSession() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const fetchProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      return;
    }
    setProfileLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, role, org_id')
        .eq('id', userId)
        .maybeSingle();
      if (error) console.error('Failed to load profile:', error.message);
      else setProfile(data || null);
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
      if (currentSession?.user?.id) fetchProfile(currentSession.user.id);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setAuthLoading(false);
      if (!nextSession?.user) setProfile(null);
      else fetchProfile(nextSession.user.id);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  return {
    session,
    authLoading,
    profile,
    profileLoading,
    setProfile,
  };
}
