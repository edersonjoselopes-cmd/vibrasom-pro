'use strict';

/**
 * VibraSom PRO — Vercel Serverless Function
 * Endpoint: POST /api/tutor
 * Conecta ao Gemini (gemini-2.5-flash) usando process.env.GEMINI_API_KEY
 * com fallback local amigável em português se a chave não estiver configurada.
 */

const SOLFEGGIO_INFO = {
  174: 'associada nas práticas tradicionais de terapia sonora ao conforto físico, aterramento e redução de tensão',
  285: 'tradicionalmente ligada à restauração energética e sensação de segurança e revitalização',
  396: 'tradicionalmente usada para liberar tensões emocionais, culpa e medos profundos',
  417: 'tradicionalmente associada à facilitação de mudanças, clareza emocional e renovação de hábitos',
  528: 'conhecida popularmente como a "Frequência do Amor" ou "Tom Milagroso", muito utilizada em meditação e relaxamento',
  639: 'tradicionalmente vinculada à harmonia nas relações, empatia e comunicação equilibrada',
  741: 'tradicionalmente associada à clareza mental, foco e limpeza de sobrecarga sensorial',
  852: 'tradicionalmente relacionada à intuição, percepção interior e estados contemplativos',
  963: 'tradicionalmente chamada de "Frequência da Coroa", usada em meditações profundas de conexão e silêncio mental'
};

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

function formatMeasurementContext(measurement) {
  if (!measurement || typeof measurement.frequency !== 'number' || !Number.isFinite(measurement.frequency)) {
    return null;
  }
  const freq = measurement.frequency.toFixed(1);
  const note = measurement.note || '—';
  const cents = typeof measurement.cents === 'number'
    ? `${measurement.cents >= 0 ? '+' : ''}${Math.round(measurement.cents)}¢`
    : '—';
  const db = typeof measurement.db === 'number' ? `${measurement.db.toFixed(1)} dB` : '—';
  const stability = typeof measurement.stability === 'number' ? `${Math.round(measurement.stability)}%` : '—';
  const refHz = measurement.referenceHz || 440;
  const tag = measurement.detectedTag ? ` | Detecção especial: ${measurement.detectedTag}` : '';
  return `Frequência: ${freq} Hz | Nota: ${note} | Desvio: ${cents} | Intensidade: ${db} | Estabilidade: ${stability} | Referência: A4=${refHz} Hz${tag}`;
}

