'use client';

import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Loader2, Sword, Shield, Zap } from 'lucide-react';

export default function LoginPage() {
  const { signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (e) {
      setError('Falha ao iniciar login. Tente novamente.');
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md px-6 animate-fade-in">
      {/* Logo / Header */}
      <div className="text-center mb-12">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-voraxis-surface border border-voraxis-accent/40 mb-6 shadow-lg shadow-voraxis-accent/10">
          <span className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-br from-voraxis-accent to-voraxis-accent-light">
            V
          </span>
        </div>
        <h1 className="text-4xl font-black tracking-tight text-voraxis-text mb-2">
          VORAXIS
        </h1>
        <p className="text-voraxis-muted text-sm">
          Sistema de Fichas de RPG
        </p>
      </div>

      {/* Features */}
      <div className="grid grid-cols-3 gap-3 mb-10">
        {[
          { icon: Sword, label: 'Fichas RPG', color: 'text-red-400' },
          { icon: Shield, label: 'Offline-First', color: 'text-blue-400' },
          { icon: Zap, label: 'Sync Auto', color: 'text-yellow-400' },
        ].map(({ icon: Icon, label, color }) => (
          <div key={label} className="voraxis-card flex flex-col items-center gap-2 py-4">
            <Icon className={`w-5 h-5 ${color}`} />
            <span className="text-xs text-voraxis-muted">{label}</span>
          </div>
        ))}
      </div>

      {/* Card de login */}
      <div className="voraxis-card space-y-4">
        <p className="text-center text-sm text-voraxis-muted">
          Faça login com sua conta Google para acessar suas fichas
        </p>

        {error && (
          <div className="bg-voraxis-red/10 border border-voraxis-red/30 rounded-lg px-3 py-2 text-red-400 text-sm text-center">
            {error}
          </div>
        )}

        <button
          onClick={handleLogin}
          disabled={loading}
          className="voraxis-btn-primary w-full justify-center py-3"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
          )}
          {loading ? 'Redirecionando...' : 'Entrar com Google'}
        </button>
      </div>

      <p className="text-center text-xs text-voraxis-muted mt-6">
        Qualquer conta Google pode acessar o VORAXIS
      </p>
    </div>
  );
}
