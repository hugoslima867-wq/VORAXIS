# VORAXIS — Sistema de Fichas de RPG

## 🗡️ Visão Geral

VORAXIS é um aplicativo web **full-stack PWA** para criação e gerenciamento de fichas de RPG, com suporte a:

- ✅ **Autenticação real** via Google OAuth (Supabase)
- ✅ **Multiusuário** — cada usuário vê apenas suas fichas
- ✅ **Offline-first** — IndexedDB local, funciona sem internet
- ✅ **Sincronização automática** quando voltar a conexão
- ✅ **PWA** — instalável, service worker, manifest
- ✅ **Dark fantasy design** responsivo (mobile-first)

---

## 🚀 Como Configurar

### 1. Pré-requisitos

- Node.js 18+
- Conta no [Supabase](https://supabase.com) (gratuita)
- Projeto Google Cloud com OAuth 2.0

### 2. Supabase

**A) Crie um projeto no Supabase**

**B) Execute o SQL de migration:**
```
supabase/migrations/001_initial.sql
```
Copie o conteúdo e cole no **SQL Editor** do Supabase.

**C) Configure o Google OAuth:**
- No Supabase: `Authentication > Providers > Google`
- Insira o `Client ID` e `Client Secret` do Google Cloud
- URL de callback: `https://SEU_PROJETO.supabase.co/auth/v1/callback`

**D) Obtenha as chaves da API:**
- `Settings > API > Project URL`
- `Settings > API > anon public key`

### 3. Variáveis de Ambiente

Crie `.env.local` na raiz do projeto:

```env
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_anon_key_aqui
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Instale e execute

```bash
npm install
npm run dev
```

Acesse: http://localhost:3000

---

## 🏗️ Arquitetura

```
src/
├── app/
│   ├── (auth)/login/          # Tela de login
│   ├── (protected)/
│   │   ├── dashboard/         # Lista de fichas
│   │   ├── ficha/[id]/        # Editor de ficha
│   │   └── backup/            # Export/Import
│   ├── auth/callback/         # OAuth callback
│   └── globals.css            # Design system
├── components/
│   ├── layout/                # Navbar, SyncProvider
│   └── ui/                    # CollapsibleSection, Modal, SyncIndicator
├── lib/
│   ├── supabase/              # Client, Server, Middleware
│   ├── db/indexeddb.ts        # IndexedDB (idb)
│   └── sync/syncEngine.ts     # Push/Pull sync
├── stores/
│   ├── fichaStore.ts          # Zustand: fichas
│   └── syncStore.ts           # Zustand: sync status
└── types/index.ts             # Tipos TypeScript
```

---

## 📱 Funcionalidades

### Autenticação
- Login com Google (OAuth real via Supabase)
- Sessão persistente via cookies
- Proteção de rotas (proxy.ts no Next.js 16)
- Logout com redirecionamento

### Dashboard
- Lista todas as fichas do usuário
- Busca por nome, espécie, organização
- Filtro por dimensão
- Criar, duplicar e excluir fichas
- Indicador de sync por ficha (ponto amarelo = pendente)

### Editor de Ficha
- **Autosave** (debounce 2s)
- Seções recolhíveis
- **Informações básicas**: idade, altura, espécie, organização, dimensão, pontos
- **Tipos de poder**: Negator, Creator, Tributo (múltiplos)
- **Vitais**: vida com barra visual, adicionar/remover vitais
- **Atributos**: 6 padrões + customizados
- **Perícias**: lista livre
- **Negação**: interna + externa → total automático (⌊(a+b)/2⌋)
- **Tributo**: tipo, nome, gatilho, descrição
- **Creator**: título, descrição, limites, custo
- **Assimilator**: ativo/inativo, campos condicionais
- **Timeline**: eventos com data, título, descrição

### PWA & Offline
- Service Worker com cache de assets
- IndexedDB para persistência local
- Funciona offline após primeiro login
- Sync automático ao reconectar
- Status: offline / sincronizando / sincronizado / erro

### Backup
- Exportar ficha individual (JSON)
- Exportar backup completo
- Importar JSON (individual ou completo)
- Sync manual forçado

---

## 🔧 Tecnologias

| Categoria | Tecnologia |
|-----------|-----------|
| Framework | Next.js 16 (App Router) |
| Linguagem | TypeScript |
| Estilo | Tailwind CSS v4 |
| Backend | Supabase (PostgreSQL + Auth) |
| Offline | IndexedDB via `idb` |
| Estado | Zustand |
| PWA | Service Worker manual |
| Ícones | Lucide React |

---

## ⚠️ O que requer configuração manual

1. **Credenciais Supabase** — `.env.local` com URL e chave anon
2. **Google OAuth** — configurar no Supabase e Google Cloud Console
3. **SQL Migration** — executar `supabase/migrations/001_initial.sql`
4. **Domínio de produção** — adicionar URL ao Supabase Auth → Redirect URLs

---

## 📝 Notas de Deployment

Para produção:
1. Faça deploy na Vercel (recomendado para Next.js)
2. Configure as variáveis de ambiente na Vercel
3. Adicione o domínio de produção no Supabase Authentication → URL Configuration
4. Atualize o Google Cloud OAuth com o redirect URI correto

---

## 🧩 Schema SQL (resumo)

```sql
-- profiles: criado automaticamente via trigger no signup
-- fichas: com RLS (Row Level Security) por user_id
-- Todos os campos JSONB para flexibilidade
-- Índices em user_id e dimensao
-- Trigger de updated_at automático
```
