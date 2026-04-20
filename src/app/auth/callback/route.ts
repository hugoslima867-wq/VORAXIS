import { NextRequest, NextResponse } from 'next/server';

// Route Handler server-side — redireciona imediatamente para /api/auth/callback
// preservando todos os query params (?code=, ?error=, etc.)
// Resolve o problema de hidratação: não usa React, executa no servidor.
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  // Copia todos os query params para a rota da API
  const apiCallbackUrl = new URL('/api/auth/callback', url.origin);
  url.searchParams.forEach((value, key) => {
    apiCallbackUrl.searchParams.set(key, value);
  });

  console.log('[VORAXIS /auth/callback] Redirecionando para:', apiCallbackUrl.toString());

  // 307 preserva cookies e método
  return NextResponse.redirect(apiCallbackUrl, { status: 307 });
}
