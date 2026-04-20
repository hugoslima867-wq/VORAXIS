import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const errorParam = url.searchParams.get('error');
  const errorDesc = url.searchParams.get('error_description');

  // ── LOG: entrada ─────────────────────────────────────────────────────────
  console.log('[VORAXIS api/callback] ====== INÍCIO ======');
  console.log('[VORAXIS api/callback] CODE:', code ? code.slice(0, 12) + '...' : 'AUSENTE');
  console.log('[VORAXIS api/callback] ERROR_PARAM:', errorParam || 'nenhum');

  const loginUrl = new URL('/login', request.url);

  if (errorParam) {
    console.error('[VORAXIS api/callback] OAuth error:', errorParam, errorDesc);
    loginUrl.searchParams.set('error', errorParam);
    return NextResponse.redirect(loginUrl);
  }

  if (!code) {
    console.error('[VORAXIS api/callback] Sem code — URL completa:', url.toString());
    loginUrl.searchParams.set('error', 'no_code');
    return NextResponse.redirect(loginUrl);
  }

  try {
    const cookieStore = await cookies();

    // ── LOG: todos os cookies recebidos ──────────────────────────────────
    const allCookies = cookieStore.getAll();
    console.log('[VORAXIS api/callback] COOKIES recebidos:', allCookies.map(c => c.name).join(', ') || 'NENHUM');

    const verifier = cookieStore.get('pkce_verifier')?.value;
    console.log('[VORAXIS api/callback] pkce_verifier:', verifier ? verifier.slice(0, 12) + '... (len=' + verifier.length + ')' : 'NÃO ENCONTRADO');

    if (!verifier) {
      console.error('[VORAXIS api/callback] FALHA: pkce_verifier ausente nos cookies');
      // Mostra página de erro descritiva em vez de redirecionar silenciosamente
      return new Response(`
        <!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"/>
        <title>VORAXIS — Erro de Auth</title>
        <style>body{background:#0a0a0f;color:#e2e2f0;font-family:system-ui;display:flex;
        align-items:center;justify-content:center;min-height:100vh;flex-direction:column;gap:16px}
        h2{color:#f87171}pre{background:#111118;padding:16px;border-radius:8px;color:#fcd34d;
        font-size:12px;max-width:600px;overflow:auto}a{color:#a855f7}</style></head>
        <body>
        <h2>⚠️ Erro: PKCE verifier não encontrado</h2>
        <p>O cookie <code>pkce_verifier</code> não chegou no callback.</p>
        <pre>Cookies recebidos: ${allCookies.map(c => c.name).join(', ') || 'NENHUM'}
Code recebido: ${code.slice(0, 12)}...
URL: ${url.toString()}</pre>
        <p>Possível causa: cookie bloqueado pelo browser ou expirado.</p>
        <a href="/login">← Tentar novamente</a>
        </body></html>
      `, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }

    // ── Cria cliente Supabase SSR ─────────────────────────────────────────
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              try { cookieStore.set(name, value, options); } catch { /* readonly ctx */ }
            });
          },
        },
      }
    );

    // ── Injeta verifier no formato esperado pelo Supabase SSR ─────────────
    const projectRef = process.env.NEXT_PUBLIC_SUPABASE_URL!
      .replace('https://', '')
      .split('.')[0];
    const verifierCookieName = `sb-${projectRef}-auth-token-code-verifier`;

    console.log('[VORAXIS api/callback] Injetando verifier como cookie:', verifierCookieName);
    try {
      cookieStore.set(verifierCookieName, verifier, {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/',
        maxAge: 60,
      });
    } catch (e) {
      console.warn('[VORAXIS api/callback] Aviso ao setar verifier cookie:', e);
    }

    // ── Troca code por sessão ─────────────────────────────────────────────
    console.log('[VORAXIS api/callback] Chamando exchangeCodeForSession...');
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    // ── LOG: resultado completo ───────────────────────────────────────────
    console.log('[VORAXIS api/callback] EXCHANGE RESULT:', {
      hasSession: !!data?.session,
      hasUser: !!data?.session?.user,
      userEmail: data?.session?.user?.email || 'N/A',
      error: error ? { message: error.message, status: error.status, name: error.name } : null,
    });

    if (error) {
      console.error('[VORAXIS api/callback] EXCHANGE ERROR completo:', JSON.stringify(error));
      return new Response(`
        <!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"/>
        <title>VORAXIS — Erro de Auth</title>
        <style>body{background:#0a0a0f;color:#e2e2f0;font-family:system-ui;display:flex;
        align-items:center;justify-content:center;min-height:100vh;flex-direction:column;gap:16px}
        h2{color:#f87171}pre{background:#111118;padding:16px;border-radius:8px;color:#fcd34d;
        font-size:12px;max-width:600px;overflow:auto}a{color:#a855f7}</style></head>
        <body>
        <h2>⚠️ Erro no exchange do código OAuth</h2>
        <pre>Mensagem: ${error.message}
Status: ${error.status}
Nome: ${error.name}
Code usado: ${code.slice(0, 20)}...</pre>
        <a href="/login">← Tentar novamente</a>
        </body></html>
      `, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }

    if (!data?.session) {
      console.error('[VORAXIS api/callback] Exchange OK mas data.session é nulo');
      return new Response(`
        <!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"/>
        <title>VORAXIS — Erro</title>
        <style>body{background:#0a0a0f;color:#e2e2f0;font-family:system-ui;display:flex;
        align-items:center;justify-content:center;min-height:100vh;flex-direction:column;gap:16px}
        h2{color:#f87171}a{color:#a855f7}</style></head>
        <body><h2>⚠️ Sessão não criada</h2>
        <p>Exchange OK mas sessão não retornada. Verifique logs do servidor.</p>
        <a href="/login">← Tentar novamente</a></body></html>
      `, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }

    console.log('[VORAXIS api/callback] ✓ SUCESSO! user:', data.session.user.email);

    const response = NextResponse.redirect(new URL('/dashboard', request.url));
    response.cookies.delete('pkce_verifier');
    return response;

  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const stack = e instanceof Error ? e.stack : '';
    console.error('[VORAXIS api/callback] EXCEÇÃO:', msg, stack);
    return new Response(`
      <!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"/>
      <title>VORAXIS — Erro</title>
      <style>body{background:#0a0a0f;color:#e2e2f0;font-family:system-ui;display:flex;
      align-items:center;justify-content:center;min-height:100vh;flex-direction:column;gap:16px}
      h2{color:#f87171}pre{background:#111118;padding:16px;border-radius:8px;color:#fcd34d;font-size:12px}
      a{color:#a855f7}</style></head>
      <body><h2>⚠️ Erro inesperado no callback</h2>
      <pre>${msg}</pre>
      <a href="/login">← Tentar novamente</a></body></html>
    `, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
}
