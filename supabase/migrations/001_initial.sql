-- VORAXIS - Schema SQL para Supabase
-- Execute este arquivo no Supabase SQL Editor

-- Habilita extensão de UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  nome_exibicao TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS para profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuário vê apenas seu próprio perfil"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Usuário atualiza apenas seu próprio perfil"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Usuário insere apenas seu próprio perfil"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- ============================================================
-- FICHAS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.fichas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL DEFAULT 'Nova Ficha',
  idade INTEGER,
  altura TEXT DEFAULT '',
  especie TEXT DEFAULT '',
  organizacao TEXT DEFAULT '',
  pontos_totais INTEGER,
  dimensao TEXT DEFAULT '',
  tipos_poder TEXT[] DEFAULT '{}',
  vitais JSONB DEFAULT '{"vida": {"atual": 100, "max": 100}}',
  atributos JSONB DEFAULT '{}',
  pericias JSONB DEFAULT '{}',
  negacao JSONB DEFAULT '{"interna": 0, "externa": 0, "total": 0}',
  tributo JSONB DEFAULT '{"tipo": "Interno", "nome": "", "gatilho": "", "descricao": ""}',
  creator JSONB DEFAULT '{"titulo": "", "descricao": "", "limites": "", "custo": ""}',
  assimilator JSONB DEFAULT '{"ativo": false, "titulo": "", "descricao": "", "poder_creator_assimilado": "", "creator_derrotado_nome": ""}',
  timeline JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS para fichas
ALTER TABLE public.fichas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuário vê apenas suas fichas"
  ON public.fichas FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Usuário cria apenas suas fichas"
  ON public.fichas FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuário atualiza apenas suas fichas"
  ON public.fichas FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Usuário deleta apenas suas fichas"
  ON public.fichas FOR DELETE
  USING (auth.uid() = user_id);

-- Índice para busca por user_id
CREATE INDEX IF NOT EXISTS fichas_user_id_idx ON public.fichas(user_id);
CREATE INDEX IF NOT EXISTS fichas_dimensao_idx ON public.fichas(dimensao);

-- ============================================================
-- FUNÇÃO: atualizar updated_at automaticamente
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_fichas_updated_at
  BEFORE UPDATE ON public.fichas
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- ============================================================
-- FUNÇÃO: criar perfil automaticamente após signup
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, nome_exibicao, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    nome_exibicao = COALESCE(EXCLUDED.nome_exibicao, public.profiles.nome_exibicao),
    avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para criar perfil no signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
