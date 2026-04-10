import { create } from 'zustand';
import { Ficha } from '@/types';
import {
  localGetFichasByUser,
  localUpsertFicha,
  localDeleteFicha,
  localGetFicha,
} from '@/lib/db/indexeddb';
import { createClient } from '@/lib/supabase/client';
import { syncAll } from '@/lib/sync/syncEngine';
import { v4 as uuidv4 } from 'uuid';

interface FichaState {
  fichas: Ficha[];
  currentFicha: Ficha | null;
  loading: boolean;
  loadFichas: (userId: string) => Promise<void>;
  loadFicha: (id: string) => Promise<void>;
  saveFicha: (ficha: Ficha, userId: string) => Promise<void>;
  createFicha: (userId: string) => Promise<Ficha>;
  deleteFicha: (id: string, userId: string) => Promise<void>;
  duplicateFicha: (id: string, userId: string) => Promise<Ficha>;
  setCurrentFicha: (ficha: Ficha | null) => void;
  updateCurrentFicha: (partial: Partial<Ficha>) => void;
}

function fichaDefault(userId: string): Ficha {
  const now = new Date().toISOString();
  return {
    id: uuidv4(),
    user_id: userId,
    nome: 'Nova Ficha',
    idade: null,
    altura: '',
    especie: '',
    organizacao: '',
    pontos_totais: null,
    dimensao: '',
    tipos_poder: [],
    vitais: { vida: { atual: 100, max: 100 } },
    atributos: {},
    pericias: {},
    negacao: { interna: 0, externa: 0, total: 0 },
    tributo: { tipo: 'Interno', nome: '', gatilho: '', descricao: '' },
    creator: { titulo: '', descricao: '', limites: '', custo: '' },
    assimilator: {
      ativo: false,
      titulo: '',
      descricao: '',
      poder_creator_assimilado: '',
      creator_derrotado_nome: '',
    },
    timeline: [],
    created_at: now,
    updated_at: now,
    _dirty: true,
    _local_only: true,
  };
}

export const useFichaStore = create<FichaState>((set, get) => ({
  fichas: [],
  currentFicha: null,
  loading: false,

  loadFichas: async (userId: string) => {
    set({ loading: true });
    const fichas = await localGetFichasByUser(userId);
    set({ fichas, loading: false });
  },

  loadFicha: async (id: string) => {
    const ficha = await localGetFicha(id);
    set({ currentFicha: ficha ?? null });
  },

  saveFicha: async (ficha: Ficha, userId: string) => {
    const now = new Date().toISOString();
    const updated = { ...ficha, updated_at: now, _dirty: true };
    await localUpsertFicha(updated);

    set((state) => ({
      fichas: state.fichas.map((f) => (f.id === updated.id ? updated : f)),
      currentFicha: state.currentFicha?.id === updated.id ? updated : state.currentFicha,
    }));

    if (navigator.onLine) {
      syncAll(userId).catch(console.error);
    }
  },

  createFicha: async (userId: string) => {
    const ficha = fichaDefault(userId);
    await localUpsertFicha(ficha);
    set((state) => ({ fichas: [ficha, ...state.fichas] }));

    if (navigator.onLine) {
      syncAll(userId).catch(console.error);
    }
    return ficha;
  },

  deleteFicha: async (id: string, userId: string) => {
    await localDeleteFicha(id);
    set((state) => ({
      fichas: state.fichas.filter((f) => f.id !== id),
      currentFicha: state.currentFicha?.id === id ? null : state.currentFicha,
    }));

    if (navigator.onLine) {
      syncAll(userId).catch(console.error);
    }
  },

  duplicateFicha: async (id: string, userId: string) => {
    const original = await localGetFicha(id);
    if (!original) throw new Error('Ficha não encontrada');
    const now = new Date().toISOString();
    const copy: Ficha = {
      ...original,
      id: uuidv4(),
      nome: `${original.nome} (cópia)`,
      created_at: now,
      updated_at: now,
      _dirty: true,
      _local_only: true,
    };
    await localUpsertFicha(copy);
    set((state) => ({ fichas: [copy, ...state.fichas] }));
    if (navigator.onLine) syncAll(userId).catch(console.error);
    return copy;
  },

  setCurrentFicha: (ficha) => set({ currentFicha: ficha }),

  updateCurrentFicha: (partial) =>
    set((state) => ({
      currentFicha: state.currentFicha
        ? { ...state.currentFicha, ...partial }
        : null,
    })),
}));
