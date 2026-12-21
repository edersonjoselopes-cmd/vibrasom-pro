'use strict';

/**
 * VibraSom PRO — Criação de Checkout Oficial do Mercado Pago (Conta PJ)
 * Endpoint: POST /api/criar-checkout
 * Recebe { plano: 'mensal' | 'anual' } + Bearer token do Supabase Auth.
 * - Mensal (R$ 29,90/mês): assinatura recorrente via POST /preapproval
 * - Anual  (R$ 197,00/ano): Checkout Pro (Pix/Cartão parcelado) via POST /checkout/preferences
 */

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store');
}

function getHeader(req, name) {
  const headers = req.headers || {};
  const target = name.toLowerCase();
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === target) {
      const val = headers[key];
      return Array.isArray(val) ? val[0] : String(val || '');
    }
  }
  return '';
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'object') return req.body;
  try {
    return JSON.parse(req.body);
  } catch {
    return {};
  }
}

function resolveAppUrl(req) {
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl) return envUrl;
  const proto = getHeader(req, 'x-forwarded-proto') || 'https';
  const host = getHeader(req, 'x-forwarded-host') || getHeader(req, 'host') || 'vibrasom-pro.vercel.app';
  return `${proto}://${host}`.replace(/\/+$/, '');
}

module.exports = async function handler(req, res) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido. Use POST.' });
    return;
  }

  // 1. Exige usuário autenticado via JWT Bearer do Supabase
  const authHeader = getHeader(req, 'authorization');
  if (!/^Bearer\s+/i.test(authHeader)) {
    res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Faça login para assinar o VibraSom PRO.'
    });
    return;
  }
  const accessToken = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!accessToken) {
    res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Faça login para assinar o VibraSom PRO.'
    });
    return;
  }

  // 2. Verifica variáveis obrigatórias
  const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const mpAccessToken = (process.env.MP_ACCESS_TOKEN || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    res.status(503).json({
      error: 'SUPABASE_NOT_CONFIGURED',
      message: 'Supabase ainda não configurado na Vercel (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).'
    });
    return;
  }

  if (!mpAccessToken) {
    res.status(503).json({
      error: 'MP_NOT_CONFIGURED',
      message: 'Mercado Pago ainda não configurado na Vercel (defina MP_ACCESS_TOKEN).'
    });
    return;
  }

  // 3. Valida plano solicitado
  const body = parseBody(req);
  const plano = typeof body.plano === 'string' ? body.plano.trim().toLowerCase() : '';
  if (plano !== 'mensal' && plano !== 'anual') {
    res.status(400).json({
      error: 'INVALID_PLAN',
      message: 'Informe o plano desejado: "mensal" ou "anual".'
    });
    return;
  }

  // 4. Valida usuário no Supabase Auth
  let user;
  try {
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${accessToken}`
      }
    });
    if (!userRes.ok) {
      res.status(401).json({
        error: 'INVALID_TOKEN',
        message: 'Sessão expirada ou inválida. Faça login novamente.'
      });
      return;
    }
    user = await userRes.json();
    if (!user || !user.id || !user.email) {
      res.status(401).json({
        error: 'INVALID_TOKEN',
        message: 'Não foi possível identificar sua conta. Faça login novamente.'
      });
      return;
    }
  } catch (err) {
    res.status(500).json({
      error: 'AUTH_CHECK_FAILED',
      message: 'Falha ao validar sua sessão no Supabase.'
    });
    return;
  }

  const email = String(user.email).trim().toLowerCase();
  const appUrl = resolveAppUrl(req);
  const mpApiBase = (process.env.MP_API_BASE || 'https://api.mercadopago.com').trim().replace(/\/+$/, '');
  const externalReference = JSON.stringify({
    user_id: user.id,
    email,
    cycle: plano
  });

  try {
    let endpoint;
    let payload;

    if (plano === 'mensal') {
      endpoint = `${mpApiBase}/preapproval`;
      payload = {
        reason: 'VibraSom PRO — Assinatura Mensal',
        external_reference: externalReference,
        payer_email: email,
        auto_recurring: {
          frequency: 1,
          frequency_type: 'months',
          transaction_amount: 29.90,
          currency_id: 'BRL'
        },
        back_url: `${appUrl}/?pagamento=sucesso`
      };
    } else {
      endpoint = `${mpApiBase}/checkout/preferences`;
      payload = {
        items: [
          {
            title: 'VibraSom PRO — Plano Anual (12 meses)',
            quantity: 1,
            unit_price: 197.00,
            currency_id: 'BRL'
          }
        ],
        payer: {
          email
        },
        external_reference: externalReference,
        notification_url: `${appUrl}/api/webhook-mp`,
        back_urls: {
          success: `${appUrl}/?pagamento=sucesso`,
          pending: `${appUrl}/?pagamento=pendente`,
          failure: `${appUrl}/?pagamento=erro`
        },
        auto_return: 'approved'
      };
    }

    const mpRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mpAccessToken}`
      },
      body: JSON.stringify(payload)
    });

    const mpData = await mpRes.json().catch(() => ({}));

    if (!mpRes.ok || !mpData.init_point) {
      console.error('[criar-checkout] Erro Mercado Pago', {
        plano,
        status: mpRes.status,
        message: mpData.message || mpData.error || 'sem init_point'
      });
      res.status(502).json({
        error: 'MP_CHECKOUT_ERROR',
        message: mpData.message || 'Não foi possível gerar o link de pagamento no Mercado Pago agora.'
      });
      return;
    }

    console.log('[criar-checkout] Checkout criado', {
      plano,
      user_id: user.id,
      mp_id: mpData.id || null
    });

    res.status(200).json({
      checkout_url: mpData.init_point,
      id: mpData.id || null,
      plano
    });
  } catch (err) {
    console.error('[criar-checkout] Falha interna:', err && err.message ? err.message : err);
    res.status(500).json({
      error: 'CHECKOUT_INTERNAL_ERROR',
      message: 'Erro interno ao conectar ao Mercado Pago. Tente novamente.'
    });
  }
};
