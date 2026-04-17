'use client';

import { useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function CallbackPage() {
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const supabase = createClient();

    const run = async () => {
      const url = new URL(window.location.href);
      const hash = window.location.hash;         // #access_token=... (implicit flow)
      const code = url.searchParams.get('code'); // ?code=...         (PKCE flow)
      const errorParam = url.searchParams.get('error');
      const errorDesc  = url.searchParams.get('error_description');

      // ── Erro explícito do OAuth ──────────────────────────────────────────
      if (errorParam) {
        console.error('[VORAXIS] OAuth error:', errorParam, errorDesc);
        window.location.replace('/login?error=' + encodeURIComponent(errorParam));
        return;
      }

      // ── PKCE flow: ?code= ────────────────────────────────────────────────
      if (code) {
        console.log('[VORAXIS] PKCE code found, exchanging...');
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          console.error('[VORAXIS] exchangeCodeForSession error:', error.message);
          window.location.replace('/login?error=exchange_failed&msg=' + encodeURIComponent(error.message));
          return;
        }
        if (data?.session) {
          console.log('[VORAXIS] PKCE session OK → /dashboard');
          window.location.replace('/dashboard');
          return;
        }
      }

      // ── Implicit flow: #access_token= ────────────────────────────────────
      // O Supabase JS v2 processa a hash automaticamente via onAuthStateChange
      if (hash && hash.includes('access_token')) {
        console.log('[VORAXIS] Hash token found — waiting for Supabase to process...');

        // Aguarda o evento SIGNED_IN que o cliente dispara ao detectar a hash
        const result = await new Promise<boolean>((resolve) => {
          let settled = false;

          // Timeout safety: 10 segundos
          const timer = setTimeout(() => {
            if (!settled) { settled = true; resolve(false); }
          }, 10000);

          const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
            console.log('[VORAXIS] authStateChange:', event, !!session);
            if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session) {
              if (!settled) {
                settled = true;
                clearTimeout(timer);
                listener.subscription.unsubscribe();
                resolve(true);
              }
            }
          });
        });

        if (result) {
          console.log('[VORAXIS] Implicit session OK → /dashboard');
          window.location.replace('/dashboard');
          return;
        }

        // Fallback: tenta getSession após processar a hash
        const { data: fallback } = await supabase.auth.getSession();
        if (fallback?.session) {
          console.log('[VORAXIS] Fallback session OK → /dashboard');
          window.location.replace('/dashboard');
          return;
        }

        console.error('[VORAXIS] Implicit flow: session not found after processing hash');
        window.location.replace('/login?error=no_session_after_hash');
        return;
      }

      // ── Sessão já existe (refresh / reload) ─────────────────────────────
      const { data: existing } = await supabase.auth.getSession();
      if (existing?.session) {
        console.log('[VORAXIS] Existing session → /dashboard');
        window.location.replace('/dashboard');
        return;
      }

      // ── Sem dados de autenticação na URL ─────────────────────────────────
      console.error('[VORAXIS] No auth data found in URL', url.toString());
      window.location.replace('/login?error=no_auth_data');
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
    }}>
      <div style={{
        width: 52,
        height: 52,
        border: '3px solid #7c3aed',
        borderTopColor: 'transparent',
        borderRadius: '50%',
        animation: 'spin 0.9s linear infinite',
      }} />
      <p style={{ color: '#a855f7', fontSize: '18px', fontWeight: 700, margin: 0 }}>
        Finalizando login...
      </p>
      <p style={{ color: '#555565', fontSize: '13px', margin: 0 }}>
        Aguarde, estamos autenticando sua conta
      </p>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
