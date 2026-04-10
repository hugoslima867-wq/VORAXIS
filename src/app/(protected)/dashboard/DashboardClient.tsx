'use client';

import { useEffect, useState } from 'react';
import { useFichaStore } from '@/stores/fichaStore';
import { Ficha } from '@/types';
import { useRouter } from 'next/navigation';
import { Plus, Search, Filter, Loader2, Scroll, ChevronRight, Copy, Trash2, Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { pullFromServer } from '@/lib/sync/syncEngine';

interface DashboardClientProps {
  userId: string;
}

const BADGE_COLORS = {
  Negator: 'badge-negator',
  Creator: 'badge-creator',
  Tributo: 'badge-tributo',
};

export function DashboardClient({ userId }: DashboardClientProps) {
  const router = useRouter();
  const { fichas, loading, loadFichas, createFicha, deleteFicha, duplicateFicha } =
    useFichaStore();
  const [search, setSearch] = useState('');
  const [dimFilter, setDimFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Ficha | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    // Pull do servidor, depois carrega local
    const init = async () => {
      if (navigator.onLine) {
        try { await pullFromServer(userId); } catch {}
      }
      await loadFichas(userId);
    };
    init();
  }, [userId]);

  // Dimensões únicas para o filtro
  const dimensoes = Array.from(new Set(fichas.map((f) => f.dimensao).filter(Boolean)));

  const filtered = fichas.filter((f) => {
    const matchSearch =
      !search ||
      f.nome.toLowerCase().includes(search.toLowerCase()) ||
      f.especie.toLowerCase().includes(search.toLowerCase()) ||
      f.organizacao.toLowerCase().includes(search.toLowerCase());
    const matchDim = !dimFilter || f.dimensao === dimFilter;
    return matchSearch && matchDim;
  });

  const handleCreate = async () => {
    setCreating(true);
    try {
      const ficha = await createFicha(userId);
      router.push(`/ficha/${ficha.id}`);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteFicha(deleteTarget.id, userId);
    setDeleteTarget(null);
  };

  const handleDuplicate = async (id: string) => {
    const copy = await duplicateFicha(id, userId);
    router.push(`/ficha/${copy.id}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-voraxis-text">Minhas Fichas</h1>
          <p className="text-voraxis-muted text-sm mt-0.5">
            {fichas.length} ficha{fichas.length !== 1 ? 's' : ''} criada{fichas.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={handleCreate}
          disabled={creating}
          className="voraxis-btn-primary"
        >
          {creating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
          Nova Ficha
        </button>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-voraxis-muted" />
          <input
            type="text"
            placeholder="Buscar por nome, espécie, organização..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="voraxis-input pl-9"
          />
        </div>

        {dimensoes.length > 0 && (
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-voraxis-muted" />
            <select
              value={dimFilter}
              onChange={(e) => setDimFilter(e.target.value)}
              className="voraxis-input pl-9 pr-8 sm:w-48 appearance-none cursor-pointer"
            >
              <option value="">Todas as dimensões</option>
              {dimensoes.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Lista de fichas */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 text-voraxis-accent animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState onCreate={handleCreate} creating={creating} hasSearch={!!search || !!dimFilter} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ficha) => (
            <FichaCard
              key={ficha.id}
              ficha={ficha}
              onClick={() => router.push(`/ficha/${ficha.id}`)}
              onDuplicate={() => handleDuplicate(ficha.id)}
              onDelete={() => setDeleteTarget(ficha)}
            />
          ))}
        </div>
      )}

      {/* Modal de confirmação de exclusão */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Excluir ficha"
      >
        <div className="p-5 space-y-4">
          <p className="text-sm text-voraxis-muted">
            Tem certeza que deseja excluir a ficha{' '}
            <strong className="text-voraxis-text">"{deleteTarget?.nome}"</strong>?
            Esta ação não pode ser desfeita.
          </p>
          <div className="flex gap-3">
            <button onClick={() => setDeleteTarget(null)} className="voraxis-btn-ghost flex-1 justify-center">
              Cancelar
            </button>
            <button onClick={handleDelete} className="voraxis-btn-danger flex-1 justify-center">
              <Trash2 className="w-4 h-4" />
              Excluir
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function FichaCard({
  ficha,
  onClick,
  onDuplicate,
  onDelete,
}: {
  ficha: Ficha;
  onClick: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={cn(
        'voraxis-card hover:border-voraxis-accent/50 transition-all duration-200 cursor-pointer group',
        'flex flex-col gap-3 relative'
      )}
      onClick={onClick}
    >
      {/* Dirty indicator */}
      {ficha._dirty && (
        <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-yellow-400" title="Pendente de sincronização" />
      )}

      {/* Nome e espécie */}
      <div>
        <h3 className="font-bold text-voraxis-text group-hover:text-voraxis-accent-light transition-colors line-clamp-1">
          {ficha.nome}
        </h3>
        <p className="text-xs text-voraxis-muted mt-0.5">
          {[ficha.especie, ficha.organizacao].filter(Boolean).join(' · ') || 'Sem detalhes'}
        </p>
      </div>

      {/* Tipos de poder */}
      {ficha.tipos_poder.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {ficha.tipos_poder.map((t) => (
            <span
              key={t}
              className={cn('px-2 py-0.5 rounded-md text-xs font-medium', BADGE_COLORS[t])}
            >
              {t}
            </span>
          ))}
        </div>
      )}

      {/* Info */}
      <div className="flex items-center justify-between text-xs text-voraxis-muted">
        <div className="flex gap-3">
          {ficha.dimensao && (
            <span className="flex items-center gap-1">
              <Star className="w-3 h-3" />
              {ficha.dimensao}
            </span>
          )}
          {ficha.pontos_totais !== null && (
            <span>{ficha.pontos_totais} pts</span>
          )}
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => { e.stopPropagation(); onDuplicate(); }}
            className="p-1.5 rounded hover:bg-voraxis-surface2 hover:text-voraxis-text transition-colors"
            title="Duplicar"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="p-1.5 rounded hover:bg-voraxis-red/10 hover:text-voraxis-red transition-colors"
            title="Excluir"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Footer arrow */}
      <div className="flex items-center text-xs text-voraxis-accent opacity-0 group-hover:opacity-100 transition-opacity">
        <Scroll className="w-3.5 h-3.5 mr-1" />
        Abrir ficha
        <ChevronRight className="w-3.5 h-3.5 ml-auto" />
      </div>
    </div>
  );
}

function EmptyState({ onCreate, creating, hasSearch }: { onCreate: () => void; creating: boolean; hasSearch: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-2xl bg-voraxis-surface border border-voraxis-border flex items-center justify-center mb-4">
        <Scroll className="w-8 h-8 text-voraxis-accent/50" />
      </div>
      <h3 className="text-lg font-bold text-voraxis-text mb-2">
        {hasSearch ? 'Nenhuma ficha encontrada' : 'Nenhuma ficha ainda'}
      </h3>
      <p className="text-voraxis-muted text-sm mb-6 max-w-xs">
        {hasSearch
          ? 'Tente ajustar os filtros de busca'
          : 'Crie sua primeira ficha de personagem agora mesmo'}
      </p>
      {!hasSearch && (
        <button onClick={onCreate} disabled={creating} className="voraxis-btn-primary">
          {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Criar primeira ficha
        </button>
      )}
    </div>
  );
}
