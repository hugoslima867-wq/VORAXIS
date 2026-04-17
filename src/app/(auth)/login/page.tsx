import LoginClient from './LoginClient';

// Página de login — renderiza o componente client-side
// O LoginClient usa 'use client' e importação dinâmica do Supabase
// para garantir que o PKCE code_verifier seja salvo no mesmo localStorage
// que o callback vai ler.
export default function LoginPage() {
  return <LoginClient />;
}
