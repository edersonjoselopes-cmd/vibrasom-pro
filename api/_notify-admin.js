'use strict';

/**
 * VibraSom PRO — Notificações instantâneas de vendas/assinaturas para o administrador.
 * Prefixo "_" impede a Vercel de expor este arquivo como endpoint HTTP público.
 * Canais opcionais (ative apenas o que configurar nas variáveis da Vercel):
 * - E-mail (Resend): RESEND_API_KEY + ADMIN_EMAIL (opcional: RESEND_FROM)
 * - Telegram:        TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
 * - Webhook/Discord/n8n: ADMIN_WEBHOOK_URL
 */

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatDateBR(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '—';
  try {
    return d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

async function fetchWithTimeout(url, options, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function notifyAdmin({ eventType, email, planCycle, currentPeriodEnd, provider, action }) {
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim();
  const resendFrom = (process.env.RESEND_FROM || 'VibraSom PRO <onboarding@resend.dev>').trim();

  const tgToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const tgChatId = (process.env.TELEGRAM_CHAT_ID || '').trim();

  const adminWebhookUrl = (process.env.ADMIN_WEBHOOK_URL || '').trim();

  const tasks = [];
  if (!((resendKey && adminEmail) || (tgToken && tgChatId) || adminWebhookUrl)) {
    return { sent: 0 };
  }

  const isActivation = eventType === 'pro_activated';
  const isPastDue = eventType === 'past_due';
  const title = isActivation
    ? 'Nova assinatura VibraSom PRO!'
    : isPastDue
      ? 'Pagamento pendente no VibraSom PRO'
      : 'Assinatura VibraSom PRO cancelada/estornada';

  const emoji = isActivation ? '💰' : isPastDue ? '⏳' : '⚠️';
  const cycleText = planCycle === 'anual' ? 'Anual (R$ 197,00/ano)' : 'Mensal (R$ 29,90/mês)';
  const validUntil = formatDateBR(currentPeriodEnd);
  const prov = provider || 'desconhecido';
  const statusNote = action === 'pending_subscription_saved'
    ? 'Aguardando cliente criar conta com este e-mail'
    : action === 'profile_activated'
      ? 'Acesso PRO liberado automaticamente!'
      : 'Status atualizado no Supabase';

  const plainLines = [
    `${emoji} ${title}`,
    `Cliente: ${email || '—'}`,
    isActivation ? `Plano: ${cycleText}` : null,
    isActivation ? `Validade até: ${validUntil}` : null,
    `Plataforma: ${prov}`,
    `Situação: ${statusNote}`
  ].filter(Boolean);
  const plainText = plainLines.join('\n');

  // 1. E-mail via Resend
  if (resendKey && adminEmail) {
    const html = `
      <div style="font-family:system-ui,Arial,sans-serif;max-width:520px;margin:0 auto;padding:20px;background:#090d16;color:#f1f5f9;border-radius:12px;">
        <h2 style="margin:0 0 12px;color:#22d3ee;">${escapeHtml(emoji)} ${escapeHtml(title)}</h2>
        <p style="margin:6px 0;"><strong>Cliente:</strong> ${escapeHtml(email || '—')}</p>
        ${isActivation ? `<p style="margin:6px 0;"><strong>Plano:</strong> ${escapeHtml(cycleText)}</p>` : ''}
        ${isActivation ? `<p style="margin:6px 0;"><strong>Validade:</strong> ${escapeHtml(validUntil)}</p>` : ''}
        <p style="margin:6px 0;"><strong>Plataforma:</strong> ${escapeHtml(prov)}</p>
        <p style="margin:12px 0 0;color:#94a3b8;font-size:13px;">${escapeHtml(statusNote)}</p>
      </div>
    `;

    tasks.push(
      fetchWithTimeout('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resendKey}`
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [adminEmail],
          subject: `${emoji} ${title} (${email || 'cliente'})`,
          text: plainText,
          html
        })
      })
    );
  }

  // 2. Push instantâneo no Telegram
  if (tgToken && tgChatId) {
    tasks.push(
      fetchWithTimeout(`https://api.telegram.org/bot${encodeURIComponent(tgToken)}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: tgChatId,
          text: plainText
        })
      })
    );
  }

  // 3. Webhook genérico (Discord / Slack / n8n / Make / WhatsApp API)
  if (adminWebhookUrl) {
    tasks.push(
      fetchWithTimeout(adminWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: plainText,
          text: plainText,
          event: eventType,
          email: email || null,
          plan_cycle: planCycle || null,
          current_period_end: currentPeriodEnd || null,
          provider: prov,
          action: action || null
        })
      })
    );
  }

  const results = await Promise.allSettled(tasks);
  let sent = 0;
  for (const r of results) {
    if (r.status === 'fulfilled' && r.value && r.value.ok) sent += 1;
  }
  return { sent, attempted: tasks.length };
}

module.exports = { notifyAdmin };
