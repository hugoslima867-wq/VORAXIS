import { NextRequest, NextResponse } from 'next/server';

// Salva o PKCE code_verifier em cookie HttpOnly para o callback server-side ler
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const verifier = body?.verifier;

    if (!verifier || typeof verifier !== 'string' || verifier.length < 32) {
      return NextResponse.json({ error: 'verifier inválido' }, { status: 400 });
    }

    const response = NextResponse.json({ ok: true });

    // Cookie HttpOnly — não acessível por JS, mas enviado automaticamente no callback
    response.cookies.set('pkce_verifier', verifier, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 10, // 10 minutos — suficiente para o fluxo OAuth
    });

    return response;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
