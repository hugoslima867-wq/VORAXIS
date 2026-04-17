'use client';

import { useEffect, useRef, useState } from 'react';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export default function CallbackPage() {
  const ranRef = useRef(false);
  const [status, setStatus] = useState('Finalizando login...');
  const [detail, setDetail] = useState('');

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const run = async () => {
      try {
        // Usa a mesma configuração de cliente que o LoginClient usa
        const { createBrowserClient } = await import('@supabase/ssr');
        const supabase = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          auth: {
            flowType: 'pkce',
            detectSessionInUrl: true,
            persistSession: true,
            storage: window.localStorage,
          },
        });

        const url = new URL(window.location.href);
        const code = url.searchParams.get('code');
        const errorParam = url.searchParams.get('error');
        const errorDesc = url.searchParams.get('error_description');
        const hash = window.location.hash;

        console.log('[VORAXIS callback] URL:', window.location.href);
        console.log('[VORAXIS callback] code:', code);
        console.log('[VORAXIS callback] hash length:', hash.length);

        // ── Erro explícito OAuth ─────────────────────────────────────────
        if (errorParam) {
          console.error('[VORAXIS callback] OAuth error:', errorParam, errorDesc);
          setStatus('Erro no login.');
          setDetail(errorDesc || errorParam);
          setTimeout(() => window.location.replace('/login?error=' + encodeURIComponent(errorParam)), 3000);
          return;
        }

        // ── PKCE flow: ?code= ─────────────────────────────────────────────
        if (code) {
          setStatus('Processando autenticação...');
          console.log('[VORAXIS callback] Exchanging PKCE code...');

          // Debug: verifica se o code_verifier existe
          const verifierKey = Object.keys(localStorage).find(k => k.includes('code-verifier') || k.includes('pkce'));
          console.log('[VORAXIS callback] verifier key found:', verifierKey || 'NONE');

          const { data, error } = await supabase.auth.exchangeCodeForSession(code);

          if (error) {
            console.error('[VORAXIS callback] exchangeCodeForSession error:', error.message, error);
            setStatus('Erro ao autenticar.');
            setDetail(error.message);
            setTimeout(() => window.location.replace('/login?error=exchange_failed'), 3000);
            return;
          }

          if (data?.session) {
            console.log('[VORAXIS callback] Sessão PKCE obtida! user:', data.session.user.email);
            setStatus('Login realizado! ✓');
            window.location.replace('/dashboard');
            return;
          }

          console.error('[VORAXIS callback] Exchange OK mas sem sessão');
          setStatus('Erro: sessão não criada.');
          setTimeout(() => window.location.replace('/login?error=no_session'), 3000);
          return;
        }

        // ── Implicit flow fallback: #access_token= ────────────────────────
        if (hash && hash.includes('access_token')) {
          console.log('[VORAXIS callback] Hash token detectado, aguardando processamento...');
          setStatus('Processando token...');

          // Aguarda o Supabase processar a hash automaticamente
          await new Promise<void>((resolve) => {
            let done = false;
            const timer = setTimeout(() => { if (!done) { done = true; resolve(); } }, 8000);

            const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
              console.log('[VORAXIS callback] authStateChange:', event, !!session);
              if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session && !done) {
                done = true;
                clearTimeout(timer);
                listener.subscription.unsubscribe();
                resolve();
              }
            });
          });

          const { data: sessionData } = await supabase.auth.getSession();
          if (sessionData?.session) {
            console.log('[VORAXIS callback] Sessão implicit obtida! user:', sessionData.session.user.email);
            setStatus('Login realizado! ✓');
            window.location.replace('/dashboard');
            return;
          }

          console.error('[VORAXIS callback] Hash flow falhou, sem sessão');
          setStatus('Falha na autenticação.');
          setTimeout(() => window.location.replace('/login?error=no_session'), 3000);
          return;
        }

        // ── Sem dados na URL — verifica sessão existente ──────────────────
        const { data: existing } = await supabase.auth.getSession();
        if (existing?.session) {
          console.log('[VORAXIS callback] Sessão existente encontrada → /dashboard');
          window.location.replace('/dashboard');
          return;
        }

        console.error('[VORAXIS callback] Nenhum dado de auth na URL:', window.location.href);
        setStatus('Sem dados de autenticação.');
        setDetail('URL: ' + window.location.href);
        setTimeout(() => window.location.replace('/login?error=no_auth_data'), 4000);

      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        console.error('[VORAXIS callback] Exceção inesperada:', e);
        setStatus('Erro inesperado.');
        setDetail(msg);
        setTimeout(() => window.location.replace('/login?error=exception'), 3000);
      }
    };

    run();
  }, []);

  return (
    <div style={{
      background: '#0a0a0f',
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#e2e2f0',
      fontFamily: 'system-ui, sans-serif',
      gap: '20px',
      textAlign: 'center',
      padding: '24px',
    }}>
      <div style={{
        width: 52, height: 52,
        border: '3px solid #7c3aed',
        borderTopColor: 'transparent',
        borderRadius: '50%',
        animation: 'spin 0.9s linear infinite',
      }} />
      <p style={{ color: '#a855f7', fontSize: '18px', fontWeight: 700, margin: 0 }}>
        {status}
      </p>
      {detail && (
        <p style={{
          color: '#f87171', fontSize: '12px',
          maxWidth: '400px', lineHeight: 1.5, margin: 0,
          wordBreak: 'break-all',
        }}>
          {detail}
        </p>
      )}
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
