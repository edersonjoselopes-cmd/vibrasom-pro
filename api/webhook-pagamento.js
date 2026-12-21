'use strict';

const crypto = require('crypto');
const { notifyAdmin } = require('./_notify-admin');

/**
 * VibraSom PRO — Webhook automático de pagamento
 * Endpoint: POST /api/webhook-pagamento?token=SEU_WEBHOOK_SECRET
 * Compatível com Kiwify, Mercado Pago, Asaas e Stripe.
 */

const APPROVED_EVENTS = new Set([
  'paid',
  'approved',
  'order_approved',
  'compra_aprovada',
  'subscription_renewed',
  'payment_confirmed',
  'payment_received',
  'checkout.session.completed',
  'invoice.paid',
  'invoice.payment_succeeded',
  'active'
]);

const PAST_DUE_EVENTS = new Set([
  'past_due',
  'payment_overdue',
  'subscription_late',
  'invoice.payment_failed',
  'overdue'
]);

const CANCELED_EVENTS = new Set([
  'refunded',
  'chargedback',
  'chargeback',
  'canceled',
  'cancelled',
  'subscription_canceled',
  'order_refunded',
  'payment_refunded',
  'payment_deleted',
  'customer.subscription.deleted',
  'rejected'
]);

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-webhook-token, x-webhook-secret, asaas-access-token, x-kiwify-signature');
  res.setHeader('Cache-Control', 'no-store');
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

function extractIncomingToken(req) {
  if (req.query && typeof req.query.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim();
  }
  try {
    const u = new URL(req.url || '', 'http://localhost');
    const q = u.searchParams.get('token');
    if (q && q.trim()) return q.trim();
  } catch {}

  const hToken =
    getHeader(req, 'x-webhook-token') ||
    getHeader(req, 'x-webhook-secret') ||
    getHeader(req, 'asaas-access-token') ||
    getHeader(req, 'x-kiwify-signature');
  if (hToken.trim()) return hToken.trim();

  const auth = getHeader(req, 'authorization');
  if (/^Bearer\s+/i.test(auth)) {
    return auth.replace(/^Bearer\s+/i, '').trim();
  }
  return '';
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ''), 'utf8');
  const bb = Buffer.from(String(b || ''), 'utf8');
  if (ba.length === 0 || ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function normalizeEmail(body) {
  const candidates = [
    body.email,
    body.Customer && body.Customer.email,
    body.customer && body.customer.email,
    body.payer && body.payer.email,
    body.payment && body.payment.customerEmail,
    body.payment && body.payment.customer && body.payment.customer.email,
    body.buyer && body.buyer.email,
    body.order && body.order.Customer && body.order.Customer.email,
    body.order && body.order.customer && body.order.customer.email,
    body.data && body.data.object && body.data.object.customer_details && body.data.object.customer_details.email,
    body.data && body.data.object && body.data.object.customer_email,
    body.data && body.data.object && body.data.object.receipt_email,
    body.data && body.data.email
  ];

  for (const val of candidates) {
    if (typeof val === 'string') {
      const cleaned = val.trim().toLowerCase();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
        return cleaned;
      }
    }
  }
  return '';
}

function detectProvider(body) {
  if (typeof body.payment_provider === 'string' && body.payment_provider.trim()) {
    return body.payment_provider.trim().toLowerCase();
  }
  if (body.Customer || body.webhook_event_type || body.order_status || body.Product) return 'kiwify';
  if (body.payment && (body.event === 'PAYMENT_CONFIRMED' || body.event === 'PAYMENT_RECEIVED' || body.event === 'PAYMENT_OVERDUE' || body.event === 'PAYMENT_REFUNDED' || body.event === 'PAYMENT_DELETED' || String(body.event || '').startsWith('PAYMENT_'))) {
    return 'asaas';
  }
  if (body.object === 'event' && body.data && body.data.object) return 'stripe';
  if (body.action && (body.type === 'payment' || String(body.action).startsWith('payment.'))) return 'mercadopago';
  if (body.payer || body.status_detail) return 'mercadopago';
  return 'webhook';
}

