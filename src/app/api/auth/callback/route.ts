import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const errorParam = url.searchParams.get('error');
  const errorDesc = url.searchParams.get('error_description');

  const loginUrl = new URL('/login', request.url);

  // ── Erro OAuth explícito ─────────────────────────────────────────────────
  if (errorParam) {
    console.error('[VORAXIS callback] OAuth error:', errorParam, errorDesc);
    loginUrl.searchParams.set('error', errorParam);
    return NextResponse.redirect(loginUrl);
  }

  // ── Sem code ─────────────────────────────────────────────────────────────
  if (!code) {
    console.error('[VORAXIS callback] Sem code na URL:', url.toString());
    loginUrl.searchParams.set('error', 'no_code');
    return NextResponse.redirect(loginUrl);
  }

  try {
    const cookieStore = await cookies();

    // Lê o verifier salvo pelo /api/pkce-store
    const verifier = cookieStore.get('pkce_verifier')?.value;
    console.log('[VORAXIS callback] verifier do cookie:', verifier ? verifier.slice(0,12)+'...' : 'NÃO ENCONTRADO');

    if (!verifier) {
      console.error('[VORAXIS callback] pkce_verifier não encontrado nos cookies');
      loginUrl.searchParams.set('error', 'no_verifier');
      return NextResponse.redirect(loginUrl);
    }

    // Cria cliente Supabase SSR com cookies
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
              cookieStore.set(name, value, options);
            });
          },
        },
      }
    );

    // Injeta o verifier no storage interno do Supabase para que exchangeCodeForSession funcione
    // O Supabase SSR usa cookies como storage — precisamos injetar o verifier corretamente
    const projectRef = process.env.NEXT_PUBLIC_SUPABASE_URL!
      .replace('https://', '')
      .split('.')[0];
    const verifierCookieName = `sb-${projectRef}-auth-token-code-verifier`;

    // Seta o cookie do verifier no formato que o Supabase SSR espera
    cookieStore.set(verifierCookieName, verifier, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60,
    });

    console.log('[VORAXIS callback] Trocando code por sessão...');
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      console.error('[VORAXIS callback] Erro no exchange:', error.message, error);
      loginUrl.searchParams.set('error', 'exchange_failed');
      loginUrl.searchParams.set('msg', error.message);
      return NextResponse.redirect(loginUrl);
    }

    if (!data.session) {
      console.error('[VORAXIS callback] Exchange OK mas sem sessão');
      loginUrl.searchParams.set('error', 'no_session');
      return NextResponse.redirect(loginUrl);
    }

    console.log('[VORAXIS callback] ✓ Sessão criada! user:', data.session.user.email);

    // Limpa o cookie do verifier
    const response = NextResponse.redirect(new URL('/dashboard', request.url));
    response.cookies.delete('pkce_verifier');
    return response;

  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('[VORAXIS callback] Exceção:', msg);
    loginUrl.searchParams.set('error', 'exception');
    loginUrl.searchParams.set('msg', msg);
    return NextResponse.redirect(loginUrl);
  }
}
