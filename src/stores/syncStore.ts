import { create } from 'zustand';
import { SyncStatus } from '@/types';

interface SyncState {
  status: SyncStatus;
  lastSync: Date | null;
  setStatus: (status: SyncStatus) => void;
  setLastSync: (date: Date) => void;
}

export const useSyncStore = create<SyncState>((set) => ({
  status: 'offline',
  lastSync: null,
  setStatus: (status) => set({ status }),
  setLastSync: (date) => set({ lastSync: date }),
}));
