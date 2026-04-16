'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function CallbackPage() {
  const [status, setStatus] = useState('Finalizando login...');
  const [detail, setDetail] = useState('');

  useEffect(() => {
    const supabase = createClient();

    const handleCallback = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        const errorParam = params.get('error');
        const errorDesc = params.get('error_description');

        // Verifica se há erro de OAuth vindo do Supabase
        if (errorParam) {
          console.error('[VORAXIS callback] OAuth error:', errorParam, errorDesc);
          setStatus('Erro no login OAuth.');
          setDetail(errorDesc || errorParam);
          setTimeout(() => {
            window.location.href = '/login?error=' + encodeURIComponent(errorParam);
          }, 3000);
          return;
        }

        // PKCE flow: Supabase retorna ?code=xxx
        if (code) {
          setStatus('Trocando código de autenticação...');
          console.log('[VORAXIS callback] Exchanging PKCE code...');

          const { data, error } = await supabase.auth.exchangeCodeForSession(code);

          if (error) {
            console.error('[VORAXIS callback] exchangeCodeForSession error:', error);
            setStatus('Erro ao processar autenticação.');
            setDetail(error.message);
            setTimeout(() => {
              window.location.href = '/login?error=exchange_failed';
            }, 3000);
            return;
          }

          if (data?.session) {
            console.log('[VORAXIS callback] Session obtained! Redirecting to dashboard...');
            setStatus('Login realizado! Redirecionando...');
            // Força navegação completa para que o proxy/middleware reconheça o cookie
            window.location.replace('/dashboard');
            return;
          }
        }

        // Implicit flow fallback: hash com #access_token
        const hash = window.location.hash;
        if (hash && hash.includes('access_token')) {
          console.log('[VORAXIS callback] Detected hash token, checking session...');
          setStatus('Processando token de acesso...');

          // Aguarda o Supabase client processar a hash automaticamente
          await new Promise(resolve => setTimeout(resolve, 1000));

          const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

          if (sessionError) {
            console.error('[VORAXIS callback] hash getSession error:', sessionError);
          }

          if (sessionData?.session) {
            console.log('[VORAXIS callback] Hash session found! Redirecting...');
            setStatus('Login realizado! Redirecionando...');
            window.location.replace('/dashboard');
            return;
          }
        }

        // Tenta getSession diretamente (caso cookie já exista)
        const { data: existingSession } = await supabase.auth.getSession();
        if (existingSession?.session) {
          console.log('[VORAXIS callback] Existing session found! Redirecting...');
          window.location.replace('/dashboard');
          return;
        }

        // Sem sessão encontrada
        console.error('[VORAXIS callback] No session found after all attempts');
        setStatus('Falha na autenticação. Sem sessão encontrada.');
        setDetail('Tente novamente. Se o problema persistir, verifique as configurações do Supabase.');
        setTimeout(() => {
          window.location.href = '/login?error=no_session';
        }, 4000);

      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : String(e);
        console.error('[VORAXIS callback] Unexpected exception:', e);
        setStatus('Erro inesperado.');
        setDetail(message);
        setTimeout(() => {
          window.location.href = '/login?error=exception';
        }, 3000);
      }
    };

    handleCallback();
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
      padding: '24px',
      textAlign: 'center',
    }}>
      <div style={{
        width: 48, height: 48, border: '3px solid #7c3aed',
        borderTopColor: 'transparent', borderRadius: '50%',
        animation: 'spin 1s linear infinite',
      }} />
      <p style={{ color: '#a855f7', fontSize: '18px', fontWeight: 700 }}>
        {status}
      </p>
      {detail && (
        <p style={{ color: '#f87171', fontSize: '13px', maxWidth: '360px', lineHeight: 1.5 }}>
          {detail}
        </p>
      )}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
