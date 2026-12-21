'use strict';

const { notifyAdmin } = require('./_notify-admin');

/**
 * VibraSom PRO — Webhook Oficial do Mercado Pago
 * Endpoint: POST /api/webhook-mp
 * Sempre consulta a API oficial do Mercado Pago antes de liberar ou revogar acesso no Supabase.
 * - subscription_preapproval / preapproval (Plano Mensal recorrente)
 * - payment (Checkout Pro Anual, Pix, Cartão parcelado ou renovações)
 */

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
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

function parseQuery(req) {
  const out = {};
  if (req.query && typeof req.query === 'object') {
    Object.assign(out, req.query);
  }
  try {
    const u = new URL(req.url || '', 'http://localhost');
    u.searchParams.forEach((v, k) => {
      if (out[k] === undefined) out[k] = v;
    });
  } catch {}
  return out;
}

function normalizeEmail(raw) {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned) ? cleaned : '';
}

function parseExternalReference(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    const parsed = JSON.parse(String(raw));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function supabaseFetch(baseUrl, serviceKey, pathAndQuery, options = {}) {
  const url = `${baseUrl.replace(/\/+$/, '')}${pathAndQuery}`;
  return fetch(url, {
    ...options,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
}

async function findProfile(supabaseUrl, serviceKey, userId, email) {
  if (userId) {
    const byId = await supabaseFetch(
      supabaseUrl,
      serviceKey,
      `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,email,plan,subscription_status&limit=1`
    );
    if (byId.ok) {
      const rows = await byId.json();
      if (Array.isArray(rows) && rows.length > 0) return rows[0];
    }
  }

  if (email) {
    const byEmail = await supabaseFetch(
      supabaseUrl,
      serviceKey,
      `/rest/v1/profiles?email=eq.${encodeURIComponent(email)}&select=id,email,plan,subscription_status&limit=1`
    );
    if (byEmail.ok) {
      const rows = await byEmail.json();
      if (Array.isArray(rows) && rows.length > 0) return rows[0];
    }

    const byIlike = await supabaseFetch(
      supabaseUrl,
      serviceKey,
      `/rest/v1/profiles?email=ilike.${encodeURIComponent(email)}&select=id,email,plan,subscription_status&limit=1`
    );
    if (byIlike.ok) {
      const rows = await byIlike.json();
      if (Array.isArray(rows) && rows.length > 0) return rows[0];
    }
  }

  return null;
}

async function activatePro(supabaseUrl, serviceKey, { userId, email, cycle, days }) {
  const periodEnd = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
  const profile = await findProfile(supabaseUrl, serviceKey, userId, email);

  if (profile) {
    const patchRes = await supabaseFetch(
      supabaseUrl,
      serviceKey,
      `/rest/v1/profiles?id=eq.${encodeURIComponent(profile.id)}`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          plan: 'pro',
          subscription_status: 'active',
          plan_cycle: cycle,
          current_period_end: periodEnd,
          payment_provider: 'mercadopago'
        })
      }
    );
    if (!patchRes.ok) {
      throw new Error(`Falha ao atualizar profile para PRO: HTTP ${patchRes.status}`);
    }

    const cleanupEmail = email || normalizeEmail(profile.email);
    if (cleanupEmail) {
      await supabaseFetch(
        supabaseUrl,
        serviceKey,
        `/rest/v1/pending_subscriptions?email=eq.${encodeURIComponent(cleanupEmail)}`,
        { method: 'DELETE' }
      );
    }

    return {
      action: 'profile_activated',
      email: cleanupEmail,
      plan: 'pro',
      subscription_status: 'active',
      plan_cycle: cycle,
      current_period_end: periodEnd
    };
  }

  if (email) {
    const upsertRes = await supabaseFetch(
      supabaseUrl,
      serviceKey,
      '/rest/v1/pending_subscriptions?on_conflict=email',
      {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({
          email,
          plan_cycle: cycle,
          current_period_end: periodEnd,
          payment_provider: 'mercadopago'
        })
      }
    );
    if (!upsertRes.ok) {
      throw new Error(`Falha ao salvar pending_subscriptions: HTTP ${upsertRes.status}`);
    }

    return {
      action: 'pending_subscription_saved',
      email,
      plan: 'pro',
      subscription_status: 'pending_signup',
      plan_cycle: cycle,
      current_period_end: periodEnd
    };
  }

  return { action: 'ignored_no_user_or_email' };
}

