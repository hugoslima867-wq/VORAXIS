import { redirect } from 'next/navigation';

// Redireciona /login para /api/login (Route Handler que serve HTML puro)
// Isso contorna o problema de hidratação do Next.js 16 + React 19
export default function LoginPage() {
  redirect('/api/login');
}
