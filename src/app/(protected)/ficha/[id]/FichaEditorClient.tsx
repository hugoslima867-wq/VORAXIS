'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFichaStore } from '@/stores/fichaStore';
import { Ficha, TipoPoder, TimelineEvent } from '@/types';
import { CollapsibleSection } from '@/components/ui/CollapsibleSection';
import {
  ArrowLeft, Save, Copy, Trash2, Loader2,
  User, Sword, Shield, Zap, BookOpen, GitBranch,
  Clock, Plus, Minus, X, Info, AlertTriangle
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { cn } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';

const TIPOS_PODER: TipoPoder[] = ['Negator', 'Creator', 'Tributo'];

interface FichaEditorClientProps {
  fichaId: string;
  userId: string;
}

export function FichaEditorClient({ fichaId, userId }: FichaEditorClientProps) {
  const router = useRouter();
  const { currentFicha, loadFicha, saveFicha, deleteFicha, duplicateFicha, updateCurrentFicha } =
    useFichaStore();
  const [saving, setSaving] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const autoSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Carrega a ficha
  useEffect(() => {
    loadFicha(fichaId);
  }, [fichaId]);

  // Autosave: debounce 2s após mudança
  useEffect(() => {
    if (!currentFicha || currentFicha.id !== fichaId) return;
    if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
    autoSaveRef.current = setTimeout(async () => {
      setSaving(true);
      await saveFicha(currentFicha, userId);
      setLastSaved(new Date());
      setSaving(false);
    }, 2000);
    return () => { if (autoSaveRef.current) clearTimeout(autoSaveRef.current); };
  }, [currentFicha]);

  const update = useCallback((partial: Partial<Ficha>) => {
    updateCurrentFicha(partial);
  }, [updateCurrentFicha]);

  const handleDelete = async () => {
    await deleteFicha(fichaId, userId);
    router.push('/dashboard');
  };

  const handleDuplicate = async () => {
    const copy = await duplicateFicha(fichaId, userId);
    router.push(`/ficha/${copy.id}`);
  };

  const handleForceSave = async () => {
    if (!currentFicha) return;
    setSaving(true);
    await saveFicha(currentFicha, userId);
    setLastSaved(new Date());
    setSaving(false);
  };

  if (!currentFicha || currentFicha.id !== fichaId) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-voraxis-accent" />
      </div>
    );
  }

  const ficha = currentFicha;

  return (
    <div className="space-y-4 animate-fade-in pb-24">
      {/* Barra de ação topo */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => router.push('/dashboard')}
          className="voraxis-btn-ghost"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </button>

        <div className="flex items-center gap-2">
          {/* Status de save */}
          <span className="text-xs text-voraxis-muted hidden sm:block">
            {saving ? (
              <span className="flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" />
                Salvando...
              </span>
            ) : lastSaved ? (
              `Salvo ${lastSaved.toLocaleTimeString('pt-BR')}`
            ) : (
              'Autosave ativo'
            )}
          </span>

          <button onClick={handleForceSave} disabled={saving} className="voraxis-btn-ghost">
            <Save className="w-4 h-4" />
          </button>
          <button onClick={handleDuplicate} className="voraxis-btn-ghost">
            <Copy className="w-4 h-4" />
          </button>
          <button onClick={() => setDeleteModal(true)} className="voraxis-btn-danger">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Nome da ficha (destaque) */}
      <div className="bg-gradient-to-r from-voraxis-accent/10 to-transparent border border-voraxis-accent/20 rounded-xl p-4">
        <input
          type="text"
          value={ficha.nome}
          onChange={(e) => update({ nome: e.target.value })}
          placeholder="Nome do personagem"
          className="bg-transparent text-2xl font-black text-voraxis-text placeholder-voraxis-muted outline-none w-full"
        />
      </div>

      {/* Seção: Informações Básicas */}
      <CollapsibleSection
        title="Informações Básicas"
        icon={<User className="w-4 h-4" />}
        defaultOpen={true}
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Field label="Idade">
            <input
              type="number"
              value={ficha.idade ?? ''}
              onChange={(e) => update({ idade: e.target.value ? Number(e.target.value) : null })}
              placeholder="—"
              className="voraxis-input"
            />
          </Field>
          <Field label="Altura">
            <input
              type="text"
              value={ficha.altura}
              onChange={(e) => update({ altura: e.target.value })}
              placeholder="Ex: 1,75m"
              className="voraxis-input"
            />
          </Field>
          <Field label="Espécie">
            <input
              type="text"
              value={ficha.especie}
              onChange={(e) => update({ especie: e.target.value })}
              placeholder="Humano, etc."
              className="voraxis-input"
            />
          </Field>
          <Field label="Organização">
            <input
              type="text"
              value={ficha.organizacao}
              onChange={(e) => update({ organizacao: e.target.value })}
              placeholder="Guild, facção..."
              className="voraxis-input"
            />
          </Field>
          <Field label="Dimensão">
            <input
              type="text"
              value={ficha.dimensao}
              onChange={(e) => update({ dimensao: e.target.value })}
              placeholder="Dimensão do personagem"
              className="voraxis-input"
            />
          </Field>
          <Field label="Pontos Totais">
            <input
              type="number"
              value={ficha.pontos_totais ?? ''}
              onChange={(e) => update({ pontos_totais: e.target.value ? Number(e.target.value) : null })}
              placeholder="0"
              className="voraxis-input"
            />
          </Field>
        </div>
      </CollapsibleSection>

      {/* Seção: Tipos de Poder */}
      <CollapsibleSection
        title="Tipos de Poder"
        icon={<Zap className="w-4 h-4" />}
        defaultOpen={true}
        badge={
          <span className="text-xs text-voraxis-muted ml-2">
            {ficha.tipos_poder.length > 0 ? ficha.tipos_poder.join(', ') : 'Nenhum'}
          </span>
        }
      >
        <div className="flex flex-wrap gap-2">
          {TIPOS_PODER.map((tipo) => {
            const selected = ficha.tipos_poder.includes(tipo);
            const colorClass = tipo === 'Negator' ? 'badge-negator' : tipo === 'Creator' ? 'badge-creator' : 'badge-tributo';
            return (
              <button
                key={tipo}
                type="button"
                onClick={() => {
                  if (selected) {
                    update({ tipos_poder: ficha.tipos_poder.filter((t) => t !== tipo) });
                  } else {
                    update({ tipos_poder: [...ficha.tipos_poder, tipo] });
                  }
                }}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium border transition-all',
                  selected ? colorClass : 'border-voraxis-border text-voraxis-muted hover:border-voraxis-accent/40'
                )}
              >
                {tipo}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-voraxis-muted mt-3">
          Selecione um ou mais tipos. As seções correspondentes serão exibidas abaixo.
        </p>
      </CollapsibleSection>

      {/* Seção: Vitais */}
      <CollapsibleSection
        title="Vitais"
        icon={<Shield className="w-4 h-4" />}
        defaultOpen={true}
      >
        <VitaisEditor vitais={ficha.vitais} onChange={(v) => update({ vitais: v })} />
      </CollapsibleSection>

      {/* Seção: Atributos */}
      <CollapsibleSection
        title="Atributos"
        icon={<Sword className="w-4 h-4" />}
        defaultOpen={false}
      >
        <AtributosEditor atributos={ficha.atributos} onChange={(a) => update({ atributos: a })} />
      </CollapsibleSection>

      {/* Seção: Perícias */}
      <CollapsibleSection
        title="Perícias"
        icon={<BookOpen className="w-4 h-4" />}
        defaultOpen={false}
      >
        <PericiasEditor pericias={ficha.pericias} onChange={(p) => update({ pericias: p })} />
      </CollapsibleSection>

      {/* Seção: Negação (só se Negator) */}
      {ficha.tipos_poder.includes('Negator') && (
        <CollapsibleSection
          title="Negação"
          icon={<Shield className="w-4 h-4 text-red-400" />}
          defaultOpen={true}
        >
          <NegacaoEditor
            negacao={ficha.negacao}
            onChange={(n) => update({ negacao: n })}
          />
        </CollapsibleSection>
      )}

      {/* Seção: Tributo (só se Tributo) */}
      {ficha.tipos_poder.includes('Tributo') && (
        <CollapsibleSection
          title="Tributo"
          icon={<Zap className="w-4 h-4 text-amber-400" />}
          defaultOpen={true}
        >
          <TributoEditor tributo={ficha.tributo} onChange={(t) => update({ tributo: t })} />
        </CollapsibleSection>
      )}

      {/* Seção: Creator (só se Creator) */}
      {ficha.tipos_poder.includes('Creator') && (
        <CollapsibleSection
          title="Creator"
          icon={<Zap className="w-4 h-4 text-violet-400" />}
          defaultOpen={true}
        >
          <CreatorEditor creator={ficha.creator} onChange={(c) => update({ creator: c })} />
        </CollapsibleSection>
      )}

      {/* Seção: Assimilator (só se Negator) */}
      {ficha.tipos_poder.includes('Negator') && (
        <CollapsibleSection
          title="Assimilator"
          icon={<Info className="w-4 h-4 text-blue-400" />}
          defaultOpen={ficha.assimilator.ativo}
          badge={
            ficha.assimilator.ativo ? (
              <span className="ml-2 px-2 py-0.5 rounded-full text-xs bg-blue-900/40 text-blue-300 border border-blue-700/30">
                Ativo
              </span>
            ) : null
          }
        >
          <AssimilatorEditor
            assimilator={ficha.assimilator}
            onChange={(a) => update({ assimilator: a })}
          />
        </CollapsibleSection>
      )}

      {/* Seção: Timeline */}
      <CollapsibleSection
        title="Timeline"
        icon={<Clock className="w-4 h-4" />}
        defaultOpen={false}
      >
        <TimelineEditor timeline={ficha.timeline} onChange={(t) => update({ timeline: t })} />
      </CollapsibleSection>

      {/* Modal de exclusão */}
      <Modal open={deleteModal} onClose={() => setDeleteModal(false)} title="Excluir ficha">
        <div className="p-5 space-y-4">
          <p className="text-sm text-voraxis-muted">
            Excluir <strong className="text-voraxis-text">"{ficha.nome}"</strong>? Esta ação não pode ser desfeita.
          </p>
          <div className="flex gap-3">
            <button onClick={() => setDeleteModal(false)} className="voraxis-btn-ghost flex-1 justify-center">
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

// ── Sub-componentes dos campos ──────────────────────────────

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="voraxis-label">{label}</label>
      {children}
    </div>
  );
}

