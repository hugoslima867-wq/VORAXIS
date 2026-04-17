'use client';

import { useState, useEffect } from 'react';

// Lê as variáveis de ambiente no cliente
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export default function LoginClient() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setMounted(true);

    // Verifica se voltou com erro
    const params = new URLSearchParams(window.location.search);
    const err = params.get('error');
    if (err) {
      const msgs: Record<string, string> = {
        exchange_failed: 'Falha ao processar autenticação. Tente novamente.',
        no_session: 'Sessão não criada. Tente novamente.',
        no_auth_data: 'Nenhum dado de autenticação recebido.',
        no_code: 'Código OAuth não encontrado na URL.',
      };
      setErrorMsg(msgs[err] || `Erro: ${err}`);
    }
  }, []);

  const handleLogin = async () => {
    if (!mounted) return;
    setLoading(true);
    setError('');

    try {
      // Importa dinamicamente o Supabase para garantir execução apenas no cliente
      const { createBrowserClient } = await import('@supabase/ssr');

      const supabase = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          flowType: 'pkce',
          detectSessionInUrl: true,
          persistSession: true,
          storage: window.localStorage,
        },
      });

      const redirectTo = `${window.location.origin}/auth/callback`;
      console.log('[VORAXIS login] Iniciando OAuth PKCE para:', redirectTo);

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          scopes: 'email profile',
        },
      });

      if (oauthError) {
        throw oauthError;
      }
      // signInWithOAuth redireciona automaticamente — não chega aqui
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[VORAXIS login] Erro:', message);
      setError('Falha ao iniciar login: ' + message);
      setLoading(false);
    }
  };

  return (
    <div style={{
      width: '100%',
      maxWidth: '420px',
      padding: '24px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
    }}>
      {/* Logo */}
      <div style={{ marginBottom: '48px', textAlign: 'center' }}>
        <div style={{
          width: '80px', height: '80px', borderRadius: '16px',
          background: '#111118', border: '1px solid rgba(124,58,237,0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: '20px', fontSize: '40px', fontWeight: 900,
          color: '#a855f7', margin: '0 auto 20px',
        }}>V</div>
        <h1 style={{ fontSize: '36px', fontWeight: 900, letterSpacing: '-1px', color: '#e2e2f0', margin: 0 }}>
          VORAXIS
        </h1>
        <p style={{ color: '#888898', fontSize: '14px', marginTop: '6px' }}>
          Sistema de Fichas de RPG
        </p>
      </div>

      {/* Features */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '12px', marginBottom: '32px', width: '100%',
      }}>
        {[
          { icon: '⚔️', label: 'Fichas RPG' },
          { icon: '🛡️', label: 'Offline-First' },
          { icon: '⚡', label: 'Sync Auto' },
        ].map(({ icon, label }) => (
          <div key={label} style={{
            background: '#111118', border: '1px solid #2a2a3a',
            borderRadius: '12px', padding: '16px 8px',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', gap: '8px',
          }}>
            <span style={{ fontSize: '20px' }}>{icon}</span>
            <span style={{ fontSize: '11px', color: '#888898' }}>{label}</span>
          </div>
        ))}
      </div>

      {/* Card */}
      <div style={{
        background: '#111118', border: '1px solid #2a2a3a',
        borderRadius: '16px', padding: '24px', width: '100%',
      }}>
        <p style={{ color: '#888898', fontSize: '14px', textAlign: 'center', marginBottom: '20px' }}>
          Faça login com sua conta Google para acessar suas fichas
        </p>

        {/* Erro URL */}
        {errorMsg && (
          <div style={{
            background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)',
            borderRadius: '8px', padding: '10px 14px', color: '#fca5a5',
            fontSize: '13px', textAlign: 'center', marginBottom: '16px',
          }}>
            ⚠️ {errorMsg}
          </div>
        )}

        {/* Erro de ação */}
        {error && (
          <div style={{
            background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)',
            borderRadius: '8px', padding: '10px 14px', color: '#fca5a5',
            fontSize: '13px', textAlign: 'center', marginBottom: '16px',
          }}>
            ⚠️ {error}
          </div>
        )}

        <button
          onClick={handleLogin}
          disabled={loading || !mounted}
          style={{
            width: '100%', padding: '14px',
            background: loading ? '#5b21b6' : '#7c3aed', color: '#fff',
            border: 'none', borderRadius: '10px',
            fontSize: '15px', fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center',
            justifyContent: 'center', gap: '10px',
            transition: 'background 0.2s',
            opacity: !mounted ? 0.5 : 1,
          }}
        >
          {loading ? (
            <>
              <div style={{
                width: '18px', height: '18px',
                border: '2px solid rgba(255,255,255,0.4)',
                borderTopColor: '#fff',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
              }} />
              Redirecionando...
            </>
          ) : (
            <>
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Entrar com Google
            </>
          )}
        </button>
      </div>

      <p style={{ color: '#888898', fontSize: '12px', textAlign: 'center', marginTop: '20px' }}>
        Qualquer conta Google pode acessar o VORAXIS
      </p>

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
