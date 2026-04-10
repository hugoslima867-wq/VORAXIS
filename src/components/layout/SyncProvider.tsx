'use client';

import { useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useSyncStore } from '@/stores/syncStore';
import { pullFromServer, pushToServer } from '@/lib/sync/syncEngine';

interface SyncProviderProps {
  userId: string;
  children: React.ReactNode;
}

export function SyncProvider({ userId, children }: SyncProviderProps) {
  const { setStatus } = useSyncStore();
  const supabase = createClient();
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!userId) return;

    // Registra o service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(console.error);
    }

    // Atualiza status baseado na conexão
    const updateOnlineStatus = () => {
      if (navigator.onLine) {
        doSync();
      } else {
        setStatus('offline');
      }
    };

    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', () => setStatus('offline'));

    // Sync inicial
    updateOnlineStatus();

    // Sync periódico a cada 30s quando online
    const interval = setInterval(() => {
      if (navigator.onLine) doSync();
    }, 30000);

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', () => setStatus('offline'));
      clearInterval(interval);
    };
  }, [userId]);

  const doSync = async () => {
    setStatus('sincronizando');
    try {
      await pushToServer(userId);
      await pullFromServer(userId);
      setStatus('sincronizado');
    } catch {
      setStatus('erro');
    }
  };

  return <>{children}</>;
}