function extractRawEvent(body) {
  const candidates = [
    body.event,
    body.evento,
    body.webhook_event_type,
    body.order_status,
    body.subscription_status,
    body.status,
    body.action,
    body.type,
    body.payment && body.payment.status,
    body.data && body.data.status,
    body.data && body.data.object && body.data.object.status
  ];

  for (const val of candidates) {
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  return '';
}

function classifyEvent(body) {
  const candidates = [
    body.webhook_event_type,
    body.order_status,
    body.event,
    body.evento,
    body.subscription_status,
    body.type,
    body.action,
    body.status,
    body.payment && body.payment.status,
    body.data && body.data.status,
    body.data && body.data.object && body.data.object.status
  ]
    .filter((v) => typeof v === 'string' && v.trim())
    .map((v) => v.trim().toLowerCase());

  for (const ev of candidates) {
    if (APPROVED_EVENTS.has(ev)) return 'approve';
    if (PAST_DUE_EVENTS.has(ev)) return 'past_due';
    if (CANCELED_EVENTS.has(ev)) return 'cancel';
  }

  // Fallback por substring para variações de status/evento
  for (const ev of candidates) {
    if (ev.includes('overdue') || ev.includes('past_due') || ev.includes('atras')) return 'past_due';
    if (ev.includes('refund') || ev.includes('chargeback') || ev.includes('cancel') || ev.includes('estorn') || ev.includes('reject')) return 'cancel';
    if (ev.includes('approved') || ev.includes('renew') || ev.includes('paid') || ev.includes('confirm') || ev.includes('received') || ev.includes('aprov')) return 'approve';
  }

  return 'ignored';
}

function detectPlanCycle(body) {
  const direct = body.plan_cycle || body.cycle || body.billing_cycle || body.plan;
  if (typeof direct === 'string' && /anual|annual|year|365/i.test(direct)) return 'anual';
  if (typeof direct === 'string' && /mensal|month|30|31/i.test(direct)) return 'mensal';

  const haystack = [
    body.Product && body.Product.product_name,
    body.product && body.product.name,
    body.product_name,
    body.plan_name,
    body.Subscription && body.Subscription.plan && body.Subscription.plan.frequency,
    body.Subscription && body.Subscription.plan && body.Subscription.plan.name,
    body.subscription && body.subscription.plan && body.subscription.plan.frequency,
    body.subscription && body.subscription.plan && body.subscription.plan.name,
    body.payment && body.payment.description,
    body.description,
    body.data && body.data.object && body.data.object.metadata && body.data.object.metadata.plan_cycle,
    body.data && body.data.object && body.data.object.metadata && body.data.object.metadata.plan
  ]
    .filter((v) => typeof v === 'string')
    .join(' ');

  if (/anual|annual|year|365/i.test(haystack)) return 'anual';
  return 'mensal';
}

async function supabaseFetch(baseUrl, serviceKey, pathAndQuery, options = {}) {
  const url = `${baseUrl.replace(/\/+$/, '')}${pathAndQuery}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  return res;
}

async function findProfileByEmail(baseUrl, serviceKey, email) {
  let res = await supabaseFetch(
    baseUrl,
    serviceKey,
    `/rest/v1/profiles?email=eq.${encodeURIComponent(email)}&select=id,email,plan,subscription_status&limit=1`
  );
  if (!res.ok) {
    throw new Error(`Erro ao consultar profiles: HTTP ${res.status}`);
  }
  let rows = await res.json();
  if (Array.isArray(rows) && rows.length > 0) return rows[0];

  // Fallback case-insensitive (caso algum registro legado tenha maiúsculas)
  res = await supabaseFetch(
    baseUrl,
    serviceKey,
    `/rest/v1/profiles?email=ilike.${encodeURIComponent(email)}&select=id,email,plan,subscription_status&limit=1`
  );
  if (!res.ok) {
    throw new Error(`Erro ao consultar profiles (ilike): HTTP ${res.status}`);
  }
  rows = await res.json();
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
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

  const webhookSecret = (process.env.WEBHOOK_SECRET || '').trim();
  if (!webhookSecret) {
    console.error('[webhook-pagamento] WEBHOOK_SECRET não configurado.');
    res.status(500).json({ error: 'WEBHOOK_SECRET não configurado no servidor.' });
    return;
  }

  const providedToken = extractIncomingToken(req);
  if (!safeEqual(providedToken, webhookSecret)) {
    console.warn('[webhook-pagamento] Tentativa com token inválido ou ausente.');
    res.status(401).json({ error: 'Token de webhook inválido.' });
    return;
  }

  const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!supabaseUrl || !serviceRoleKey) {
    console.error('[webhook-pagamento] SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY ausente.');
    res.status(500).json({ error: 'Supabase não configurado no servidor.' });
    return;
  }

  const body = parseBody(req);
  const email = normalizeEmail(body);
  const provider = detectProvider(body);
  const rawEvent = extractRawEvent(body);
  const actionType = classifyEvent(body);
  const planCycle = detectPlanCycle(body);

  console.log('[webhook-pagamento] Recebido', {
    provider,
    rawEvent,
    actionType,
    planCycle,
    hasEmail: Boolean(email)
  });

  if (!email) {
    res.status(400).json({
      error: 'EMAIL_NOT_FOUND',
      message: 'Não foi possível identificar o e-mail do comprador no payload.'
    });
    return;
  }

  if (actionType === 'ignored') {
    res.status(200).json({
      ok: true,
      action: 'ignored',
      email,
      payment_provider: provider,
      event: rawEvent || 'unknown'
    });
    return;
  }

  try {
    const profile = await findProfileByEmail(supabaseUrl, serviceRoleKey, email);

    if (actionType === 'approve') {
      const daysToAdd = planCycle === 'anual' ? 365 : 31;
      const periodEnd = new Date(Date.now() + daysToAdd * 24 * 60 * 60 * 1000).toISOString();

      if (profile) {
        const patchRes = await supabaseFetch(
          supabaseUrl,
          serviceRoleKey,
          `/rest/v1/profiles?id=eq.${encodeURIComponent(profile.id)}`,
          {
            method: 'PATCH',
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify({
              plan: 'pro',
              subscription_status: 'active',
              plan_cycle: planCycle,
              current_period_end: periodEnd,
              payment_provider: provider
            })
          }
        );
        if (!patchRes.ok) {
          throw new Error(`Falha ao atualizar profile: HTTP ${patchRes.status}`);
        }

        // Limpa eventual pendente antigo
        await supabaseFetch(
          supabaseUrl,
          serviceRoleKey,
          `/rest/v1/pending_subscriptions?email=eq.${encodeURIComponent(email)}`,
          { method: 'DELETE' }
        );

        console.log('[webhook-pagamento] PRO ativado em profiles', { email, planCycle, provider, periodEnd });
        await notifyAdmin({
          eventType: 'pro_activated',
          email,
          planCycle,
          currentPeriodEnd: periodEnd,
          provider,
          action: 'profile_activated'
        }).catch(() => {});
        res.status(200).json({
          ok: true,
          action: 'profile_activated',
          email,
          plan: 'pro',
          subscription_status: 'active',
          plan_cycle: planCycle,
          current_period_end: periodEnd,
          payment_provider: provider
        });
        return;
      }

      // Cliente ainda não criou conta — salva em pending_subscriptions
      const upsertRes = await supabaseFetch(
        supabaseUrl,
        serviceRoleKey,
        '/rest/v1/pending_subscriptions?on_conflict=email',
        {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify({
            email,
            plan_cycle: planCycle,
            current_period_end: periodEnd,
            payment_provider: provider
          })
        }
      );
      if (!upsertRes.ok) {
        throw new Error(`Falha ao salvar pending_subscriptions: HTTP ${upsertRes.status}`);
      }

      console.log('[webhook-pagamento] Salvo em pending_subscriptions', { email, planCycle, provider, periodEnd });
      await notifyAdmin({
        eventType: 'pro_activated',
        email,
        planCycle,
        currentPeriodEnd: periodEnd,
        provider,
        action: 'pending_subscription_saved'
      }).catch(() => {});
      res.status(200).json({
        ok: true,
        action: 'pending_subscription_saved',
        email,
        plan: 'pro',
        subscription_status: 'pending_signup',
        plan_cycle: planCycle,
        current_period_end: periodEnd,
        payment_provider: provider
      });
      return;
    }

    // Cancelado, estornado ou atrasado
    const newStatus = actionType === 'past_due' ? 'past_due' : 'canceled';

    if (profile) {
      const patchRes = await supabaseFetch(
        supabaseUrl,
        serviceRoleKey,
        `/rest/v1/profiles?id=eq.${encodeURIComponent(profile.id)}`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            plan: 'free',
            subscription_status: newStatus,
            payment_provider: provider
          })
        }
      );
      if (!patchRes.ok) {
        throw new Error(`Falha ao rebaixar profile: HTTP ${patchRes.status}`);
      }
    }

    // Remove eventual assinatura pendente
    await supabaseFetch(
      supabaseUrl,
      serviceRoleKey,
      `/rest/v1/pending_subscriptions?email=eq.${encodeURIComponent(email)}`,
      { method: 'DELETE' }
    );

    console.log('[webhook-pagamento] Acesso revogado', { email, newStatus, provider, hadProfile: Boolean(profile) });
    await notifyAdmin({
      eventType: newStatus === 'past_due' ? 'past_due' : 'canceled',
      email,
      planCycle,
      provider,
      action: profile ? 'profile_downgraded' : 'pending_removed'
    }).catch(() => {});
    res.status(200).json({
      ok: true,
      action: profile ? 'profile_downgraded' : 'pending_removed',
      email,
      plan: 'free',
      subscription_status: newStatus,
      payment_provider: provider
    });
  } catch (err) {
    console.error('[webhook-pagamento] Erro interno:', err && err.message ? err.message : err);
    res.status(500).json({
      error: 'WEBHOOK_PROCESSING_ERROR',
      message: 'Erro ao atualizar assinatura no Supabase.'
    });
  }
};
