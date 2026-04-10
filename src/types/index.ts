// ============================================================
// VORAXIS – Tipos globais
// ============================================================

export type TipoPoder = 'Negator' | 'Creator' | 'Tributo';

export interface VitalEntry {
  atual: number;
  max: number;
}

export interface Vitais {
  vida: VitalEntry;
  [key: string]: VitalEntry;
}

export interface Atributos {
  forca?: number;
  agilidade?: number;
  resistencia?: number;
  percepcao?: number;
  inteligencia?: number;
  carisma?: number;
  [key: string]: number | undefined;
}

export interface Pericias {
  [nome: string]: number;
}

export interface Negacao {
  interna: number;
  externa: number;
  total: number; // auto = floor((interna + externa) / 2)
}

export interface Tributo {
  tipo: 'Interno' | 'Item Único';
  nome: string;
  gatilho: string;
  descricao: string;
}

export interface Creator {
  titulo: string;
  descricao: string;
  limites: string;
  custo: string;
}

export interface Assimilator {
  ativo: boolean;
  titulo: string;
  descricao: string;
  poder_creator_assimilado: string;
  creator_derrotado_nome: string;
}

export interface TimelineEvent {
  id: string;
  data: string;
  titulo: string;
  descricao: string;
}

export interface Ficha {
  id: string;
  user_id: string;
  nome: string;
  idade: number | null;
  altura: string;
  especie: string;
  organizacao: string;
  pontos_totais: number | null;
  dimensao: string;
  tipos_poder: TipoPoder[];
  vitais: Vitais;
  atributos: Atributos;
  pericias: Pericias;
  negacao: Negacao;
  tributo: Tributo;
  creator: Creator;
  assimilator: Assimilator;
  timeline: TimelineEvent[];
  created_at: string;
  updated_at: string;
  // controle local de sync
  _dirty?: boolean;
  _local_only?: boolean;
  _deleted?: boolean;
}

export interface Profile {
  id: string;
  email: string;
  nome_exibicao: string;
  avatar_url: string | null;
  created_at: string;
}

export type SyncStatus = 'offline' | 'sincronizando' | 'sincronizado' | 'erro';
