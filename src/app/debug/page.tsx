'use client';

import { useEffect, useState } from 'react';

export default function DebugPage() {
  const [info, setInfo] = useState<Record<string, string>>({});
  const [oauthUrl, setOauthUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setInfo({
      supabase_url: process.env.NEXT_PUBLIC_SUPABASE_URL || 'NÃO DEFINIDO',
      anon_key_inicio: (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').slice(0, 30) + '...',
      origin: window.location.origin,
      redirect_to: `${window.location.origin}/auth/callback`,
    });
  }, []);

  const testOAuth = async () => {
    setError('');
    try {
      const { createClient } = await import('@/lib/supabase/client');
      const supabase = createClient();

      const { data, error: e } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          skipBrowserRedirect: true,
        },
      });

      if (e) {
        setError('ERRO: ' + e.message);
        return;
      }

      if (data?.url) {
        setOauthUrl(data.url);
      } else {
        setError('Nenhuma URL retornada');
      }
    } catch (ex) {
      setError('EXCEÇÃO: ' + String(ex));
    }
  };

  return (
    <div style={{ background: '#0a0a0f', color: '#e2e2f0', padding: 24, fontFamily: 'monospace', minHeight: '100vh' }}>
      <h1 style={{ color: '#a855f7', marginBottom: 24 }}>VORAXIS — Debug OAuth</h1>

      <h2 style={{ color: '#888', fontSize: 14, marginBottom: 8 }}>Variáveis de ambiente:</h2>
      <pre style={{ background: '#111118', padding: 16, borderRadius: 8, marginBottom: 24, fontSize: 12 }}>
        {JSON.stringify(info, null, 2)}
      </pre>

      <button
        onClick={testOAuth}
        style={{ background: '#7c3aed', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 8, cursor: 'pointer', marginBottom: 16 }}
      >
        Testar OAuth (sem redirecionar)
      </button>

      {error && (
        <div style={{ background: '#dc262620', border: '1px solid #dc2626', padding: 12, borderRadius: 8, color: '#f87171', marginBottom: 16 }}>
          {error}
        </div>
      )}

      {oauthUrl && (
        <div style={{ marginTop: 16 }}>
          <p style={{ color: '#4ade80', marginBottom: 8 }}>✅ URL OAuth gerada com sucesso!</p>
          <div style={{ background: '#111118', padding: 12, borderRadius: 8, wordBreak: 'break-all', fontSize: 11, marginBottom: 16 }}>
            {oauthUrl}
          </div>
          <a
            href={oauthUrl}
            style={{ background: '#16a34a', color: '#fff', padding: '10px 20px', borderRadius: 8, textDecoration: 'none', display: 'inline-block' }}
          >
            👉 Clique aqui para fazer login com Google
          </a>
        </div>
      )}
    </div>
  );
}