function buildLocalFallback(message, measurement, reason) {
  const q = String(message || '').toLowerCase();
  const lines = [];

  if (measurement && typeof measurement.frequency === 'number' && Number.isFinite(measurement.frequency)) {
    const f = measurement.frequency;
    const fStr = f.toFixed(1);
    const note = measurement.note || 'N/D';
    const cents = typeof measurement.cents === 'number' ? Math.round(measurement.cents) : 0;
    const centsText = `${cents >= 0 ? '+' : ''}${cents} cents`;
    const stab = typeof measurement.stability === 'number' ? Math.round(measurement.stability) : 0;

    let afinacaoDesc = 'bem centralizada';
    if (Math.abs(cents) <= 3) afinacaoDesc = 'excelente (dentro da zona verde de ±3¢)';
    else if (Math.abs(cents) <= 15) afinacaoDesc = cents > 0 ? 'levemente acima (sustenido)' : 'levemente abaixo (bemol)';
    else afinacaoDesc = cents > 0 ? 'perceptivelmente alta — vale afrouxar/descer um pouco' : 'perceptivelmente baixa — vale tensionar/subir um pouco';

    lines.push(`**Análise da sua última medição (${fStr} Hz • ${note})**`);
    lines.push(`- **Afinação:** ${centsText} — ${afinacaoDesc}.`);
    if (typeof measurement.stability === 'number') {
      const stabDesc = stab >= 80 ? 'som bem estável e consistente' : stab >= 55 ? 'oscilação moderada, tente sustentar a nota mais suave' : 'oscilação alta (ruído ambiente ou ataque inicial do som)';
      lines.push(`- **Estabilidade:** ${stab}% (${stabDesc}).`);
    }
    if (measurement.detectedTag) {
      lines.push(`- **Destaque detectado:** **${measurement.detectedTag}**!`);
    }

    const nearestSolf = Object.keys(SOLFEGGIO_INFO).map(Number).find((sf) => Math.abs(f - sf) <= 4);
    if (nearestSolf) {
      lines.push(`- **Solfeggio (${nearestSolf} Hz):** ${SOLFEGGIO_INFO[nearestSolf]}.`);
    } else if (Math.abs(f - 432) <= 3) {
      lines.push('- **432 Hz:** referência alternativa apreciada por muitos músicos pela sonoridade percebida como mais macia e quente.');
    } else if (Math.abs(f - 440) <= 3) {
      lines.push('- **440 Hz:** padrão internacional de afinação (ISO 16) adotado por orquestras, estúdios e instrumentos modernos.');
    }
    lines.push('');
  }

  // Respostas temáticas
  if (q.includes('432') || q.includes('440')) {
    lines.push('**432 Hz vs 440 Hz na prática**');
    lines.push('- **440 Hz (A4)** é o padrão moderno de afinação desde a norma ISO 16, ideal para tocar com bandas, gravações e instrumentos eletrônicos.');
    lines.push('- **432 Hz (A4)** fica cerca de **-31,7 cents** abaixo de 440 Hz (aprox. um terço de semitom). Muitas pessoas acham seu timbre mais suave e relaxante para prática vocal, meditação e violão solo.');
    lines.push('- *Dica científica:* não há consenso clínico de superioridade terapêutica entre 432 e 440 Hz; o conforto auditivo e a intenção de escuta fazem grande diferença.');
  } else if (q.includes('binaural') || q.includes('delta') || q.includes('theta') || q.includes('alpha') || q.includes('beta') || q.includes('gamma') || q.includes('onda')) {
    lines.push('**Guia rápido de Batidas Binaurais Estéreo**');
    lines.push('Use **fones de ouvido**: o ouvido esquerdo recebe uma frequência (ex.: 200 Hz) e o direito outra (ex.: 210 Hz), criando a percepção da diferença (10 Hz).');
    lines.push('- **Delta (0,5–4 Hz):** descanso profundo e relaxamento noturno.');
    lines.push('- **Theta (4–8 Hz):** meditação profunda, respiração guiada e criatividade.');
    lines.push('- **Alpha (8–13 Hz):** foco calmo, leitura e transição pós-estresse.');
    lines.push('- **Beta (13–30 Hz):** atenção ativa, estudo analítico e estado de alerta.');
    lines.push('- **Gamma (30–50 Hz):** concentração intensa e integração cognitiva.');
  } else if (q.includes('solfeggio') || Object.keys(SOLFEGGIO_INFO).some((hz) => q.includes(hz))) {
    const matchedHz = Object.keys(SOLFEGGIO_INFO).map(Number).find((hz) => q.includes(String(hz)));
    if (matchedHz) {
      lines.push(`**Sobre ${matchedHz} Hz (Escala Solfeggio)**`);
      lines.push(`Na tradição da terapia sonora, **${matchedHz} Hz** é ${SOLFEGGIO_INFO[matchedHz]}.`);
      lines.push('Você pode ouvi-la em volume confortável por 5 a 15 minutos na aba **Binaural & Tons** (modo Tom Puro).');
    } else {
      lines.push('**Escala Solfeggio (174 a 963 Hz)**');
      lines.push('São 9 frequências muito usadas em práticas contemplativas: **174, 285, 396, 417, 528, 639, 741, 852 e 963 Hz**.');
      lines.push('Na perspectiva científica, não substituem tratamento médico, mas tons contínuos suaves combinados com respiração lenta ajudam a reduzir estresse percebido. Explore cada uma na aba **Aprender**!');
    }
  } else if (q.includes('afina') || q.includes('cent') || q.includes('estabil') || q.includes('voz') || q.includes('corda')) {
    lines.push('**Dicas de afinação e estabilidade**');
    lines.push('- **Cents (¢):** cada semitom tem 100 cents. Ficar entre **-3¢ e +3¢** (zona verde do Afinador Pro) é considerado afinado até para estúdio.');
    lines.push('- **Para instrumentos:** toque a corda próxima ao captador/boca do violão em ambiente silencioso e abafe as outras cordas.');
    lines.push('- **Para voz:** mantenha distância constante do microfone (15–25 cm), inspire baixo e sustente uma vogal aberta ("aaa" ou "ooo") sem vibrato excessivo.');
  } else if (q.includes('cimát') || q.includes('cimat') || q.includes('mandala') || q.includes('espectro')) {
    lines.push('**Mandala Cimática & Espectro Sonoro**');
    lines.push('- **Cimática** é o estudo dos padrões geométricos formados por vibrações sonoras em superfícies ou fluidos.');
    lines.push('- No VibraSom PRO, a **Mandala Cimática** transforma a frequência (Hz) e intensidade (dB) em simetrias harmônicas em tempo real: graves criam formas mais largas e lentas; agudos criam pétalas mais complexas.');
  } else if (!measurement || typeof measurement.frequency !== 'number') {
    lines.push('**Olá! Sou o Tutor de Som do VibraSom PRO.**');
    lines.push('Me pergunte sobre:');
    lines.push('- Diferenças entre **432 Hz e 440 Hz**');
    lines.push('- Como usar **batidas binaurais** (Delta, Theta, Alpha, Beta, Gamma)');
    lines.push('- Frequências **Solfeggio** (174 a 963 Hz)');
    lines.push('- Dicas de **afinação, cents, voz** ou interpretação de uma medição feita no **Analisador**');
  } else {
    lines.push('**Sugestão prática com base na sua medição**');
    lines.push('- Experimente sustentar o som por 3 segundos no **Analisador** para confirmar a estabilidade.');
    lines.push('- Na aba **Binaural & Tons**, você pode gerar a frequência mais próxima em Tom Puro para treinar o ouvido ou relaxar.');
    lines.push('- Se quiser afinar um instrumento ou voz com precisão, mude para o **Afinador Pro** e busque a zona verde (±3¢).');
  }

  const reasonNote = reason === 'missing_key'
    ? 'Modo local ativo — para respostas completas com **Gemini 2.5 Flash**, configure a variável `GEMINI_API_KEY` na Vercel.'
    : 'Modo local temporário ativo (não foi possível contatar o Gemini agora).';

  lines.push('');
  lines.push(`*ℹ️ ${reasonNote}*`);

  return lines.join('\n');
}

