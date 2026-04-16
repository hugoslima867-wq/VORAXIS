// Redireciona para o login HTML puro (sem hydration issues do Next.js 16)
import { redirect } from 'next/navigation';

export default function LoginPage() {
  redirect('/login-direct.html');
}