async function revokePro(supabaseUrl, serviceKey, { userId, email }) {
  const profile = await findProfile(supabaseUrl, serviceKey, userId, email);

  if (profile) {
    const patchRes = await supabaseFetch(
      supabaseUrl,
      serviceKey,
      `/rest/v1/profiles?id=eq.${encodeURIComponent(profile.id)}`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          plan: 'free',
          subscription_status: 'canceled',
          payment_provider: 'mercadopago'
        })
      }
    );
    if (!patchRes.ok) {
      throw new Error(`Falha ao rebaixar profile: HTTP ${patchRes.status}`);
    }
  }

  const targetEmail = email || (profile ? normalizeEmail(profile.email) : '');
  if (targetEmail) {
    await supabaseFetch(
      supabaseUrl,
      serviceKey,
      `/rest/v1/pending_subscriptions?email=eq.${encodeURIComponent(targetEmail)}`,
      { method: 'DELETE' }
    );
  }

  return {
    action: profile ? 'profile_downgraded' : 'pending_removed',
    email: targetEmail || null,
    plan: 'free',
    subscription_status: 'canceled'
  };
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

  const mpAccessToken = (process.env.MP_ACCESS_TOKEN || '').trim();
  const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!mpAccessToken || !supabaseUrl || !serviceRoleKey) {
    console.error('[webhook-mp] Variáveis ausentes', {
      hasMpToken: Boolean(mpAccessToken),
      hasSupabaseUrl: Boolean(supabaseUrl),
      hasServiceRole: Boolean(serviceRoleKey)
    });
    res.status(500).json({ error: 'Configuração incompleta no servidor.' });
    return;
  }

  const body = parseBody(req);
  const query = parseQuery(req);

  const rawType = body.type || body.topic || query.type || query.topic || '';
  const type = String(rawType).trim().toLowerCase();
  const rawId = (body.data && body.data.id) || query['data.id'] || query.id || body.id || '';
  const id = String(rawId).trim();

  console.log('[webhook-mp] Notificação recebida', { type, id });

  if (!type || !id) {
    res.status(200).json({ ok: true, action: 'ignored_missing_params', type, id });
    return;
  }

  const mpApiBase = (process.env.MP_API_BASE || 'https://api.mercadopago.com').trim().replace(/\/+$/, '');

  try {
    // ── Caso 1: Assinatura Mensal (preapproval) ──────────────────────────────
    if (type === 'subscription_preapproval' || type === 'preapproval') {
      const mpRes = await fetch(`${mpApiBase}/preapproval/${encodeURIComponent(id)}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${mpAccessToken}`
        }
      });

      if (mpRes.status === 404) {
        console.log('[webhook-mp] Preapproval não encontrado na API MP', { id });
        res.status(200).json({ ok: true, action: 'not_found_on_mp', type, id });
        return;
      }

      if (!mpRes.ok) {
        throw new Error(`Erro ao consultar preapproval ${id}: HTTP ${mpRes.status}`);
      }

      const pre = await mpRes.json();
      const ext = parseExternalReference(pre.external_reference);
      const userId = ext.user_id || null;
      const email = normalizeEmail(ext.email || pre.payer_email);
      const status = String(pre.status || '').trim().toLowerCase();

      console.log('[webhook-mp] Preapproval consultado', { id, status, hasUserId: Boolean(userId), hasEmail: Boolean(email) });

      if (status === 'authorized') {
        const result = await activatePro(supabaseUrl, serviceRoleKey, {
          userId,
          email,
          cycle: 'mensal',
          days: 32
        });
        await notifyAdmin({
          eventType: 'pro_activated',
          email: result.email || email,
          planCycle: 'mensal',
          currentPeriodEnd: result.current_period_end,
          provider: 'mercadopago',
          action: result.action
        }).catch(() => {});
        res.status(200).json({ ok: true, type, id, mp_status: status, ...result });
        return;
      }

      if (status === 'cancelled' || status === 'paused') {
        const result = await revokePro(supabaseUrl, serviceRoleKey, { userId, email });
        await notifyAdmin({
          eventType: 'canceled',
          email: result.email || email,
          planCycle: 'mensal',
          provider: 'mercadopago',
          action: result.action
        }).catch(() => {});
        res.status(200).json({ ok: true, type, id, mp_status: status, ...result });
        return;
      }

      res.status(200).json({ ok: true, action: 'ignored_status', type, id, mp_status: status });
      return;
    }

    // ── Caso 2: Pagamento Avulso / Anual / Renovação (payment) ───────────────
    if (type === 'payment') {
      const mpRes = await fetch(`${mpApiBase}/v1/payments/${encodeURIComponent(id)}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${mpAccessToken}`
        }
      });

      if (mpRes.status === 404) {
        console.log('[webhook-mp] Payment não encontrado na API MP', { id });
        res.status(200).json({ ok: true, action: 'not_found_on_mp', type, id });
        return;
      }

      if (!mpRes.ok) {
        throw new Error(`Erro ao consultar payment ${id}: HTTP ${mpRes.status}`);
      }

      const pay = await mpRes.json();
      const ext = parseExternalReference(pay.external_reference);
      const userId = ext.user_id || null;
      const email = normalizeEmail(ext.email || (pay.payer && pay.payer.email));
      const status = String(pay.status || '').trim().toLowerCase();

      let cycle = 'mensal';
      if (ext.cycle === 'anual' || ext.cycle === 'mensal') {
        cycle = ext.cycle;
      } else if (/anual|annual|year|12 meses/i.test(String(pay.description || '')) || Number(pay.transaction_amount) >= 100) {
        cycle = 'anual';
      }
      const days = cycle === 'anual' ? 365 : 32;

      console.log('[webhook-mp] Payment consultado', { id, status, cycle, hasUserId: Boolean(userId), hasEmail: Boolean(email) });

      if (status === 'approved') {
        const result = await activatePro(supabaseUrl, serviceRoleKey, {
          userId,
          email,
          cycle,
          days
        });
        await notifyAdmin({
          eventType: 'pro_activated',
          email: result.email || email,
          planCycle: cycle,
          currentPeriodEnd: result.current_period_end,
          provider: 'mercadopago',
          action: result.action
        }).catch(() => {});
        res.status(200).json({ ok: true, type, id, mp_status: status, ...result });
        return;
      }

      if (status === 'refunded' || status === 'charged_back') {
        const result = await revokePro(supabaseUrl, serviceRoleKey, { userId, email });
        await notifyAdmin({
          eventType: 'canceled',
          email: result.email || email,
          planCycle: cycle,
          provider: 'mercadopago',
          action: result.action
        }).catch(() => {});
        res.status(200).json({ ok: true, type, id, mp_status: status, ...result });
        return;
      }

      res.status(200).json({ ok: true, action: 'ignored_status', type, id, mp_status: status });
      return;
    }

    res.status(200).json({ ok: true, action: 'ignored_type', type, id });
  } catch (err) {
    console.error('[webhook-mp] Erro ao processar:', err && err.message ? err.message : err);
    res.status(500).json({
      error: 'WEBHOOK_MP_ERROR',
      message: 'Falha ao processar notificação do Mercado Pago.'
    });
  }
};