const DEFAULT_MODELS = ['gemini-2.5-flash', 'gemini-3.5-flash-lite'];
let preferredModel = null;

function getModelCandidates() {
  const envModel = process.env.GEMINI_MODEL ? process.env.GEMINI_MODEL.trim() : '';
  const list = [envModel, preferredModel, ...DEFAULT_MODELS].filter(Boolean);
  return Array.from(new Set(list));
}

function getAiStudioEndpoint(model) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
}

async function callGemini(endpoint, apiKey, payload, signal) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey
    },
    signal,
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const err = new Error(`Gemini HTTP ${response.status}`);
    err.status = response.status;
    throw err;
  }

  const data = await response.json();
  const parts = data &&
    data.candidates &&
    data.candidates[0] &&
    data.candidates[0].content &&
    Array.isArray(data.candidates[0].content.parts)
    ? data.candidates[0].content.parts
    : [];

  const reply = parts.map((p) => (p && typeof p.text === 'string' ? p.text : '')).join('').trim();
  if (!reply) {
    const err = new Error('Resposta vazia do Gemini');
    err.status = 502;
    throw err;
  }

  return reply;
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

  const body = parseBody(req);
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const measurement = body.measurement && typeof body.measurement === 'object' ? body.measurement : null;
  const history = Array.isArray(body.history) ? body.history : [];

  if (!message) {
    res.status(400).json({ error: 'Envie uma pergunta no campo "message".' });
    return;
  }

  const rawKey = process.env.GEMINI_API_KEY;
  const apiKey = rawKey ? rawKey.trim() : '';
  if (!apiKey) {
    res.status(200).json({
      reply: buildLocalFallback(message, measurement, 'missing_key'),
      mode: 'fallback',
      reason: 'missing_key'
    });
    return;
  }

  const measurementContext = formatMeasurementContext(measurement);
  const systemPrompt = [
    'Você é o Tutor IA oficial do aplicativo "VibraSom PRO — Frequência, Vibração & Terapia Sonora".',
    'Responda sempre em português do Brasil, com tom acolhedor, claro, objetivo e bem formatado (use tópicos curtos quando ajudar).',
    'Você domina acústica, teoria musical, afinação (440 Hz, 432 Hz, cents), microfone/análise vocal, batidas binaurais estéreo (Delta, Theta, Alpha, Beta, Gamma), cimática e tradições de terapia sonora (Solfeggio 174–963 Hz).',
    'Seja honesto e equilibrado: diferencie claramente fatos científicos (acústica, psicoacústica, relaxamento auditivo) de interpretações tradicionais ou holísticas (Solfeggio, energia). Nunca faça promessas médicas de cura.',
    'Quando o usuário tiver uma medição recente do Analisador, integre esses valores naturalmente na sua análise.',
    'Mantenha respostas concisas (aprox. 80 a 220 palavras), fáceis de ler na tela do celular.'
  ].join('\n');

  const contents = [];
  const recentHistory = history.slice(-8);
  for (const item of recentHistory) {
    if (!item || typeof item.text !== 'string' || !item.text.trim()) continue;
    const role = item.role === 'model' ? 'model' : 'user';
    contents.push({
      role,
      parts: [{ text: item.text.slice(0, 1200) }]
    });
  }

  const userText = measurementContext
    ? `[Contexto atual do Analisador: ${measurementContext}]\n\nPergunta do usuário: ${message.slice(0, 1500)}`
    : message.slice(0, 1500);

  contents.push({
    role: 'user',
    parts: [{ text: userText }]
  });

  const payload = {
    systemInstruction: {
      parts: [{ text: systemPrompt }]
    },
    contents,
    generationConfig: {
      temperature: 0.65,
      maxOutputTokens: 700
    }
  };

  const models = getModelCandidates();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    let reply = null;
    let usedModel = null;

    for (let i = 0; i < models.length; i++) {
      const model = models[i];
      try {
        reply = await callGemini(getAiStudioEndpoint(model), apiKey, payload, controller.signal);
        usedModel = model;
        preferredModel = model;
        break;
      } catch (err) {
        const isLast = i === models.length - 1;
        const canRetryNext = !isLast && (err.status === 400 || err.status === 404);
        if (!canRetryNext) throw err;
      }
    }

    if (!reply) {
      throw new Error('Nenhum modelo Gemini respondeu');
    }

    res.status(200).json({
      reply,
      mode: 'gemini',
      model: usedModel
    });
  } catch (err) {
    res.status(200).json({
      reply: buildLocalFallback(message, measurement, 'api_error'),
      mode: 'fallback',
      reason: 'api_error'
    });
  } finally {
    clearTimeout(timeout);
  }
};
