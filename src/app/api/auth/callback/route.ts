import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// The session cookie key = sb-{projectRef}-auth-token
// Derived from: `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`
// = "sb-bsuqboikcqmcalkjprhr-auth-token"
// This MUST match what @supabase/supabase-js uses: `sb-${baseUrl.hostname.split('.')[0]}-auth-token`
function getProjectRef(): string {
  return new URL(SUPABASE_URL).hostname.split('.')[0];
}
function getSessionCookieKey(): string {
  return `sb-${getProjectRef()}-auth-token`;
}

export async function GET(request: NextRequest) {
  console.log('CALLBACK HIT');

  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const errorParam = url.searchParams.get('error');
  const errorDesc = url.searchParams.get('error_description');

  console.log('[VORAXIS callback] ====== INÍCIO ======');
  console.log('[VORAXIS callback] URL:', url.toString());
  console.log('[VORAXIS callback] CODE:', code ? code.slice(0, 12) + '...' : 'AUSENTE');
  console.log('[VORAXIS callback] ERROR_PARAM:', errorParam || 'nenhum');

  const loginUrl = new URL('/login', request.url);

  if (errorParam) {
    console.error('[VORAXIS callback] OAuth error:', errorParam, errorDesc);
    loginUrl.searchParams.set('error', errorParam);
    return NextResponse.redirect(loginUrl);
  }

  if (!code) {
    console.error('[VORAXIS callback] Sem code');
    loginUrl.searchParams.set('error', 'no_code');
    return NextResponse.redirect(loginUrl);
  }

  try {
    // ── Antes de ler cookies ──────────────────────────────────────────────
    console.log('[VORAXIS callback] Lendo cookies...');
    const cookieStore = await cookies();

    const allCookies = cookieStore.getAll();
    console.log('[VORAXIS callback] Cookies recebidos:', allCookies.map(c => c.name).join(', ') || 'NENHUM');

    const verifier = cookieStore.get('pkce_verifier')?.value;
    console.log('[VORAXIS callback] pkce_verifier:', verifier
      ? `${verifier.slice(0, 12)}... (len=${verifier.length})`
      : 'NÃO ENCONTRADO');

    if (!verifier) {
      console.error('[VORAXIS callback] FALHA: pkce_verifier ausente nos cookies');
      return new Response(errorPage(
        '⚠️ Erro: Verificador PKCE não encontrado',
        `O cookie <code>pkce_verifier</code> não chegou no callback.<br>
         <b>Cookies recebidos:</b> ${allCookies.map(c => c.name).join(', ') || 'NENHUM'}<br>
         <b>Code recebido:</b> ${code.slice(0, 12)}...<br>
         Provável causa: cross-site redirect bloqueou o cookie (SameSite) ou a sessão expirou.`
      ), { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }

    // ── Antes de criar o cliente Supabase ─────────────────────────────────
    console.log('[VORAXIS callback] Chamando troca PKCE direto na API Supabase...');
    console.log('[VORAXIS callback] SUPABASE_URL definida:', !!SUPABASE_URL);
    console.log('[VORAXIS callback] SUPABASE_KEY definida:', !!SUPABASE_ANON_KEY);
    console.log('[VORAXIS callback] Verifier que será usado:', verifier.slice(0, 12) + '...');

    // ── Antes do exchange ─────────────────────────────────────────────────
    // Chama diretamente o endpoint do Supabase, sem depender do SSR cookie adapter.
    // Isso elimina a dependência do cookie storage interno do @supabase/ssr.
    console.log('[VORAXIS callback] POST /auth/v1/token?grant_type=pkce ...');

    const tokenResp = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=pkce`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        auth_code: code,
        code_verifier: verifier,
      }),
    });

    const tokenData = await tokenResp.json();

    console.log('[VORAXIS callback] Token response status:', tokenResp.status);
    console.log('[VORAXIS callback] Token response keys:', Object.keys(tokenData).join(', '));

    if (!tokenResp.ok || tokenData.error || tokenData.error_code) {
      const errMsg = tokenData.msg || tokenData.error_description || tokenData.error || `HTTP ${tokenResp.status}`;
      const errCode = tokenData.error_code || tokenData.error || tokenResp.status;
      console.error('[VORAXIS callback] EXCHANGE ERROR:', errCode, '-', errMsg);

      return new Response(errorPage(
        '⚠️ Falha no exchange do código OAuth',
        `<b>Erro:</b> ${errMsg}<br>
         <b>Código:</b> ${errCode}<br>
         <b>HTTP status:</b> ${tokenResp.status}<br>
         <small>Verifique o Site URL e Redirect URLs no painel do Supabase.</small>`
      ), { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }

    // ── Exchange bem-sucedido ─────────────────────────────────────────────
    const { access_token, refresh_token, expires_at, expires_in, user } = tokenData;

    if (!access_token || !refresh_token) {
      console.error('[VORAXIS callback] Exchange OK mas tokens ausentes. Keys:', Object.keys(tokenData).join(', '));
      return new Response(errorPage(
        '⚠️ Tokens ausentes na resposta',
        `Exchange retornou status ${tokenResp.status} mas sem access_token ou refresh_token.<br>
         Campos recebidos: ${Object.keys(tokenData).join(', ')}`
      ), { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }

    console.log('[VORAXIS callback] ✓ SUCESSO! user:', user?.email || 'N/A');

    // ── Monta a sessão no formato que o @supabase/ssr espera ─────────────
    // O SSR lê o token do cookie "sb-{projectRef}-auth-token"
    // O valor é um JSON stringificado com access_token, refresh_token, etc.
    const session = {
      access_token,
      refresh_token,
      expires_at: expires_at ?? Math.floor(Date.now() / 1000) + (expires_in ?? 3600),
      expires_in: expires_in ?? 3600,
      token_type: tokenData.token_type ?? 'bearer',
      user: user ?? null,
    };

    const sessionStr = JSON.stringify(session);

    // Build redirect response
    const response = NextResponse.redirect(new URL('/dashboard', request.url));

    // Set session cookies on the response
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
      maxAge: 60 * 60 * 24 * 365, // 1 year
    };

    // Set the session cookie with the exact key that @supabase/supabase-js / @supabase/ssr uses:
    // `sb-${projectRef}-auth-token`  (derived from the Supabase project URL)
    const sessionCookieKey = getSessionCookieKey();
    console.log('[VORAXIS callback] Gravando sessão em cookie:', sessionCookieKey);

    // The SSR library reads raw JSON strings (getItemAsync does JSON.parse)
    // No base64 encoding needed — raw JSON is accepted as-is
    response.cookies.set(sessionCookieKey, sessionStr, cookieOptions);

    // Clean up the PKCE verifier cookie
    response.cookies.set('pkce_verifier', '', { maxAge: 0, path: '/' });

    console.log('[VORAXIS callback] Redirecionando para /dashboard...');
    return response;

  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const stack = e instanceof Error ? (e.stack || '') : '';
    console.error('[VORAXIS callback] EXCEÇÃO:', msg);
    console.error('[VORAXIS callback] STACK:', stack.split('\n').slice(0, 5).join('\n'));

    return new Response(errorPage(
      '⚠️ Erro inesperado no callback',
      `<pre style="white-space:pre-wrap;word-break:break-all;font-size:11px">${msg}</pre>`
    ), { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
}

function errorPage(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>VORAXIS — Erro Auth</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{background:#0a0a0f;color:#e2e2f0;font-family:system-ui,sans-serif;
      display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px}
    .card{background:#111118;border:1px solid rgba(248,113,113,0.3);border-radius:16px;
      padding:32px;max-width:580px;width:100%}
    h2{color:#f87171;font-size:18px;margin-bottom:16px}
    p,small{color:#aaa8c8;font-size:14px;line-height:1.7}
    code{background:#0a0a0f;color:#fcd34d;padding:2px 6px;border-radius:4px;font-size:12px}
    pre{background:#0a0a0f;color:#fcd34d;padding:12px;border-radius:6px;
      overflow:auto;margin-top:8px;font-size:11px;max-height:200px}
    b{color:#e2e2f0}
    a{color:#a855f7;text-decoration:none;margin-top:20px;display:inline-block;font-size:14px}
    a:hover{text-decoration:underline}
  </style>
</head>
<body>
  <div class="card">
    <h2>${title}</h2>
    <p>${body}</p>
    <a href="/login">← Tentar novamente</a>
  </div>
</body>
</html>`;
}
