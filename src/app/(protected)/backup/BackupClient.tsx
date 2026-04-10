'use client';

import { useState, useRef } from 'react';
import { useFichaStore } from '@/stores/fichaStore';
import { Ficha } from '@/types';
import { localUpsertFicha } from '@/lib/db/indexeddb';
import {
  Download, Upload, Archive, CheckCircle, AlertCircle,
  FileJson, Trash2, RefreshCw, Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { pullFromServer, pushToServer } from '@/lib/sync/syncEngine';

interface BackupClientProps {
  userId: string;
}

export function BackupClient({ userId }: BackupClientProps) {
  const { fichas, loadFichas } = useFichaStore();
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [syncing, setSyncing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // ── Export individual ──────────────────────────────────────
  const exportFicha = (ficha: Ficha) => {
    const { _dirty, _local_only, _deleted, ...clean } = ficha;
    const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voraxis-${ficha.nome.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Export completo ────────────────────────────────────────
  const exportAll = async () => {
    await loadFichas(userId);
    const { fichas: allFichas } = useFichaStore.getState();
    const clean = allFichas.map(({ _dirty, _local_only, _deleted, ...f }) => f);
    const payload = {
      version: '1.0',
      exported_at: new Date().toISOString(),
      user_id: userId,
      fichas: clean,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voraxis-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showStatus('success', `Backup de ${clean.length} ficha(s) exportado com sucesso.`);
  };

  // ── Import ─────────────────────────────────────────────────
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const json = JSON.parse(text);

      let fichasToImport: Ficha[] = [];

      // Formato completo (backup)
      if (json.fichas && Array.isArray(json.fichas)) {
        fichasToImport = json.fichas;
      }
      // Formato individual (uma ficha)
      else if (json.id && json.nome) {
        fichasToImport = [json];
      } else {
        throw new Error('Formato de arquivo inválido');
      }

      // Valida e importa
      let count = 0;
      for (const f of fichasToImport) {
        if (!f.id || !f.nome) continue;

        const ficha: Ficha = {
          id: f.id,
          user_id: userId, // sempre associa ao usuário atual
          nome: f.nome || 'Sem nome',
          idade: f.idade ?? null,
          altura: f.altura ?? '',
          especie: f.especie ?? '',
          organizacao: f.organizacao ?? '',
          pontos_totais: f.pontos_totais ?? null,
          dimensao: f.dimensao ?? '',
          tipos_poder: f.tipos_poder ?? [],
          vitais: f.vitais ?? { vida: { atual: 100, max: 100 } },
          atributos: f.atributos ?? {},
          pericias: f.pericias ?? {},
          negacao: f.negacao ?? { interna: 0, externa: 0, total: 0 },
          tributo: f.tributo ?? { tipo: 'Interno', nome: '', gatilho: '', descricao: '' },
          creator: f.creator ?? { titulo: '', descricao: '', limites: '', custo: '' },
          assimilator: f.assimilator ?? {
            ativo: false, titulo: '', descricao: '',
            poder_creator_assimilado: '', creator_derrotado_nome: '',
          },
          timeline: f.timeline ?? [],
          created_at: f.created_at ?? new Date().toISOString(),
          updated_at: new Date().toISOString(),
          _dirty: true,
          _local_only: false,
        };

        await localUpsertFicha(ficha);
        count++;
      }

      await loadFichas(userId);
      showStatus('success', `${count} ficha(s) importada(s) com sucesso!`);

      // Sync para o servidor
      if (navigator.onLine) {
        pushToServer(userId).catch(console.error);
      }
    } catch (err) {
      showStatus('error', `Erro ao importar: ${err instanceof Error ? err.message : 'Arquivo inválido'}`);
    }

    // Reset input
    if (fileRef.current) fileRef.current.value = '';
  };

  // ── Sync manual ────────────────────────────────────────────
  const handleSync = async () => {
    setSyncing(true);
    try {
      await pushToServer(userId);
      await pullFromServer(userId);
      await loadFichas(userId);
      showStatus('success', 'Sincronização concluída com sucesso!');
    } catch {
      showStatus('error', 'Erro ao sincronizar. Verifique sua conexão.');
    } finally {
      setSyncing(false);
    }
  };

  const showStatus = (type: 'success' | 'error', msg: string) => {
    setStatus(type);
    setMessage(msg);
    setTimeout(() => setStatus('idle'), 5000);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-voraxis-text">Backup & Sincronização</h1>
        <p className="text-voraxis-muted text-sm mt-0.5">
          Exporte, importe e sincronize suas fichas
        </p>
      </div>

      {/* Status */}
      {status !== 'idle' && (
        <div
          className={cn(
            'flex items-center gap-2 p-3 rounded-lg border text-sm',
            status === 'success'
              ? 'bg-green-900/20 border-green-700/30 text-green-400'
              : 'bg-red-900/20 border-red-700/30 text-red-400'
          )}
        >
          {status === 'success' ? (
            <CheckCircle className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          {message}
        </div>
      )}

      {/* Sincronização */}
      <div className="voraxis-card space-y-3">
        <div className="flex items-center gap-2 text-voraxis-accent-light">
          <RefreshCw className="w-4 h-4" />
          <h2 className="font-semibold">Sincronização</h2>
        </div>
        <p className="text-sm text-voraxis-muted">
          Forçar sincronização manual entre o dispositivo e o servidor.
        </p>
        <button
          onClick={handleSync}
          disabled={syncing || !navigator.onLine}
          className="voraxis-btn-primary"
        >
          {syncing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          {syncing ? 'Sincronizando...' : 'Sincronizar agora'}
        </button>
        {typeof window !== 'undefined' && !navigator.onLine && (
          <p className="text-xs text-voraxis-muted">
            ⚠️ Sem conexão. Dados ficam salvos localmente e serão sincronizados ao reconectar.
          </p>
        )}
      </div>

      {/* Backup completo */}
      <div className="voraxis-card space-y-3">
        <div className="flex items-center gap-2 text-voraxis-accent-light">
          <Archive className="w-4 h-4" />
          <h2 className="font-semibold">Backup Completo</h2>
        </div>
        <p className="text-sm text-voraxis-muted">
          Exporta todas as suas fichas em um único arquivo JSON.
        </p>
        <button onClick={exportAll} className="voraxis-btn-primary">
          <Download className="w-4 h-4" />
          Exportar backup completo
        </button>
      </div>

      {/* Import */}
      <div className="voraxis-card space-y-3">
        <div className="flex items-center gap-2 text-voraxis-accent-light">
          <Upload className="w-4 h-4" />
          <h2 className="font-semibold">Importar Fichas</h2>
        </div>
        <p className="text-sm text-voraxis-muted">
          Importe fichas a partir de um arquivo JSON (individual ou backup completo).
          As fichas serão associadas à sua conta.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImport}
          className="hidden"
        />
        <button onClick={() => fileRef.current?.click()} className="voraxis-btn-ghost">
          <Upload className="w-4 h-4" />
          Escolher arquivo JSON
        </button>
      </div>

      {/* Lista de fichas para export individual */}
      <div className="voraxis-card space-y-3">
        <div className="flex items-center gap-2 text-voraxis-accent-light">
          <FileJson className="w-4 h-4" />
          <h2 className="font-semibold">Exportar Fichas Individuais</h2>
        </div>
        {fichas.length === 0 ? (
          <p className="text-sm text-voraxis-muted text-center py-4">
            Nenhuma ficha para exportar
          </p>
        ) : (
          <div className="space-y-2">
            {fichas.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between p-3 bg-voraxis-surface2 rounded-lg"
              >
                <div>
                  <p className="text-sm font-medium text-voraxis-text">{f.nome}</p>
                  <p className="text-xs text-voraxis-muted">
                    {f.especie || '—'} · {f.dimensao || '—'}
                  </p>
                </div>
                <button
                  onClick={() => exportFicha(f)}
                  className="voraxis-btn-ghost text-xs py-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Exportar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Aviso sobre dados offline */}
      <div className="p-4 bg-voraxis-surface2 border border-voraxis-border rounded-xl">
        <h3 className="text-sm font-medium text-voraxis-text mb-1">ℹ️ Sobre armazenamento</h3>
        <p className="text-xs text-voraxis-muted leading-relaxed">
          O VORAXIS funciona offline-first: todos os dados são salvos localmente no seu dispositivo via IndexedDB.
          Quando você estiver online, os dados são automaticamente sincronizados com o servidor Supabase.
          Faça backups regulares para evitar perda de dados.
        </p>
      </div>
    </div>
  );
}
