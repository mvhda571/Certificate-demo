import { useEffect, useState } from 'react';
import { useLiveQuery } from '@neon/realtime-react';
import { realtimeClient } from '../realtime/client';
import { fetchSealedQuery } from '../realtime/sealedQuery';
import { useUserStore } from '../store/useUserStore';

const fetchSealedProfile = () => fetchSealedQuery('/api/auth/profile/live');

function LiveProfileSubscription({ userId, sealedQuery }) {
  const setProfileFromUser = useUserStore((state) => state.setProfileFromUser);
  const setRealtimeStatus = useUserStore((state) => state.setRealtimeStatus);
  const { data, status, error } = useLiveQuery(sealedQuery, { refreshQuery: fetchSealedProfile });

  useEffect(() => {
    if (status === 'error') {
      setRealtimeStatus('error');
      console.error('[realtime] Profile subscription failed:', error);
    } else if (status === 'ready') {
      setRealtimeStatus('live');
    } else {
      setRealtimeStatus('connecting');
    }
  }, [data, error, setRealtimeStatus, status]);

  useEffect(() => {
    const user = data?.[0];
    if (user?.id === userId) setProfileFromUser(user);
  }, [data, setProfileFromUser, userId]);

  return null;
}

export function ProfileRealtimeSync() {
  const userId = useUserStore((state) => state.profile.userId);
  const setRealtimeStatus = useUserStore((state) => state.setRealtimeStatus);
  const [pendingQuery, setPendingQuery] = useState(null);

  useEffect(() => {
    let active = true;

    if (!realtimeClient) {
      setRealtimeStatus('disabled');
      return () => { active = false; };
    }
    if (!userId) {
      setRealtimeStatus('idle');
      return () => { active = false; };
    }

    setRealtimeStatus('connecting');
    fetchSealedProfile().then(
      (sealedQuery) => {
        if (active) setPendingQuery({ userId, sealedQuery });
      },
      (error) => {
        if (!active) return;
        setRealtimeStatus('error');
        console.error('[realtime] Could not open profile subscription:', error);
      },
    );

    return () => { active = false; };
  }, [setRealtimeStatus, userId]);

  if (!realtimeClient || !userId || pendingQuery?.userId !== userId) return null;
  return <LiveProfileSubscription key={userId} userId={userId} sealedQuery={pendingQuery.sealedQuery} />;
}