// Vitais
function VitaisEditor({
  vitais,
  onChange,
}: {
  vitais: Ficha['vitais'];
  onChange: (v: Ficha['vitais']) => void;
}) {
  const addVital = () => {
    const key = `vital_${Date.now()}`;
    onChange({ ...vitais, [key]: { atual: 100, max: 100 } });
  };

  const removeVital = (key: string) => {
    const { [key]: _, ...rest } = vitais;
    onChange(rest as Ficha['vitais']);
  };

  const updateVital = (key: string, field: 'atual' | 'max', val: number) => {
    onChange({ ...vitais, [key]: { ...vitais[key], [field]: val } });
  };

  const renameVital = (oldKey: string, newKey: string) => {
    if (!newKey || newKey === oldKey) return;
    const entries = Object.entries(vitais);
    const updated = Object.fromEntries(
      entries.map(([k, v]) => (k === oldKey ? [newKey, v] : [k, v]))
    ) as Ficha['vitais'];
    if (!updated.vida) updated.vida = vitais.vida;
    onChange(updated);
  };

  return (
    <div className="space-y-3">
      {Object.entries(vitais).map(([key, val]) => (
        <div key={key} className="bg-voraxis-surface2 rounded-lg p-3 space-y-2">
          <div className="flex items-center gap-2">
            <input
              className="voraxis-input text-sm font-medium flex-1"
              defaultValue={key}
              onBlur={(e) => renameVital(key, e.target.value)}
            />
            {key !== 'vida' && (
              <button
                onClick={() => removeVital(key)}
                className="p-1.5 text-voraxis-muted hover:text-voraxis-red transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Atual">
              <input
                type="number"
                value={val.atual}
                onChange={(e) => updateVital(key, 'atual', Number(e.target.value))}
                className="voraxis-input"
              />
            </Field>
            <Field label="Máximo">
              <input
                type="number"
                value={val.max}
                onChange={(e) => updateVital(key, 'max', Number(e.target.value))}
                className="voraxis-input"
              />
            </Field>
          </div>
          {/* Barra de vida */}
          <div className="h-2 bg-voraxis-border rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-red-600 to-green-500 transition-all"
              style={{ width: `${Math.min(100, (val.atual / (val.max || 1)) * 100)}%` }}
            />
          </div>
        </div>
      ))}
      <button onClick={addVital} className="voraxis-btn-ghost w-full justify-center">
        <Plus className="w-4 h-4" />
        Adicionar vital
      </button>
    </div>
  );
}

// Atributos
const ATRIBUTOS_DEFAULT = ['forca', 'agilidade', 'resistencia', 'percepcao', 'inteligencia', 'carisma'];

function AtributosEditor({
  atributos,
  onChange,
}: {
  atributos: Ficha['atributos'];
  onChange: (a: Ficha['atributos']) => void;
}) {
  const [newAttr, setNewAttr] = useState('');

  const all = Array.from(new Set([...ATRIBUTOS_DEFAULT, ...Object.keys(atributos)]));

  const updateAttr = (key: string, val: number) => {
    onChange({ ...atributos, [key]: val });
  };

  const addCustom = () => {
    if (!newAttr.trim()) return;
    onChange({ ...atributos, [newAttr.trim().toLowerCase()]: 0 });
    setNewAttr('');
  };

  const removeAttr = (key: string) => {
    const { [key]: _, ...rest } = atributos;
    onChange(rest);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {all.map((key) => (
          <div key={key} className="flex items-center gap-2">
            <div className="flex-1">
              <label className="voraxis-label capitalize">{key}</label>
              <input
                type="number"
                value={atributos[key] ?? 0}
                onChange={(e) => updateAttr(key, Number(e.target.value))}
                className="voraxis-input"
              />
            </div>
            {!ATRIBUTOS_DEFAULT.includes(key) && (
              <button
                onClick={() => removeAttr(key)}
                className="mt-5 p-1 text-voraxis-muted hover:text-voraxis-red"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Novo atributo..."
          value={newAttr}
          onChange={(e) => setNewAttr(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addCustom()}
          className="voraxis-input flex-1"
        />
        <button onClick={addCustom} className="voraxis-btn-ghost">
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// Perícias
function PericiasEditor({
  pericias,
  onChange,
}: {
  pericias: Ficha['pericias'];
  onChange: (p: Ficha['pericias']) => void;
}) {
  const [newPer, setNewPer] = useState('');

  const add = () => {
    if (!newPer.trim()) return;
    onChange({ ...pericias, [newPer.trim()]: 0 });
    setNewPer('');
  };

  const remove = (key: string) => {
    const { [key]: _, ...rest } = pericias;
    onChange(rest);
  };

  return (
    <div className="space-y-3">
      {Object.keys(pericias).length === 0 && (
        <p className="text-voraxis-muted text-sm text-center py-4">Nenhuma perícia adicionada</p>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {Object.entries(pericias).map(([key, val]) => (
          <div key={key} className="bg-voraxis-surface2 rounded-lg p-2 flex items-center gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-xs text-voraxis-muted truncate">{key}</p>
              <input
                type="number"
                value={val}
                onChange={(e) => onChange({ ...pericias, [key]: Number(e.target.value) })}
                className="bg-transparent text-sm font-bold text-voraxis-text outline-none w-full"
              />
            </div>
            <button
              onClick={() => remove(key)}
              className="text-voraxis-muted hover:text-voraxis-red shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Nome da perícia..."
          value={newPer}
          onChange={(e) => setNewPer(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          className="voraxis-input flex-1"
        />
        <button onClick={add} className="voraxis-btn-ghost">
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// Negação
function NegacaoEditor({
  negacao,
  onChange,
}: {
  negacao: Ficha['negacao'];
  onChange: (n: Ficha['negacao']) => void;
}) {
  const calc = (interna: number, externa: number) =>
    Math.floor((interna + externa) / 2);

  const handleChange = (field: 'interna' | 'externa', val: number) => {
    const updated = { ...negacao, [field]: val };
    updated.total = calc(updated.interna, updated.externa);
    onChange(updated);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Negação Interna (%)">
          <input
            type="number"
            min={0} max={100}
            value={negacao.interna}
            onChange={(e) => handleChange('interna', Number(e.target.value))}
            className="voraxis-input"
          />
        </Field>
        <Field label="Negação Externa (%)">
          <input
            type="number"
            min={0} max={100}
            value={negacao.externa}
            onChange={(e) => handleChange('externa', Number(e.target.value))}
            className="voraxis-input"
          />
        </Field>
      </div>
      <div className="bg-voraxis-surface2 rounded-lg p-3 flex items-center justify-between">
        <div>
          <p className="voraxis-label">Total (automático)</p>
          <p className="text-2xl font-black text-voraxis-accent-light">
            {negacao.total}%
          </p>
        </div>
        <p className="text-xs text-voraxis-muted">
          ⌊(Interna + Externa) / 2⌋
        </p>
      </div>
    </div>
  );
}

// Tributo
function TributoEditor({
  tributo,
  onChange,
}: {
  tributo: Ficha['tributo'];
  onChange: (t: Ficha['tributo']) => void;
}) {
  return (
    <div className="space-y-3">
      <Field label="Tipo">
        <select
          value={tributo.tipo}
          onChange={(e) => onChange({ ...tributo, tipo: e.target.value as 'Interno' | 'Item Único' })}
          className="voraxis-input"
        >
          <option>Interno</option>
          <option>Item Único</option>
        </select>
      </Field>
      <Field label="Nome">
        <input
          type="text"
          value={tributo.nome}
          onChange={(e) => onChange({ ...tributo, nome: e.target.value })}
          placeholder="Nome do tributo"
          className="voraxis-input"
        />
      </Field>
      <Field label="Gatilho">
        <input
          type="text"
          value={tributo.gatilho}
          onChange={(e) => onChange({ ...tributo, gatilho: e.target.value })}
          placeholder="Condição de ativação"
          className="voraxis-input"
        />
      </Field>
      <Field label="Descrição">
        <textarea
          value={tributo.descricao}
          onChange={(e) => onChange({ ...tributo, descricao: e.target.value })}
          placeholder="Descreva o tributo..."
          rows={3}
          className="voraxis-input resize-none"
        />
      </Field>
    </div>
  );
}

// Creator
function CreatorEditor({
  creator,
  onChange,
}: {
  creator: Ficha['creator'];
  onChange: (c: Ficha['creator']) => void;
}) {
  return (
    <div className="space-y-3">
      <Field label="Título">
        <input
          type="text"
          value={creator.titulo}
          onChange={(e) => onChange({ ...creator, titulo: e.target.value })}
          placeholder="Nome do poder Creator"
          className="voraxis-input"
        />
      </Field>
      <Field label="Descrição">
        <textarea
          value={creator.descricao}
          onChange={(e) => onChange({ ...creator, descricao: e.target.value })}
          placeholder="Descreva o poder..."
          rows={3}
          className="voraxis-input resize-none"
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Limites">
          <textarea
            value={creator.limites}
            onChange={(e) => onChange({ ...creator, limites: e.target.value })}
            placeholder="Limitações..."
            rows={2}
            className="voraxis-input resize-none"
          />
        </Field>
        <Field label="Custo">
          <textarea
            value={creator.custo}
            onChange={(e) => onChange({ ...creator, custo: e.target.value })}
            placeholder="Custo de uso..."
            rows={2}
            className="voraxis-input resize-none"
          />
        </Field>
      </div>
    </div>
  );
}

// Assimilator
function AssimilatorEditor({
  assimilator,
  onChange,
}: {
  assimilator: Ficha['assimilator'];
  onChange: (a: Ficha['assimilator']) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between p-3 bg-voraxis-surface2 rounded-lg">
        <div>
          <p className="text-sm font-medium text-voraxis-text">Assimilator Ativo</p>
          <p className="text-xs text-voraxis-muted">Ativação pelo mestre do jogo</p>
        </div>
        <button
          type="button"
          onClick={() => onChange({ ...assimilator, ativo: !assimilator.ativo })}
          className={cn(
            'relative w-11 h-6 rounded-full transition-colors',
            assimilator.ativo ? 'bg-blue-600' : 'bg-voraxis-border'
          )}
        >
          <span
            className={cn(
              'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform',
              assimilator.ativo ? 'translate-x-5' : ''
            )}
          />
        </button>
      </div>

      {assimilator.ativo ? (
        <>
          <Field label="Título">
            <input
              type="text"
              value={assimilator.titulo}
              onChange={(e) => onChange({ ...assimilator, titulo: e.target.value })}
              placeholder="Título do Assimilator"
              className="voraxis-input"
            />
          </Field>
          <Field label="Descrição">
            <textarea
              value={assimilator.descricao}
              onChange={(e) => onChange({ ...assimilator, descricao: e.target.value })}
              placeholder="Descreva o Assimilator..."
              rows={3}
              className="voraxis-input resize-none"
            />
          </Field>
          <Field label="Poder Creator Assimilado">
            <input
              type="text"
              value={assimilator.poder_creator_assimilado}
              onChange={(e) => onChange({ ...assimilator, poder_creator_assimilado: e.target.value })}
              placeholder="Qual poder Creator foi assimilado"
              className="voraxis-input"
            />
          </Field>
          <Field label="Nome do Creator Derrotado">
            <input
              type="text"
              value={assimilator.creator_derrotado_nome}
              onChange={(e) => onChange({ ...assimilator, creator_derrotado_nome: e.target.value })}
              placeholder="Nome do Creator derrotado"
              className="voraxis-input"
            />
          </Field>
        </>
      ) : (
        <div className="flex items-center gap-2 p-3 bg-voraxis-surface2/50 rounded-lg">
          <AlertTriangle className="w-4 h-4 text-voraxis-muted shrink-0" />
          <p className="text-xs text-voraxis-muted">
            O Assimilator está inativo. Ative acima para ver e editar os dados.
            Requer personagem com tipo Negator.
          </p>
        </div>
      )}
    </div>
  );
}

// Timeline
function TimelineEditor({
  timeline,
  onChange,
}: {
  timeline: TimelineEvent[];
  onChange: (t: TimelineEvent[]) => void;
}) {
  const addEvent = () => {
    onChange([
      ...timeline,
      { id: uuidv4(), data: '', titulo: '', descricao: '' },
    ]);
  };

  const removeEvent = (id: string) => {
    onChange(timeline.filter((e) => e.id !== id));
  };

  const updateEvent = (id: string, patch: Partial<TimelineEvent>) => {
    onChange(timeline.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  return (
    <div className="space-y-3">
      {timeline.length === 0 && (
        <p className="text-voraxis-muted text-sm text-center py-4">
          Nenhum evento na timeline
        </p>
      )}
      {timeline.map((event, idx) => (
        <div key={event.id} className="bg-voraxis-surface2 rounded-lg p-3 space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-voraxis-muted font-mono">#{idx + 1}</span>
            <div className="flex-1 grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Data / período"
                value={event.data}
                onChange={(e) => updateEvent(event.id, { data: e.target.value })}
                className="voraxis-input text-sm"
              />
              <input
                type="text"
                placeholder="Título do evento"
                value={event.titulo}
                onChange={(e) => updateEvent(event.id, { titulo: e.target.value })}
                className="voraxis-input text-sm"
              />
            </div>
            <button
              onClick={() => removeEvent(event.id)}
              className="p-1.5 text-voraxis-muted hover:text-voraxis-red transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <textarea
            placeholder="Descrição do evento..."
            value={event.descricao}
            onChange={(e) => updateEvent(event.id, { descricao: e.target.value })}
            rows={2}
            className="voraxis-input resize-none text-sm"
          />
        </div>
      ))}
      <button onClick={addEvent} className="voraxis-btn-ghost w-full justify-center">
        <Plus className="w-4 h-4" />
        Adicionar evento
      </button>
    </div>
  );
}
