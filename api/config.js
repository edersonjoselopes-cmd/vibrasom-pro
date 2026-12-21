'use strict';

/**
 * VibraSom PRO — Endpoint público de configuração em runtime
 * GET /api/config
 * Retorna apenas chaves públicas do Supabase e URLs de checkout opcionais.
 * NUNCA expõe GEMINI_API_KEY, SUPABASE_SERVICE_ROLE_KEY ou WEBHOOK_SECRET.
 */

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Método não permitido. Use GET.' });
    return;
  }

  res.status(200).json({
    supabaseUrl: (process.env.SUPABASE_URL || '').trim(),
    supabaseAnonKey: (process.env.SUPABASE_ANON_KEY || '').trim(),
    checkoutUrlMensal: (process.env.CHECKOUT_URL_MENSAL || '').trim(),
    checkoutUrlAnual: (process.env.CHECKOUT_URL_ANUAL || '').trim()
  });
};
