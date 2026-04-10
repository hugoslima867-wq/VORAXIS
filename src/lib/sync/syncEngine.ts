import { createClient } from '@/lib/supabase/client';
import {
  localGetDirtyFichas,
  localUpsertFicha,
  localHardDeleteFicha,
  getPendingOps,
  removePendingOp,
  addPendingOp,
} from '@/lib/db/indexeddb';
import { Ficha } from '@/types';
import { useSyncStore } from '@/stores/syncStore';

// Baixa todas as fichas do servidor e salva localmente
export async function pullFromServer(userId: string): Promise<void> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('fichas')
    .select('*')
    .eq('user_id', userId);

  if (error) throw error;

  if (data) {
    for (const row of data) {
      await localUpsertFicha({ ...row, _dirty: false, _local_only: false });
    }
  }
}

// Envia fichas modificadas localmente para o servidor
export async function pushToServer(userId: string): Promise<void> {
  const supabase = createClient();
  const dirty = await localGetDirtyFichas(userId);

  for (const ficha of dirty) {
    const { _dirty, _local_only, ...payload } = ficha;

    if (ficha._deleted) {
      if (!_local_only) {
        const { error } = await supabase
          .from('fichas')
          .delete()
          .eq('id', ficha.id)
          .eq('user_id', userId);
        if (error) throw error;
      }
      await localHardDeleteFicha(ficha.id);
    } else {
      const { error } = await supabase
        .from('fichas')
        .upsert({ ...payload, user_id: userId }, { onConflict: 'id' });
      if (error) throw error;
      await localUpsertFicha({ ...ficha, _dirty: false, _local_only: false });
    }
  }
}

// Sync completo: push primeiro, depois pull
export async function syncAll(userId: string): Promise<void> {
  const { setStatus } = useSyncStore.getState();

  if (!navigator.onLine) {
    setStatus('offline');
    return;
  }

  setStatus('sincronizando');
  try {
    await pushToServer(userId);
    await pullFromServer(userId);
    setStatus('sincronizado');
  } catch (err) {
    console.error('[VORAXIS sync]', err);
    setStatus('erro');
  }
}

// Registra um listener de reconexão para sync automático
export function registerOnlineListener(userId: string): () => void {
  const handler = () => {
    syncAll(userId);
  };
  window.addEventListener('online', handler);
  return () => window.removeEventListener('online', handler);
}
