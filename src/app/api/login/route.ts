import { NextResponse } from 'next/server';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const errorParam = url.searchParams.get('error') || '';

  const errorMessages: Record<string, string> = {
    exchange_failed: 'Falha ao processar autenticação. Tente novamente.',
    no_session: 'Sessão não criada. Tente novamente.',
    no_auth_data: 'Nenhum dado de autenticação recebido.',
    no_code: 'Código OAuth não encontrado.',
    exception: 'Erro inesperado. Tente novamente.',
  };
  const errorMsg = errorParam ? (errorMessages[errorParam] || `Erro: ${errorParam}`) : '';

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>VORAXIS — Login</title>
  <link rel="manifest" href="/manifest.json"/>
  <meta name="theme-color" content="#0a0a0f"/>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{background:#0a0a0f;color:#e2e2f0;font-family:system-ui,sans-serif;min-height:100vh;display:flex;align-items:center;justify-content:center}
    .wrap{width:100%;max-width:420px;padding:24px}
    .logo{display:flex;flex-direction:column;align-items:center;margin-bottom:48px;text-align:center}
    .logo-icon{width:80px;height:80px;border-radius:16px;background:#111118;border:1px solid rgba(124,58,237,0.4);display:flex;align-items:center;justify-content:center;margin:0 auto 20px;font-size:40px;font-weight:900;color:#a855f7}
    h1{font-size:36px;font-weight:900;letter-spacing:-1px;color:#e2e2f0}
    .sub{color:#888898;font-size:14px;margin-top:6px}
    .feats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:32px}
    .feat{background:#111118;border:1px solid #2a2a3a;border-radius:12px;padding:16px 8px;display:flex;flex-direction:column;align-items:center;gap:8px;font-size:11px;color:#888898}
    .card{background:#111118;border:1px solid #2a2a3a;border-radius:16px;padding:24px}
    .hint{color:#888898;font-size:14px;text-align:center;margin-bottom:20px}
    #btn{width:100%;padding:14px;background:#7c3aed;color:#fff;border:none;border-radius:10px;font-size:15px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;transition:background 0.2s}
    #btn:hover{background:#a855f7}
    #btn:disabled{opacity:0.6;cursor:not-allowed}
    .err{background:rgba(220,38,38,0.1);border:1px solid rgba(220,38,38,0.3);border-radius:8px;padding:10px 14px;color:#fca5a5;font-size:13px;text-align:center;margin-bottom:16px;${errorMsg ? '' : 'display:none'}}
    .foot{color:#888898;font-size:12px;text-align:center;margin-top:20px}
    @keyframes spin{to{transform:rotate(360deg)}}
    .spinner{width:18px;height:18px;border:2px solid rgba(255,255,255,0.3);border-top-color:#fff;border-radius:50%;animation:spin 0.8s linear infinite;display:inline-block}
  </style>
</head>
<body>
<div class="wrap">
  <div class="logo">
    <div class="logo-icon">V</div>
    <h1>VORAXIS</h1>
    <p class="sub">Sistema de Fichas de RPG</p>
  </div>
  <div class="feats">
    <div class="feat"><span>⚔️</span><span>Fichas RPG</span></div>
    <div class="feat"><span>🛡️</span><span>Offline-First</span></div>
    <div class="feat"><span>⚡</span><span>Sync Auto</span></div>
  </div>
  <div class="card">
    <p class="hint">Faça login com sua conta Google para acessar suas fichas</p>
    <div class="err" id="err">${errorMsg ? `⚠️ ${errorMsg}` : ''}</div>
    <button id="btn" onclick="doLogin()">
      <svg width="20" height="20" viewBox="0 0 24 24">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
      </svg>
      Entrar com Google
    </button>
  </div>
  <p class="foot">Qualquer conta Google pode acessar o VORAXIS</p>
</div>

<script>
var SUPABASE_URL = '${SUPABASE_URL}';
var SUPABASE_ANON_KEY = '${SUPABASE_ANON_KEY}';

// ── PKCE helpers (Web Crypto API — disponível em todos browsers modernos) ───
function generateRandomString(len) {
  var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  var arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, function(b){ return chars[b % chars.length]; }).join('');
}

async function sha256(str) {
  var data = new TextEncoder().encode(str);
  return crypto.subtle.digest('SHA-256', data);
}

function base64url(buf) {
  var b = new Uint8Array(buf), str = '';
  for (var i = 0; i < b.length; i++) str += String.fromCharCode(b[i]);
  return btoa(str).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=/g,'');
}

async function doLogin() {
  var btn = document.getElementById('btn');
  var errEl = document.getElementById('err');
  errEl.style.display = 'none';
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>&nbsp; Redirecionando...';

  try {
    // 1. Gera verifier + challenge
    var verifier = generateRandomString(64);
    var challenge = base64url(await sha256(verifier));

    console.log('[VORAXIS] verifier gerado:', verifier.slice(0,12)+'...');
    console.log('[VORAXIS] challenge:', challenge.slice(0,12)+'...');

    // 2. Envia verifier para o servidor via POST /api/pkce-store
    //    O servidor salva em cookie HttpOnly para o callback ler
    var storeResp = await fetch('/api/pkce-store', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verifier: verifier }),
      credentials: 'same-origin',
    });

    if (!storeResp.ok) {
      throw new Error('Falha ao salvar PKCE state: ' + storeResp.status);
    }

    console.log('[VORAXIS] verifier salvo no cookie HttpOnly');

    // Salva também no localStorage como backup (lido pelo /auth/callback)
    try { localStorage.setItem('voraxis_pkce_verifier', verifier); } catch(e) {}

    // 3. Redireciona para Supabase com PKCE
    var redirectTo = window.location.origin + '/auth/callback';
    var params = new URLSearchParams({
      provider: 'google',
      redirect_to: redirectTo,
      code_challenge: challenge,
      code_challenge_method: 'S256'
    });

    var authUrl = SUPABASE_URL + '/auth/v1/authorize?' + params.toString();
    console.log('[VORAXIS] Authorize URL pronta, redirecionando...');
    window.location.href = authUrl;

  } catch(e) {
    console.error('[VORAXIS] Erro no login:', e);
    errEl.textContent = '⚠️ ' + (e.message || String(e));
    errEl.style.display = 'block';
    btn.disabled = false;
    btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg> Entrar com Google';
  }
}
</script>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-cache',
    },
  });
}
