'use client';

// Este componente redireciona para /api/auth/callback preservando todos os
// query params (?code=, ?error=, etc.) que o Supabase enviou de volta.
// O processamento real (exchangeCodeForSession) acontece no Route Handler SSR.
import { useEffect } from 'react';

export default function CallbackPage() {
  useEffect(() => {
    // Pega todos os query params da URL atual (ex: ?code=xxx&state=yyy)
    const search = window.location.search;
    window.location.replace('/api/auth/callback' + search);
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
    }}>
      <div style={{
        width: 52, height: 52,
        border: '3px solid #7c3aed',
        borderTopColor: 'transparent',
        borderRadius: '50%',
        animation: 'spin 0.9s linear infinite',
      }} />
      <p style={{ color: '#a855f7', fontSize: '18px', fontWeight: 700 }}>
        Finalizando login...
      </p>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
