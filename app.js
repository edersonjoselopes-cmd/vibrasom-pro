/* ============================================================================
 * VibraSom PRO — Frequência, Vibração & Terapia Sonora
 * Lógica completa das 5 abas, áudio mobile-safe, PWA e integração /api/tutor
 * ============================================================================ */

// ─── Constantes Comerciais (substitua pelos seus links reais de checkout) ───
const CHECKOUT_URL_MENSAL = 'https://checkout.exemplo.com/vibrasom-pro-mensal';
const CHECKOUT_URL_ANUAL = 'https://checkout.exemplo.com/vibrasom-pro-anual';

(() => {
  'use strict';

  // ─── Constantes Musicais & Frequências ─────────────────────────────────────
  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  const SOLFEGGIO_LIST = [
    { hz: 174, name: '174 Hz', tag: 'Solfeggio 174 Hz', short: 'Conforto & Aterramento' },
    { hz: 285, name: '285 Hz', tag: 'Solfeggio 285 Hz', short: 'Restauração' },
    { hz: 396, name: '396 Hz', tag: 'Solfeggio 396 Hz', short: 'Liberação de Tensão' },
    { hz: 417, name: '417 Hz', tag: 'Solfeggio 417 Hz', short: 'Mudança & Renovação' },
    { hz: 528, name: '528 Hz', tag: 'Solfeggio 528 Hz', short: 'Harmonia & Relaxamento' },
    { hz: 639, name: '639 Hz', tag: 'Solfeggio 639 Hz', short: 'Conexão & Empatia' },
    { hz: 741, name: '741 Hz', tag: 'Solfeggio 741 Hz', short: 'Clareza Mental' },
    { hz: 852, name: '852 Hz', tag: 'Solfeggio 852 Hz', short: 'Intuição & Presença' },
    { hz: 963, name: '963 Hz', tag: 'Solfeggio 963 Hz', short: 'Silêncio & Expansão' }
  ];

  const BINAURAL_PRESETS = {
    delta: { name: 'Delta', desc: 'Sono Profundo', carrier: 180, beat: 2.0 },
    theta: { name: 'Theta', desc: 'Meditação', carrier: 190, beat: 6.0 },
    alpha: { name: 'Alpha', desc: 'Foco Calmo', carrier: 200, beat: 10.0 },
    beta:  { name: 'Beta',  desc: 'Alerta Ativo', carrier: 220, beat: 18.0 },
    gamma: { name: 'Gamma', desc: 'Clareza Intensa', carrier: 250, beat: 40.0 }
  };

  // 4 Famílias + 33 instrumentos (frequências base em A4 = 440 Hz, escalonadas para 432 Hz)
  // Sopros transpositores exibem nota real (Concert Pitch) e indicação da nota escrita.
  const TUNER_MODES = {
    chromatic: { label: 'Cromático', family: 'chromatic', strings: [] },

    // ── Cordas (14) ──────────────────────────────────────────────────────────
    guitar: {
      label: 'Violão/Guitarra',
      family: 'strings',
      strings: [
        { label: '6ª E', note: 'E2', midi: 40 },
        { label: '5ª A', note: 'A2', midi: 45 },
        { label: '4ª D', note: 'D3', midi: 50 },
        { label: '3ª G', note: 'G3', midi: 55 },
        { label: '2ª B', note: 'B3', midi: 59 },
        { label: '1ª E', note: 'E4', midi: 64 }
      ]
    },
    guitar7: {
      label: 'Violão 7 Cordas',
      family: 'strings',
      strings: [
        { label: '7ª C', note: 'C2', midi: 36 },
        { label: '6ª E', note: 'E2', midi: 40 },
        { label: '5ª A', note: 'A2', midi: 45 },
        { label: '4ª D', note: 'D3', midi: 50 },
        { label: '3ª G', note: 'G3', midi: 55 },
        { label: '2ª B', note: 'B3', midi: 59 },
        { label: '1ª E', note: 'E4', midi: 64 }
      ]
    },
    guitar7_metal: {
      label: 'Guitarra 7 Cordas',
      family: 'strings',
      strings: [
        { label: '7ª B', note: 'B1', midi: 35 },
        { label: '6ª E', note: 'E2', midi: 40 },
        { label: '5ª A', note: 'A2', midi: 45 },
        { label: '4ª D', note: 'D3', midi: 50 },
        { label: '3ª G', note: 'G3', midi: 55 },
        { label: '2ª B', note: 'B3', midi: 59 },
        { label: '1ª E', note: 'E4', midi: 64 }
      ]
    },
    dropd: {
      label: 'Guitarra Drop D',
      family: 'strings',
      strings: [
        { label: '6ª D', note: 'D2', midi: 38 },
        { label: '5ª A', note: 'A2', midi: 45 },
        { label: '4ª D', note: 'D3', midi: 50 },
        { label: '3ª G', note: 'G3', midi: 55 },
        { label: '2ª B', note: 'B3', midi: 59 },
        { label: '1ª E', note: 'E4', midi: 64 }
      ]
    },
    cavaquinho: {
      label: 'Cavaquinho',
      family: 'strings',
      strings: [
        { label: '4ª D', note: 'D4', midi: 62 },
        { label: '3ª G', note: 'G4', midi: 67 },
        { label: '2ª B', note: 'B4', midi: 71 },
        { label: '1ª D', note: 'D5', midi: 74 }
      ]
    },
    viola_caipira: {
      label: 'Viola Caipira',
      family: 'strings',
      strings: [
        { label: '5º D', note: 'D3', midi: 50, sub: 'Cebolão' },
        { label: '4º F#', note: 'F#3', midi: 54 },
        { label: '3º A', note: 'A3', midi: 57 },
        { label: '2º D', note: 'D4', midi: 62 },
        { label: '1º F#', note: 'F#4', midi: 66 }
      ]
    },
    viola_nordestina: {
      label: 'Viola Nordestina',
      family: 'strings',
      strings: [
        { label: '5º A', note: 'A2', midi: 45, sub: 'Repente' },
        { label: '4º D', note: 'D3', midi: 50 },
        { label: '3º G', note: 'G3', midi: 55 },
        { label: '2º B', note: 'B3', midi: 59 },
        { label: '1º E', note: 'E4', midi: 64 }
      ]
    },
    ukulele: {
      label: 'Ukulele',
      family: 'strings',
      strings: [
        { label: '4ª G', note: 'G4', midi: 67 },
        { label: '3ª C', note: 'C4', midi: 60 },
        { label: '2ª E', note: 'E4', midi: 64 },
        { label: '1ª A', note: 'A4', midi: 69 }
      ]
    },
    bass: {
      label: 'Baixo 4C',
      family: 'strings',
      strings: [
        { label: '4ª E', note: 'E1', midi: 28 },
        { label: '3ª A', note: 'A1', midi: 33 },
        { label: '2ª D', note: 'D2', midi: 38 },
        { label: '1ª G', note: 'G2', midi: 43 }
      ]
    },
    bass5: {
      label: 'Baixo 5C',
      family: 'strings',
      strings: [
        { label: '5ª B', note: 'B0', midi: 23 },
        { label: '4ª E', note: 'E1', midi: 28 },
        { label: '3ª A', note: 'A1', midi: 33 },
        { label: '2ª D', note: 'D2', midi: 38 },
        { label: '1ª G', note: 'G2', midi: 43 }
      ]
    },
    violin: {
      label: 'Violino',
      family: 'strings',
      strings: [
        { label: '4ª G', note: 'G3', midi: 55 },
        { label: '3ª D', note: 'D4', midi: 62 },
        { label: '2ª A', note: 'A4', midi: 69 },
        { label: '1ª E', note: 'E5', midi: 76 }
      ]
    },
    viola: {
      label: 'Viola de Arco',
      family: 'strings',
      strings: [
        { label: '4ª C', note: 'C3', midi: 48 },
        { label: '3ª G', note: 'G3', midi: 55 },
        { label: '2ª D', note: 'D4', midi: 62 },
        { label: '1ª A', note: 'A4', midi: 69 }
      ]
    },
    cello: {
      label: 'Violoncelo',
      family: 'strings',
      strings: [
        { label: '4ª C', note: 'C2', midi: 36 },
        { label: '3ª G', note: 'G2', midi: 43 },
        { label: '2ª D', note: 'D3', midi: 50 },
        { label: '1ª A', note: 'A3', midi: 57 }
      ]
    },
    bandolim: {
      label: 'Bandolim',
      family: 'strings',
      strings: [
        { label: '4º G', note: 'G3', midi: 55 },
        { label: '3º D', note: 'D4', midi: 62 },
        { label: '2º A', note: 'A4', midi: 69 },
        { label: '1º E', note: 'E5', midi: 76 }
      ]
    },
    harp: {
      label: 'Harpa Celta (C)',
      family: 'strings',
      strings: [
        { label: 'C3', note: 'C3', midi: 48 },
        { label: 'D3', note: 'D3', midi: 50 },
        { label: 'E3', note: 'E3', midi: 52 },
        { label: 'F3', note: 'F3', midi: 53 },
        { label: 'G3', note: 'G3', midi: 55 },
        { label: 'A3', note: 'A3', midi: 57 },
        { label: 'B3', note: 'B3', midi: 59 },
        { label: 'C4', note: 'C4', midi: 60 }
      ]
    },

    // ── Sopro (8 — aferição em Concert Pitch) ────────────────────────────────
    flute: {
      label: 'Flauta Transversal',
      family: 'winds',
      strings: [
        { label: 'A4', note: 'A4', midi: 69, sub: 'Ref.' },
        { label: 'B4', note: 'B4', midi: 71 },
        { label: 'C5', note: 'C5', midi: 72 },
        { label: 'D5', note: 'D5', midi: 74 },
        { label: 'A5', note: 'A5', midi: 81, sub: 'Oitava' }
      ]
    },
    clarinet: {
      label: 'Clarinete (Bb)',
      family: 'winds',
      strings: [
        { label: 'Bb3', note: 'A#3', midi: 58, sub: 'Dó escr.' },
        { label: 'F4', note: 'F4', midi: 65, sub: 'Sol escr.' },
        { label: 'A4', note: 'A4', midi: 69, sub: 'Ref.' },
        { label: 'Bb4', note: 'A#4', midi: 70, sub: 'Dó ag.' }
      ]
    },
    sax_alto: {
      label: 'Sax Alto (Eb)',
      family: 'winds',
      strings: [
        { label: 'Eb4', note: 'D#4', midi: 63, sub: 'Dó escr.' },
        { label: 'F#4', note: 'F#4', midi: 66, sub: 'Ré# escr.' },
        { label: 'A4', note: 'A4', midi: 69, sub: 'Fá# escr.' },
        { label: 'Bb4', note: 'A#4', midi: 70, sub: 'Sol escr.' }
      ]
    },
    sax_tenor: {
      label: 'Sax Tenor (Bb)',
      family: 'winds',
      strings: [
        { label: 'Bb3', note: 'A#3', midi: 58, sub: 'Dó escr.' },
        { label: 'F4', note: 'F4', midi: 65, sub: 'Sol escr.' },
        { label: 'A4', note: 'A4', midi: 69, sub: 'Si escr.' },
        { label: 'Bb4', note: 'A#4', midi: 70, sub: 'Dó ag.' }
      ]
    },
    trumpet: {
      label: 'Trompete (Bb)',
      family: 'winds',
      strings: [
        { label: 'Bb3', note: 'A#3', midi: 58, sub: 'Dó escr.' },
        { label: 'F4', note: 'F4', midi: 65, sub: 'Sol escr.' },
        { label: 'A4', note: 'A4', midi: 69, sub: 'Ref.' },
        { label: 'Bb4', note: 'A#4', midi: 70, sub: 'Dó ag.' }
      ]
    },
    trombone: {
      label: 'Trombone (C)',
      family: 'winds',
      strings: [
        { label: 'Bb2', note: 'A#2', midi: 46 },
        { label: 'F3', note: 'F3', midi: 53 },
        { label: 'A3', note: 'A3', midi: 57, sub: 'Ref.' },
        { label: 'Bb3', note: 'A#3', midi: 58 },
        { label: 'D4', note: 'D4', midi: 62 }
      ]
    },
    horn: {
      label: 'Trompa (F)',
      family: 'winds',
      strings: [
        { label: 'F3', note: 'F3', midi: 53, sub: 'Dó escr.' },
        { label: 'Bb3', note: 'A#3', midi: 58, sub: 'Fá escr.' },
        { label: 'F4', note: 'F4', midi: 65, sub: 'Dó ag.' },
        { label: 'A4', note: 'A4', midi: 69, sub: 'Ref.' }
      ]
    },
    harmonica: {
      label: 'Gaita Diatônica (C)',
      family: 'winds',
      strings: [
        { label: 'C4', note: 'C4', midi: 60 },
        { label: 'E4', note: 'E4', midi: 64 },
        { label: 'G4', note: 'G4', midi: 67 },
        { label: 'C5', note: 'C5', midi: 72 },
        { label: 'E5', note: 'E5', midi: 76 },
        { label: 'G5', note: 'G5', midi: 79 }
      ]
    },
    acordeon: {
      label: 'Acordeon (Palhetas)',
      family: 'winds',
      strings: [
        { label: 'F3', note: 'F3', midi: 53 },
        { label: 'A3', note: 'A3', midi: 57 },
        { label: 'C4', note: 'C4', midi: 60 },
        { label: 'F4', note: 'F4', midi: 65 },
        { label: 'A4', note: 'A4', midi: 69, sub: 'Ref.' },
        { label: 'C5', note: 'C5', midi: 72 },
        { label: 'A5', note: 'A5', midi: 81 }
      ]
    },
    sanfona: {
      label: 'Sanfona 8 Baixos',
      family: 'winds',
      strings: [
        { label: 'G3', note: 'G3', midi: 55, sub: 'Baixo' },
        { label: 'D4', note: 'D4', midi: 62 },
        { label: 'G4', note: 'G4', midi: 67, sub: 'Sol' },
        { label: 'A4', note: 'A4', midi: 69 },
        { label: 'B4', note: 'B4', midi: 71 },
        { label: 'C5', note: 'C5', midi: 72 },
        { label: 'D5', note: 'D5', midi: 74 },
        { label: 'G5', note: 'G5', midi: 79 }
      ]
    },

    // ── Percussão & Terapia (7) ──────────────────────────────────────────────
    drums: {
      label: 'Bateria (Peles)',
      family: 'percussion',
      strings: [
        { label: 'A1', note: 'A1', midi: 33, sub: 'Bumbo' },
        { label: 'E2', note: 'E2', midi: 40, sub: 'Surdo 16"' },
        { label: 'A2', note: 'A2', midi: 45, sub: 'Tom 12"' },
        { label: 'D3', note: 'D3', midi: 50, sub: 'Tom 10"' },
        { label: 'A3', note: 'A3', midi: 57, sub: 'Caixa 14"' }
      ]
    },
    timpani: {
      label: 'Tímpanos',
      family: 'percussion',
      strings: [
        { label: 'F2', note: 'F2', midi: 41, sub: '32"' },
        { label: 'Bb2', note: 'A#2', midi: 46, sub: '29"' },
        { label: 'C3', note: 'C3', midi: 48, sub: '26"' },
        { label: 'F3', note: 'F3', midi: 53, sub: '23"' }
      ]
    },
    congas: {
      label: 'Congas / Atabaque',
      family: 'percussion',
      strings: [
        { label: 'G2', note: 'G2', midi: 43, sub: 'Tumba' },
        { label: 'C3', note: 'C3', midi: 48, sub: 'Conga' },
        { label: 'E3', note: 'E3', midi: 52, sub: 'Quinto' }
      ]
    },
    handpan: {
      label: 'Handpan (D Kurd)',
      family: 'percussion',
      strings: [
        { label: 'D3', note: 'D3', midi: 50, sub: 'Ding' },
        { label: 'A3', note: 'A3', midi: 57 },
        { label: 'Bb3', note: 'A#3', midi: 58 },
        { label: 'C4', note: 'C4', midi: 60 },
        { label: 'D4', note: 'D4', midi: 62 },
        { label: 'E4', note: 'E4', midi: 64 },
        { label: 'F4', note: 'F4', midi: 65 },
        { label: 'G4', note: 'G4', midi: 67 },
        { label: 'A4', note: 'A4', midi: 69 }
      ]
    },
    marimba: {
      label: 'Marimba / Xilofone',
      family: 'percussion',
      strings: [
        { label: 'C4', note: 'C4', midi: 60 },
        { label: 'D4', note: 'D4', midi: 62 },
        { label: 'E4', note: 'E4', midi: 64 },
        { label: 'F4', note: 'F4', midi: 65 },
        { label: 'G4', note: 'G4', midi: 67 },
        { label: 'A4', note: 'A4', midi: 69 },
        { label: 'B4', note: 'B4', midi: 71 },
        { label: 'C5', note: 'C5', midi: 72 }
      ]
    },
    bowls: {
      label: 'Tigelas Tibetanas',
      family: 'percussion',
      strings: [
        { label: 'C4', note: 'C4', midi: 60, sub: 'Raiz' },
        { label: 'D4', note: 'D4', midi: 62, sub: 'Sacral' },
        { label: 'E4', note: 'E4', midi: 64, sub: 'Plexo' },
        { label: 'F4', note: 'F4', midi: 65, sub: 'Coração' },
        { label: 'G4', note: 'G4', midi: 67, sub: 'Garganta' },
        { label: 'A4', note: 'A4', midi: 69, sub: '3º Olho' },
        { label: 'B4', note: 'B4', midi: 71, sub: 'Coroa' }
      ]
    },
    kalimba: {
      label: 'Kalimba (C)',
      family: 'percussion',
      strings: [
        { label: 'C4', note: 'C4', midi: 60 },
        { label: 'D4', note: 'D4', midi: 62 },
        { label: 'E4', note: 'E4', midi: 64 },
        { label: 'F4', note: 'F4', midi: 65 },
        { label: 'G4', note: 'G4', midi: 67 },
        { label: 'A4', note: 'A4', midi: 69 },
        { label: 'B4', note: 'B4', midi: 71 },
        { label: 'C5', note: 'C5', midi: 72 }
      ]
    },

    // ── Eletrofones (4) ──────────────────────────────────────────────────────
    keyboard: {
      label: 'Teclado / Piano',
      family: 'electrophones',
      strings: [
        { label: 'C2', note: 'C2', midi: 36 },
        { label: 'C3', note: 'C3', midi: 48 },
        { label: 'A3', note: 'A3', midi: 57 },
        { label: 'C4', note: 'C4', midi: 60, sub: 'Central' },
        { label: 'A4', note: 'A4', midi: 69, sub: 'Ref.' },
        { label: 'C5', note: 'C5', midi: 72 },
        { label: 'C6', note: 'C6', midi: 84 }
      ]
    },
    synth_vco: {
      label: 'Sintetizador VCO',
      family: 'electrophones',
      strings: [
        { label: 'A1', note: 'A1', midi: 33, sub: '55 Hz' },
        { label: 'A2', note: 'A2', midi: 45, sub: '110 Hz' },
        { label: 'A3', note: 'A3', midi: 57, sub: '220 Hz' },
        { label: 'A4', note: 'A4', midi: 69, sub: '440 Hz' },
        { label: 'A5', note: 'A5', midi: 81, sub: '880 Hz' }
      ]
    },
    sub808: {
      label: 'Sub-Bass / 808',
      family: 'electrophones',
      strings: [
        { label: 'C1', note: 'C1', midi: 24 },
        { label: 'D1', note: 'D1', midi: 26 },
        { label: 'E1', note: 'E1', midi: 28 },
        { label: 'F1', note: 'F1', midi: 29 },
        { label: 'G1', note: 'G1', midi: 31 },
        { label: 'A1', note: 'A1', midi: 33 }
      ]
    },
    theremin: {
      label: 'Theremin',
      family: 'electrophones',
      strings: [
        { label: 'C3', note: 'C3', midi: 48 },
        { label: 'G3', note: 'G3', midi: 55 },
        { label: 'C4', note: 'C4', midi: 60 },
        { label: 'E4', note: 'E4', midi: 64 },
        { label: 'G4', note: 'G4', midi: 67 },
        { label: 'C5', note: 'C5', midi: 72 },
        { label: 'A5', note: 'A5', midi: 81 }
      ]
    }
  };

  const LEARN_LIBRARY = [
    // Ciência do Som
    {
      id: 'sci-440',
      category: 'science',
      catLabel: 'Ciência do Som',
      title: 'Padrão Internacional 440 Hz',
      badge: '440 Hz',
      type: 'pure',
      freq: 440,
      body: 'Lá central (A4) definido pela norma ISO 16 como referência universal de afinação para orquestras, estúdios e instrumentos eletrônicos modernos.',
      note: 'Fato acústico: base da escala temperada igual usada no mundo todo.'
    },
    {
      id: 'sci-432',
      category: 'science',
      catLabel: 'Ciência do Som',
      title: 'Afinação Alternativa 432 Hz',
      badge: '432 Hz',
      type: 'pure',
      freq: 432,
      body: 'Fica aproximadamente 31,7 cents abaixo de 440 Hz. Muitos músicos e ouvintes relatam uma sonoridade ligeiramente mais macia, quente e confortável.',
      note: 'Perspectiva equilibrada: preferência estética e subjetiva, sem prova clínica de cura.'
    },
    {
      id: 'sci-256',
      category: 'science',
      catLabel: 'Ciência do Som',
      title: 'Dó Científico (C4 = 256 Hz)',
      badge: '256 Hz',
      type: 'pure',
      freq: 256,
      body: 'Chamado de afinação filosófica ou científica, pois todas as oitavas de Dó são potências exatas de 2 (128, 256, 512, 1024 Hz), facilitando cálculos físicos.',
      note: 'Curiosidade acústica: próximo ao Lá em 430,5 Hz.'
    },
    {
      id: 'sci-128',
      category: 'science',
      catLabel: 'Ciência do Som',
      title: 'Diapasão de Corpo 128 Hz',
      badge: '128 Hz',
      type: 'pure',
      freq: 128,
      body: 'Tom grave e suave muito utilizado em exames de vibração (diapasão médico) e em sessões acústicas de relaxamento com foco em ressonância grave.',
      note: 'Use fones ou caixas com boa resposta de graves para perceber melhor.'
    },
    {
      id: 'sci-cymatics',
      category: 'science',
      catLabel: 'Ciência do Som',
      title: 'Cimática & Harmônicos',
      badge: '512 Hz',
      type: 'pure',
      freq: 512,
      body: 'Cimática é o estudo das formas geométricas geradas por ondas sonoras estacionárias em placas ou líquidos. Experimente na Mandala Cimática da aba Analisador.',
      note: 'Princípio físico clássico demonstrado por Chladni e Faraday.'
    },
    // Solfeggio (9)
    ...SOLFEGGIO_LIST.map((s) => {
      const descMap = {
        174: 'Frequência mais grave da escala Solfeggio, associada tradicionalmente à sensação de segurança, aterramento e alívio de tensão corporal.',
        285: 'Utilizada em práticas de terapia sonora para criar uma atmosfera de restauração, calma e equilíbrio energético.',
        396: 'Tradicionalmente ligada à liberação de inquietações, culpa e medos, servindo como fundo sonoro para respiração consciente.',
        417: 'Associada na tradição sonora à renovação de hábitos, transições e clareza emocional durante períodos de mudança.',
        528: 'Popularmente conhecida como a "Frequência da Harmonia". Muito presente em playlists de meditação, relaxamento e foco suave.',
        639: 'Tradicionalmente relacionada à empatia, harmonia nos relacionamentos e escuta atenta em práticas contemplativas.',
        741: 'Frequência brilhante associada ao foco mental, organização de ideias e alívio da sensação de sobrecarga sensorial.',
        852: 'Tom agudo sereno muito usado em meditação contemplativa, voltado tradicionalmente à percepção interior e intuição.',
        963: 'A nota mais alta da escala Solfeggio, conhecida como "Tom da Coroa" e usada para estados profundos de silêncio e contemplação.'
      };
      return {
        id: `solf-${s.hz}`,
        category: 'solfeggio',
        catLabel: 'Solfeggio',
        title: `${s.hz} Hz — ${s.short}`,
        badge: `${s.hz} Hz`,
        type: 'pure',
        freq: s.hz,
        body: descMap[s.hz],
        note: 'Uso contemplativo/bem-estar; não substitui orientação médica.'
      };
    }),
    // Ondas Cerebrais (5)
    {
      id: 'bw-delta',
      category: 'brainwaves',
      catLabel: 'Ondas Cerebrais',
      title: 'Delta (0,5 – 4 Hz)',
      badge: 'Δ 2 Hz',
      type: 'binaural',
      carrier: 180,
      beat: 2,
      body: 'Associada ao sono profundo e recuperação física. Este áudio usa estéreo binaural (180 Hz L / 182 Hz R) — escute sempre com fones.',
      note: 'Ideal para rotina de descanso noturno em volume baixo.'
    },
    {
      id: 'bw-theta',
      category: 'brainwaves',
      catLabel: 'Ondas Cerebrais',
      title: 'Theta (4 – 8 Hz)',
      badge: 'Δ 6 Hz',
      type: 'binaural',
      carrier: 190,
      beat: 6,
      body: 'Relacionada à meditação profunda, visualizações criativas e transição relaxada entre vigília e sono.',
      note: 'Escute com fones de ouvido em ambiente silencioso.'
    },
    {
      id: 'bw-alpha',
      category: 'brainwaves',
      catLabel: 'Ondas Cerebrais',
      title: 'Alpha (8 – 13 Hz)',
      badge: 'Δ 10 Hz',
      type: 'binaural',
      carrier: 200,
      beat: 10,
      body: 'Característica do foco calmo, leitura tranquila e redução de agitação mental sem sonolência.',
      note: 'Excelente para sessões de estudo leve ou pausa no trabalho.'
    },
    {
      id: 'bw-beta',
      category: 'brainwaves',
      catLabel: 'Ondas Cerebrais',
      title: 'Beta (13 – 30 Hz)',
      badge: 'Δ 18 Hz',
      type: 'binaural',
      carrier: 220,
      beat: 18,
      body: 'Presente no estado de alerta ativo, raciocínio lógico e tarefas analíticas do dia a dia.',
      note: 'Prefira sessões curtas (10–15 min) em volume confortável.'
    },
    {
      id: 'bw-gamma',
      category: 'brainwaves',
      catLabel: 'Ondas Cerebrais',
      title: 'Gamma (30 – 50 Hz)',
      badge: 'Δ 40 Hz',
      type: 'binaural',
      carrier: 250,
      beat: 40,
      body: 'Ligada à atenção concentrada e integração rápida de informações cognitivas.',
      note: 'Mantenha o volume suave para evitar fadiga auditiva.'
    }
  ];

  // ─── Estado Global ─────────────────────────────────────────────────────────
  const FREE_AI_DAILY_LIMIT = 3;

  const state = {
    activeTab: 'analyzer',
    analyzerRefHz: 440,
    tunerRefHz: 440,
    vizMode: 'spectrum',
    tunerFamily: 'chromatic',
    tunerMode: 'chromatic',
    learnFilter: 'all',

    // Autenticação & Assinatura (Supabase)
    supabaseConfig: { supabaseUrl: '', supabaseAnonKey: '' },
    supabaseClient: null,
    session: null,
    profile: null,
    authReady: false,
    checkoutUrlMensal: CHECKOUT_URL_MENSAL,
    checkoutUrlAnual: CHECKOUT_URL_ANUAL,
    pendingCheckoutPlan: null,
    checkoutLoading: false,

    // Última medição válida do analisador (enviada automaticamente ao Tutor IA)
    lastMeasurement: null,
    // Histórico da sessão
    history: [],
    lastAutoLogTime: 0,

    // Diagnóstico do microfone
    lastDiagnosticText: '',

    // Síntese de áudio (Aba 2) — começa em Tom Puro para liberar uso gratuito imediato
    synthMode: 'pure',
    binauralPreset: 'alpha',
    carrierHz: 200,
    beatHz: 10,
    pureHz: 432,
    waveform: 'sine',
    volume: 0.35,
    timerMinutes: 0,
    synthPlaying: false,
    timerEndAt: 0,
    timerInterval: null,
    timerFadeStarted: false,

    // Preview da aba Aprender
    previewId: null,

    // PWA install prompt
    deferredInstallPrompt: null,

    // Chat histórico (apenas role/text para API)
    chatHistory: [],
    chatBusy: false
  };

  // ─── Utilitários ───────────────────────────────────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  let toastTimer = null;
  function showToast(msg, duration = 2800) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), duration);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function midiToFreq(midi, refHz = 440) {
    return refHz * Math.pow(2, (midi - 69) / 12);
  }

  function freqToNoteInfo(freq, refHz = 440) {
    const midiFloat = 69 + 12 * Math.log2(freq / refHz);
    const midiRounded = Math.round(midiFloat);
    const cents = (midiFloat - midiRounded) * 100;
    const noteIndex = ((midiRounded % 12) + 12) % 12;
    const octave = Math.floor(midiRounded / 12) - 1;
    return {
      note: `${NOTE_NAMES[noteIndex]}${octave}`,
      midi: midiRounded,
      cents,
      targetFreq: midiToFreq(midiRounded, refHz)
    };
  }

  function detectSpecialFrequency(freq) {
    if (Math.abs(freq - 432) <= 2.5) return '432 Hz • Afinação Alternativa';
    if (Math.abs(freq - 440) <= 2.5) return '440 Hz • Padrão ISO 16';
    for (const s of SOLFEGGIO_LIST) {
      const tol = Math.min(4.0, Math.max(2.2, s.hz * 0.008));
      if (Math.abs(freq - s.hz) <= tol) {
        return `${s.tag} (${s.short})`;
      }
    }
    return null;
  }

  function formatTimeClock(date = new Date()) {
    return date.toLocaleTimeString('pt-BR', { hour12: false });
  }

  function formatMMSS(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function getBrazilTodayStr() {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function isProActive() {
    if (!state.session || !state.profile) return false;
    if (state.profile.plan !== 'pro' || state.profile.subscription_status !== 'active') return false;
    if (!state.profile.current_period_end) return true;
    const endMs = new Date(state.profile.current_period_end).getTime();
    return Number.isFinite(endMs) && endMs > Date.now();
  }

  function getAiUsedToday() {
    if (!state.profile) return 0;
    return state.profile.ai_last_used_date === getBrazilTodayStr()
      ? Number(state.profile.ai_daily_count || 0)
      : 0;
  }

  function getCheckoutUrlWithEmail(baseUrl) {
    if (!baseUrl || baseUrl.includes('checkout.exemplo.com')) return baseUrl;
    const email = (state.session && state.session.user && state.session.user.email) || '';
    if (!email) return baseUrl;
    try {
      const u = new URL(baseUrl);
      if (!u.searchParams.has('email')) {
        u.searchParams.set('email', email);
      }
      return u.toString();
    } catch {
      const sep = baseUrl.includes('?') ? '&' : '?';
      return `${baseUrl}${sep}email=${encodeURIComponent(email)}`;
    }
  }

  function updateCheckoutLinks() {
    // Botões de checkout agora chamam POST /api/criar-checkout (Mercado Pago)
  }

  function setPlanButtonsLoading(loading, activePlan = null) {
    state.checkoutLoading = loading;
    const btnM = $('#btnPlanMensal');
    const btnA = $('#btnPlanAnual');
    if (btnM) {
      btnM.disabled = loading;
      btnM.textContent = loading && activePlan === 'mensal' ? 'Abrindo Mercado Pago...' : 'Assinar Mensal';
    }
    if (btnA) {
      btnA.disabled = loading;
      btnA.textContent = loading && activePlan === 'anual' ? 'Abrindo Mercado Pago...' : 'Assinar Anual';
    }
  }

  async function startMercadoPagoCheckout(plano) {
    if (state.checkoutLoading) return;

    if (!state.session || !state.session.access_token) {
      state.pendingCheckoutPlan = plano;
      closeModal('modalPro');
      openAuthModal('login', 'Entre ou crie sua conta gratuita para vincular seu plano PRO e seguir para o Mercado Pago.');
      return;
    }

    setPlanButtonsLoading(true, plano);
    try {
      const res = await fetch('/api/criar-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.session.access_token}`
        },
        body: JSON.stringify({ plano })
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        state.pendingCheckoutPlan = plano;
        closeModal('modalPro');
        openAuthModal('login', data.message || 'Sua sessão expirou. Faça login novamente para continuar.');
        return;
      }

      if (!res.ok || !data.checkout_url) {
        throw new Error(data.message || 'Não foi possível iniciar o checkout do Mercado Pago.');
      }

      window.location.href = data.checkout_url;
    } catch (err) {
      const reasonEl = $('#proPaywallReason');
      if (reasonEl) {
        reasonEl.textContent = `⚠️ ${err.message || 'Erro ao gerar pagamento no Mercado Pago.'}`;
        reasonEl.classList.remove('hidden');
      }
      showToast(err.message || 'Erro ao iniciar pagamento.');
      setPlanButtonsLoading(false);
    }
  }

  function showPaymentReturnBanner(kind, text) {
    const banner = $('#paymentReturnBanner');
    const txt = $('#paymentReturnText');
    if (!banner || !txt) return;
    banner.className = `payment-banner ${kind}`;
    txt.textContent = text;
  }

  function handlePaymentReturnParams() {
    let status = null;
    try {
      const params = new URLSearchParams(window.location.search);
      status = params.get('pagamento');
      if (status) {
        window.history.replaceState({}, '', window.location.pathname + window.location.hash);
      }
    } catch {
      return;
    }
    if (!status) return;

    if (status === 'sucesso') {
      showPaymentReturnBanner(
        'success',
        '🎉 Pagamento recebido! Estamos confirmando e ativando seu plano VibraSom PRO...'
      );
      showToast('Pagamento recebido! Sincronizando seu plano PRO...');

      // Recarrega o perfil imediatamente e tenta mais algumas vezes caso o webhook leve alguns segundos
      let attempts = 0;
      const poll = async () => {
        attempts += 1;
        await refreshProfile(false);
        if (isProActive()) {
          showPaymentReturnBanner(
            'success',
            '👑 VibraSom PRO ativado com sucesso! Todos os recursos premium já estão liberados.'
          );
          showToast('👑 VibraSom PRO ativado!');
          return;
        }
        if (attempts < 5) {
          setTimeout(poll, 2500);
        } else {
          showPaymentReturnBanner(
            'success',
            '🎉 Pagamento recebido! Caso o selo PRO ainda não apareça, abra Minha Conta e clique em "Atualizar status da assinatura" em alguns instantes.'
          );
        }
      };
      setTimeout(poll, 800);
    } else if (status === 'pendente') {
      showPaymentReturnBanner(
        'pending',
        '⏳ Pagamento pendente! Assim que o Mercado Pago confirmar (ex.: Pix ou análise do cartão), seu acesso PRO será liberado automaticamente.'
      );
    } else if (status === 'erro') {
      showPaymentReturnBanner(
        'error',
        'O pagamento não foi concluído. Você pode tentar novamente em Planos PRO quando quiser.'
      );
    }
  }

  function openProModal(reasonText = '') {
    updateCheckoutLinks();
    const reasonEl = $('#proPaywallReason');
    if (reasonText) {
      reasonEl.textContent = `🔒 ${reasonText}`;
      reasonEl.classList.remove('hidden');
    } else {
      reasonEl.classList.add('hidden');
    }
    openModal('modalPro');
  }

  function requirePro(featureLabel) {
    if (isProActive()) return true;
    openProModal(featureLabel);
    return false;
  }

  function updatePlanUI() {
    const pro = isProActive();
    document.body.classList.toggle('is-pro', pro);

    const lbl = $('#accountBtnLabel');
    const badge = $('#accountPlanBadge');
    const icon = $('#accountBtnIcon');

    if (state.session && state.session.user) {
      const rawName = (state.profile && state.profile.full_name) || state.session.user.email || 'Conta';
      const firstName = String(rawName).split(/[\s@]/)[0].slice(0, 12);
      icon.textContent = pro ? '👑' : '👤';
      lbl.textContent = firstName || 'Conta';
      badge.textContent = pro ? '👑 PRO' : 'FREE';
      badge.className = `plan-pill ${pro ? 'plan-pill-pro' : 'plan-pill-free'}`;
    } else {
      icon.textContent = '👤';
      lbl.textContent = 'Entrar';
      badge.className = 'plan-pill hidden';
    }

    // Se perdeu status PRO durante a sessão, volta para opções gratuitas seguras
    if (!pro) {
      if (state.synthMode === 'binaural') {
        state.synthMode = 'pure';
        if (state.synthPlaying) SynthEngine.stopSynth(false);
        updateSynthUI();
      }
      if (state.timerMinutes > 0) {
        state.timerMinutes = 0;
        $$('[data-timer-min]').forEach((b) => b.classList.toggle('active', Number(b.dataset.timerMin) === 0));
        clearSessionTimer();
      }
      if (state.tunerRefHz === 432) {
        state.tunerRefHz = 440;
        $$('[data-tuner-ref]').forEach((b) => b.classList.toggle('active', Number(b.dataset.tunerRef) === 440));
        renderTunerStrings();
      }
      if (state.tunerMode !== 'chromatic') {
        state.tunerMode = 'chromatic';
        state.tunerFamily = 'chromatic';
        renderTunerFamilyPills();
        renderTunerStrings();
      }
    }

    updateTutorQuotaUI();
    updateAccountModalUI();
  }

  function updateTutorQuotaUI() {
    const bar = $('#tutorQuotaBar');
    const txt = $('#tutorQuotaText');
    const btn = $('#btnTutorQuotaAction');
    if (!bar || !txt || !btn) return;

    bar.classList.remove('quota-pro', 'quota-limit');

    if (!state.session) {
      txt.textContent = 'Faça login gratuito • 3 perguntas/dia';
      btn.textContent = 'Entrar';
      btn.classList.remove('hidden');
      btn.dataset.action = 'login';
      return;
    }

    if (isProActive()) {
      bar.classList.add('quota-pro');
      txt.textContent = '👑 Plano PRO • Perguntas ilimitadas';
      btn.classList.add('hidden');
      return;
    }

    const used = getAiUsedToday();
    const remaining = Math.max(0, FREE_AI_DAILY_LIMIT - used);
    if (remaining === 0) {
      bar.classList.add('quota-limit');
      txt.textContent = `Limite diário atingido (${FREE_AI_DAILY_LIMIT}/${FREE_AI_DAILY_LIMIT})`;
      btn.textContent = '👑 Assinar PRO';
      btn.classList.remove('hidden');
      btn.dataset.action = 'upgrade';
    } else {
      txt.textContent = `Plano FREE • ${remaining}/${FREE_AI_DAILY_LIMIT} perguntas restantes hoje`;
      btn.textContent = '👑 Ilimitado';
      btn.classList.remove('hidden');
      btn.dataset.action = 'upgrade';
    }
  }

  function updateAccountModalUI() {
    if (!state.session || !state.session.user) return;
    const pro = isProActive();
    $('#accountEmail').textContent = state.session.user.email || '—';

    const planEl = $('#accountPlanValue');
    planEl.textContent = pro ? '👑 PRO' : 'FREE';
    planEl.className = `plan-pill ${pro ? 'plan-pill-pro' : 'plan-pill-free'}`;

    const statusMap = {
      active: 'Ativa',
      inactive: 'Inativa (Plano Gratuito)',
      canceled: 'Cancelada',
      past_due: 'Pagamento pendente'
    };
    const rawStatus = (state.profile && state.profile.subscription_status) || 'inactive';
    const cycleLabel = (state.profile && state.profile.plan_cycle)
      ? ` (${state.profile.plan_cycle})`
      : '';
    $('#accountStatusValue').textContent = (statusMap[rawStatus] || rawStatus) + (pro ? cycleLabel : '');

    if (state.profile && state.profile.current_period_end) {
      const dt = new Date(state.profile.current_period_end);
      $('#accountExpiryValue').textContent = Number.isFinite(dt.getTime())
        ? dt.toLocaleDateString('pt-BR')
        : '—';
    } else {
      $('#accountExpiryValue').textContent = pro ? 'Indeterminado' : '—';
    }

    if (pro) {
      $('#accountAiUsage').textContent = 'Ilimitado (PRO)';
    } else {
      $('#accountAiUsage').textContent = `${getAiUsedToday()}/${FREE_AI_DAILY_LIMIT} perguntas`;
    }

    $('#btnAccountUpgrade').classList.toggle('hidden', pro);
  }

  // ─── Autenticação Supabase ─────────────────────────────────────────────────
  function setAuthFeedback(msg, type = 'info') {
    const el = $('#authFeedback');
    if (!el) return;
    if (!msg) {
      el.className = 'auth-feedback hidden';
      el.textContent = '';
      return;
    }
    el.textContent = msg;
    el.className = `auth-feedback ${type}`;
  }

  function switchAuthTab(tab) {
    setAuthFeedback('');
    $('#authTabs').classList.toggle('hidden', tab === 'recovery');
    $$('[data-auth-tab]').forEach((b) => b.classList.toggle('active', b.dataset.authTab === tab));
    $('#formLogin').classList.toggle('hidden', tab !== 'login');
    $('#formSignup').classList.toggle('hidden', tab !== 'signup');
    $('#formForgot').classList.toggle('hidden', tab !== 'forgot');
    $('#formRecovery').classList.toggle('hidden', tab !== 'recovery');

    if (tab === 'recovery') {
      $('#modalAuthTitle').textContent = 'Definir nova senha';
      $('#modalAuthSubtitle').textContent = 'Escolha uma nova senha para acessar sua conta.';
    } else {
      $('#modalAuthTitle').textContent = 'Sua conta VibraSom';
      $('#modalAuthSubtitle').textContent = 'Acesse o Tutor IA gratuito (3/dia) e sincronize sua assinatura PRO.';
    }
  }

  function openAuthModal(defaultTab = 'login', noticeMsg = '') {
    switchAuthTab(defaultTab);
    if (noticeMsg) setAuthFeedback(noticeMsg, 'info');
    openModal('modalAuth');
  }

  async function refreshProfile(showFeedback = false) {
    if (!state.supabaseClient || !state.session || !state.session.user) {
      state.profile = null;
      updatePlanUI();
      return null;
    }

    try {
      const { data, error } = await state.supabaseClient
        .from('profiles')
        .select('id,email,full_name,plan,subscription_status,plan_cycle,current_period_end,payment_provider,ai_daily_count,ai_last_used_date')
        .eq('id', state.session.user.id)
        .maybeSingle();

      if (error) throw error;
      state.profile = data || null;
      updatePlanUI();
      if (showFeedback) {
        showToast(isProActive() ? '👑 Assinatura PRO ativa!' : 'Status atualizado (Plano FREE).');
      }
      return data;
    } catch (err) {
      if (showFeedback) showToast('Não foi possível atualizar o status agora.');
      return null;
    }
  }

  async function initSupabaseAndConfig() {
    try {
      const res = await fetch('/api/config', { cache: 'no-store' });
      if (res.ok) {
        const cfg = await res.json();
        if (cfg.checkoutUrlMensal) state.checkoutUrlMensal = cfg.checkoutUrlMensal;
        if (cfg.checkoutUrlAnual) state.checkoutUrlAnual = cfg.checkoutUrlAnual;
        state.supabaseConfig = {
          supabaseUrl: cfg.supabaseUrl || '',
          supabaseAnonKey: cfg.supabaseAnonKey || ''
        };
      }
    } catch {
      // Silencioso: app continua funcionando offline/localmente
    }

    updateCheckoutLinks();

    const { supabaseUrl, supabaseAnonKey } = state.supabaseConfig;
    if (!supabaseUrl || !supabaseAnonKey || !window.supabase || !window.supabase.createClient) {
      state.authReady = true;
      updatePlanUI();
      return;
    }

    state.supabaseClient = window.supabase.createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });

    state.supabaseClient.auth.onAuthStateChange((event, session) => {
      state.session = session || null;
      if (event === 'PASSWORD_RECOVERY') {
        openAuthModal('recovery');
      }
      if (session && session.user) {
        setTimeout(() => { refreshProfile(false); }, 0);
      } else {
        state.profile = null;
        updatePlanUI();
      }
    });

    const { data } = await state.supabaseClient.auth.getSession();
    state.session = (data && data.session) || null;
    if (state.session) {
      await refreshProfile(false);
    } else {
      updatePlanUI();
    }
    state.authReady = true;
  }

  // ─── Detecção de Pitch (Autocorrelação Normalizada / NSDF + Parabólica) ────
  const pitchHistory = [];

  function computePitchAndMetrics(timeBuffer, sampleRate) {
    const len = timeBuffer.length;
    let sumSq = 0;
    for (let i = 0; i < len; i++) {
      sumSq += timeBuffer[i] * timeBuffer[i];
    }
    const rms = Math.sqrt(sumSq / len);
    const db = rms > 0.00001 ? 20 * Math.log10(rms) : -100;

    // Gate de silêncio
    if (rms < 0.008) {
      return { freq: null, rms, db };
    }

    const minFreq = 28;
    const maxFreq = 1800;
    const minLag = Math.max(2, Math.floor(sampleRate / maxFreq));
    const maxLag = Math.min(Math.floor(len / 2), Math.floor(sampleRate / minFreq));

    // Subamostra para manter 60fps confortáveis no celular em fftSize 4096
    const step = 1;
    const nsdf = new Float32Array(maxLag + 1);
    const calcLen = Math.min(1800, len - maxLag);

    for (let lag = minLag; lag <= maxLag; lag += step) {
      let acf = 0;
      let m = 0;
      for (let i = 0; i < calcLen; i += 2) {
        const a = timeBuffer[i];
        const b = timeBuffer[i + lag];
        acf += a * b;
        m += a * a + b * b;
      }
      nsdf[lag] = m > 0 ? (2 * acf) / m : 0;
    }

    // Encontra picos positivos após o primeiro cruzamento descendente por zero
    let bestLag = -1;
    let bestVal = 0;
    const peaks = [];
    let passedZero = false;
    let curMaxLag = -1;
    let curMaxVal = -1;

    for (let lag = minLag; lag <= maxLag; lag++) {
      const val = nsdf[lag];
      if (!passedZero) {
        if (val < 0) passedZero = true;
        continue;
      }
      if (val > 0) {
        if (val > curMaxVal) {
          curMaxVal = val;
          curMaxLag = lag;
        }
      } else if (curMaxLag !== -1) {
        peaks.push({ lag: curMaxLag, val: curMaxVal });
        if (curMaxVal > bestVal) {
          bestVal = curMaxVal;
          bestLag = curMaxLag;
        }
        curMaxLag = -1;
        curMaxVal = -1;
      }
    }
    if (curMaxLag !== -1) {
      peaks.push({ lag: curMaxLag, val: curMaxVal });
      if (curMaxVal > bestVal) {
        bestVal = curMaxVal;
        bestLag = curMaxLag;
      }
    }

    // Threshold de clareza tonal
    if (bestLag === -1 || bestVal < 0.58) {
      return { freq: null, rms, db };
    }

    // Escolhe o primeiro pico relevante (>= 88% do máximo global) para evitar erro de oitava
    const threshold = bestVal * 0.88;
    let chosenLag = bestLag;
    for (const p of peaks) {
      if (p.val >= threshold) {
        chosenLag = p.lag;
        break;
      }
    }

    // Interpolação parabólica para precisão sub-Hz
    let refinedLag = chosenLag;
    if (chosenLag > minLag && chosenLag < maxLag) {
      const y0 = nsdf[chosenLag - 1];
      const y1 = nsdf[chosenLag];
      const y2 = nsdf[chosenLag + 1];
      const denom = 2 * (y0 - 2 * y1 + y2);
      if (Math.abs(denom) > 1e-6) {
        const delta = (y0 - y2) / denom;
        if (Math.abs(delta) < 1) {
          refinedLag = chosenLag + delta;
        }
      }
    }

    const freq = sampleRate / refinedLag;
    if (!Number.isFinite(freq) || freq < minFreq || freq > maxFreq) {
      return { freq: null, rms, db };
    }

    return { freq, rms, db, clarity: bestVal };
  }

  function computeStability(freq) {
    if (!freq) {
      if (pitchHistory.length > 0) pitchHistory.shift();
      return 0;
    }
    pitchHistory.push(freq);
    if (pitchHistory.length > 15) pitchHistory.shift();
    if (pitchHistory.length < 3) return 45;

    const mean = pitchHistory.reduce((a, b) => a + b, 0) / pitchHistory.length;
    const variance = pitchHistory.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / pitchHistory.length;
    const relStd = Math.sqrt(variance) / mean; // desvio relativo
    const stability = Math.max(0, Math.min(100, 100 - relStd * 1800));
    return stability;
  }

  // ─── Gerenciador de Microfone Mobile-Safe ──────────────────────────────────
  const MicManager = {
    stream: null,
    audioCtx: null,
    source: null,
    analyser: null,
    timeBuffer: null,
    freqBuffer: null,
    active: false,
    owner: null, // 'analyzer' | 'tuner'
    rafId: null,

    async start(owner) {
      // Se já está ativo no mesmo dono, desliga
      if (this.active && this.owner === owner) {
        this.stop();
        return;
      }

      // Se estava ativo em outro módulo, apenas transfere
      if (this.active && this.owner !== owner) {
        this.owner = owner;
        updateMicButtonsUI();
        return;
      }

      // OBTEM getUserMedia DIRETAMENTE NO CLIQUE ANTES DE CRIAR/RESUMIR AudioContext!
      // Crucial para compatibilidade com iOS Safari e Android Chrome.
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const fakeErr = new Error('navigator.mediaDevices.getUserMedia não está disponível neste navegador ou contexto HTTP inseguro.');
        fakeErr.name = window.isSecureContext ? 'NotSupportedError' : 'SecurityError';
        await this.showDiagnostic(fakeErr, 'API indisponível');
        return;
      }

      let stream = null;
      let attemptInfo = 'Ideal (sem filtros de voz)';

      try {
        // 1ª tentativa: áudio cru sem supressão/cancelamento para máxima precisão em Hz
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
          }
        });
      } catch (firstErr) {
        attemptInfo = `Fallback { audio: true } após falha (${firstErr.name || 'Erro'})`;
        try {
          // 2ª tentativa: fallback simples universal
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch (secondErr) {
          await this.showDiagnostic(secondErr, attemptInfo, firstErr);
          return;
        }
      }

      try {
        // Somente AGORA cria/resume o AudioContext
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!this.audioCtx) {
          this.audioCtx = new AudioCtx();
        }
        if (this.audioCtx.state === 'suspended') {
          await this.audioCtx.resume();
        }

        this.stream = stream;
        this.source = this.audioCtx.createMediaStreamSource(stream);
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 4096;
        this.analyser.smoothingTimeConstant = 0.72;
        // NUNCA conecta ao destination (evita microfonia!)
        this.source.connect(this.analyser);

        this.timeBuffer = new Float32Array(this.analyser.fftSize);
        this.freqBuffer = new Uint8Array(this.analyser.frequencyBinCount);
        this.active = true;
        this.owner = owner;
        pitchHistory.length = 0;

        hideDiagnostic();
        updateMicButtonsUI();
        showToast('Microfone ativado!');
        this.loop();
      } catch (ctxErr) {
        if (stream) {
          stream.getTracks().forEach((t) => t.stop());
        }
        await this.showDiagnostic(ctxErr, 'Inicialização do AudioContext');
      }
    },

    stop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.source) {
        try { this.source.disconnect(); } catch {}
        this.source = null;
      }
      if (this.stream) {
        this.stream.getTracks().forEach((t) => t.stop());
        this.stream = null;
      }
      this.active = false;
      this.owner = null;
      pitchHistory.length = 0;
      updateMicButtonsUI();
      resetLiveReadouts();
    },

    loop() {
      if (!this.active || !this.analyser) return;

      this.analyser.getFloatTimeDomainData(this.timeBuffer);
      this.analyser.getByteFrequencyData(this.freqBuffer);

      const sampleRate = this.audioCtx.sampleRate;
      const result = computePitchAndMetrics(this.timeBuffer, sampleRate);
      const stability = computeStability(result.freq);

      let noteInfo = null;
      let specialTag = null;
      if (result.freq) {
        const activeRef = state.activeTab === 'tuner' ? state.tunerRefHz : state.analyzerRefHz;
        noteInfo = freqToNoteInfo(result.freq, activeRef);
        specialTag = detectSpecialFrequency(result.freq);

        state.lastMeasurement = {
          frequency: result.freq,
          note: noteInfo.note,
          cents: noteInfo.cents,
          db: result.db,
          stability,
          detectedTag: specialTag,
          referenceHz: activeRef,
          time: formatTimeClock()
        };
        updateTutorContextBanner();
      }

      if (state.activeTab === 'analyzer') {
        updateAnalyzerUI(result, noteInfo, stability, specialTag);
        drawVisualizer(result, stability);

        // Registro automático de leituras estáveis
        const autoChk = $('#chkAutoLog');
        if (
          autoChk &&
          autoChk.checked &&
          result.freq &&
          stability >= 72 &&
          Date.now() - state.lastAutoLogTime >= 1500
        ) {
          state.lastAutoLogTime = Date.now();
          logMeasurement(state.lastMeasurement, true);
        }
      } else if (state.activeTab === 'tuner') {
        updateTunerUI(result, noteInfo);
      }

      this.rafId = requestAnimationFrame(() => this.loop());
    },

    async showDiagnostic(err, attemptInfo, firstErr = null) {
      let permState = 'Indisponível (Permissions API não suportada)';
      try {
        if (navigator.permissions && navigator.permissions.query) {
          const status = await navigator.permissions.query({ name: 'microphone' });
          permState = status.state;
        }
      } catch (permErr) {
        permState = `Erro ao consultar: ${permErr.name || permErr.message}`;
      }

      const name = (err && err.name) || 'UnknownError';
      const msg = (err && err.message) || String(err);

      let advice = 'Verifique as permissões de microfone do navegador e tente novamente.';
      if (!window.isSecureContext) {
        advice = 'Este endereço não é seguro (HTTP). O microfone exige HTTPS (ex.: Vercel) ou localhost.';
      } else if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        advice = 'A permissão do microfone foi bloqueada. Toque no ícone de cadeado/configurações ao lado da URL, mude Microfone para "Permitir" e recarregue a página.';
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        advice = 'Nenhum microfone encontrado neste dispositivo. Verifique se há um microfone conectado ou fone com mic.';
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        advice = 'O microfone pode estar sendo usado por outro aplicativo (chamada, gravador, WhatsApp). Feche outros apps e tente novamente.';
      }

      const lines = [
        `Erro: ${name}`,
        `Mensagem: ${msg}`,
        `Tentativa: ${attemptInfo}`,
        firstErr ? `Erro 1ª tentativa: ${firstErr.name} — ${firstErr.message}` : null,
        `Permissions API (microphone): ${permState}`,
        `isSecureContext: ${window.isSecureContext}`,
        `Protocolo / URL: ${location.protocol} // ${location.host}${location.pathname}`,
        `AudioContext: ${typeof (window.AudioContext || window.webkitAudioContext)}`,
        `Navegador: ${navigator.userAgent}`,
        `Horário: ${new Date().toISOString()}`
      ].filter(Boolean);

      state.lastDiagnosticText = lines.join('\n');

      const panel = $('#micDiagnosticPanel');
      $('#diagnosticAdvice').textContent = advice;
      $('#diagnosticDetails').textContent = state.lastDiagnosticText;
      panel.classList.remove('hidden');

      // Garante visibilidade também na aba Afinador
      if (state.activeTab === 'tuner') {
        const placeholder = $('#tunerDiagPlaceholder');
        if (placeholder) placeholder.appendChild(panel);
      } else {
        const anchor = $('#tab-analyzer .readout-hero');
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(panel, anchor);
      }
      panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  function hideDiagnostic() {
    $('#micDiagnosticPanel').classList.add('hidden');
  }

  function updateMicButtonsUI() {
    const aBtn = $('#btnAnalyzerMic');
    const aLbl = $('#analyzerMicLabel');
    const tBtn = $('#btnTunerMic');
    const tLbl = $('#tunerMicLabel');
    const hint = $('#canvasOverlayHint');

    if (MicManager.active) {
      aBtn.classList.add('is-active');
      aLbl.textContent = 'Parar Microfone';
      tBtn.classList.add('is-active');
      tLbl.textContent = 'Parar Microfone';
      hint.classList.add('hidden-hint');
    } else {
      aBtn.classList.remove('is-active');
      aLbl.textContent = 'Ativar Microfone';
      tBtn.classList.remove('is-active');
      tLbl.textContent = 'Ativar Microfone';
      hint.classList.remove('hidden-hint');
    }
  }

  function resetLiveReadouts() {
    $('#liveHz').textContent = '0.0';
    $('#liveNote').textContent = '--';
    $('#liveCents').textContent = '0¢';
    $('#liveDb').textContent = '-∞ dB';
    $('#liveStability').textContent = '0%';
    $('#stabilityFill').style.width = '0%';
    const status = $('#liveStatus');
    status.textContent = 'Aguardando';
    status.className = 'metric-val status-idle';
    $('#liveSpecialBadge').classList.add('hidden');

    // Afinador
    $('#tunerNote').textContent = '--';
    $('#tunerNote').className = 'tuner-note';
    $('#tunerHz').textContent = '-- Hz';
    $('#tunerCents').textContent = '0¢';
    $('#tunerHint').textContent = 'Ative o microfone ou toque uma corda abaixo';
    $('#tunerNeedle').setAttribute('transform', 'rotate(0 180 185)');
  }

  // ─── UI: Aba 1 Analisador ──────────────────────────────────────────────────
  function updateAnalyzerUI(result, noteInfo, stability, specialTag) {
    const dbText = result.db <= -90 ? '-∞ dB' : `${result.db.toFixed(1)} dB`;
    $('#liveDb').textContent = dbText;

    if (!result.freq || !noteInfo) {
      $('#liveStability').textContent = '0%';
      $('#stabilityFill').style.width = '0%';
      const status = $('#liveStatus');
      status.textContent = 'Silêncio';
      status.className = 'metric-val status-idle';
      return;
    }

    $('#liveHz').textContent = result.freq.toFixed(1);
    $('#liveNote').textContent = noteInfo.note;
    const c = Math.round(noteInfo.cents);
    $('#liveCents').textContent = `${c >= 0 ? '+' : ''}${c}¢`;
    $('#liveStability').textContent = `${Math.round(stability)}%`;
    $('#stabilityFill').style.width = `${Math.round(stability)}%`;

    const status = $('#liveStatus');
    if (Math.abs(noteInfo.cents) <= 3) {
      status.textContent = 'Preciso';
      status.className = 'metric-val status-ok';
    } else if (Math.abs(noteInfo.cents) <= 15) {
      status.textContent = 'Próximo';
      status.className = 'metric-val status-warn';
    } else {
      status.textContent = 'Desviado';
      status.className = 'metric-val status-off';
    }

    const badge = $('#liveSpecialBadge');
    if (specialTag) {
      badge.textContent = `✨ ${specialTag}`;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  // Visualizador Canvas (Espectro & Ondas / Mandala Cimática)
  let mandalaPhase = 0;

  function resizeCanvasIfNeeded(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width * dpr));
    const h = Math.max(200, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { w, h, dpr };
  }

  function drawIdleVisualizer() {
    const canvas = $('#analyzerCanvas');
    if (!canvas) return;
    const { w, h } = resizeCanvasIfNeeded(canvas);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Grade sutil
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    // Onda decorativa calma
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#22d3ee');
    grad.addColorStop(1, '#a855f7');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const nx = (x / w) * Math.PI * 6;
      const env = Math.sin((x / w) * Math.PI);
      const y = h / 2 + Math.sin(nx) * (h * 0.1) * env;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawVisualizer(result, stability) {
    const canvas = $('#analyzerCanvas');
    if (!canvas || !MicManager.freqBuffer || !MicManager.timeBuffer) return;
    const { w, h, dpr } = resizeCanvasIfNeeded(canvas);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = 'rgba(6, 9, 17, 0.38)';
    ctx.fillRect(0, 0, w, h);

    if (state.vizMode === 'spectrum') {
      // Barras FFT (foco nas frequências mais úteis: 0 a ~4 kHz)
      const bars = 64;
      const maxBin = Math.min(MicManager.freqBuffer.length, 320);
      const barW = w / bars;
      const barGrad = ctx.createLinearGradient(0, h, 0, 0);
      barGrad.addColorStop(0, 'rgba(34, 211, 238, 0.85)');
      barGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.78)');
      barGrad.addColorStop(1, 'rgba(168, 85, 247, 0.92)');

      ctx.fillStyle = barGrad;
      for (let i = 0; i < bars; i++) {
        const start = Math.floor((i / bars) * maxBin);
        const end = Math.max(start + 1, Math.floor(((i + 1) / bars) * maxBin));
        let sum = 0;
        for (let b = start; b < end; b++) sum += MicManager.freqBuffer[b];
        const avg = sum / (end - start) / 255;
        const bh = Math.max(3, avg * h * 0.84);
        const x = i * barW + barW * 0.14;
        const bw = Math.max(2, barW * 0.72);
        ctx.fillRect(x, h - bh, bw, bh);
      }

      // Forma de onda sobreposta
      const waveGrad = ctx.createLinearGradient(0, 0, w, 0);
      waveGrad.addColorStop(0, '#a5f3fc');
      waveGrad.addColorStop(0.5, '#38bdf8');
      waveGrad.addColorStop(1, '#d8b4fe');
      ctx.strokeStyle = waveGrad;
      ctx.lineWidth = 2.2 * dpr;
      ctx.beginPath();
      const buf = MicManager.timeBuffer;
      const slice = Math.floor(buf.length / 2);
      for (let i = 0; i < slice; i += 2) {
        const x = (i / slice) * w;
        const y = h * 0.48 + buf[i] * h * 0.95;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else {
      // Mandala Cimática (curvas harmônicas polares guiadas por Hz e dB)
      const cx = w / 2;
      const cy = h / 2;
      const baseR = Math.min(w, h) * 0.34;
      const freq = result.freq || 180;
      const energy = Math.max(0.18, Math.min(1.0, (result.rms || 0.02) * 5.2));
      const petals = Math.max(3, Math.min(14, Math.round(3 + (Math.log2(freq / 65) * 2.2))));
      const subHarm = Math.max(2, Math.round((freq % 100) / 14) + 2);
      mandalaPhase += 0.012 + energy * 0.02;

      const radialGlow = ctx.createRadialGradient(cx, cy, baseR * 0.1, cx, cy, baseR * 1.4);
      radialGlow.addColorStop(0, `rgba(34, 211, 238, ${0.18 * energy})`);
      radialGlow.addColorStop(0.6, `rgba(168, 85, 247, ${0.14 * energy})`);
      radialGlow.addColorStop(1, 'rgba(6, 9, 17, 0)');
      ctx.fillStyle = radialGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // 3 anéis harmônicos simétricos
      const layers = [
        { k: petals, amp: 0.30, color: '#22d3ee', lw: 2.2, ph: mandalaPhase },
        { k: petals + 2, amp: 0.22, color: '#a855f7', lw: 1.7, ph: -mandalaPhase * 0.7 },
        { k: subHarm * 2, amp: 0.14, color: '#f8fafc', lw: 1.2, ph: mandalaPhase * 1.3 }
      ];

      for (const layer of layers) {
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.lw * dpr;
        ctx.globalAlpha = 0.55 + energy * 0.35;
        ctx.beginPath();
        const steps = 280;
        for (let i = 0; i <= steps; i++) {
          const theta = (i / steps) * Math.PI * 2;
          const wave = Math.sin(theta * layer.k + layer.ph) * Math.cos(theta * 2 - layer.ph * 0.5);
          const r = baseR * (0.72 + energy * 0.26) + baseR * layer.amp * energy * wave;
          const x = cx + Math.cos(theta) * r;
          const y = cy + Math.sin(theta) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }

      // Pontos nodais luminosos
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = stability >= 75 ? '#10b981' : '#22d3ee';
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2 + mandalaPhase * 0.4;
        const r = baseR * (0.85 + energy * 0.22);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, (3 + energy * 2.5) * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Rótulo central Hz
      ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
      ctx.font = `700 ${Math.round(14 * dpr)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(result.freq ? `${result.freq.toFixed(1)} Hz` : 'Cimática', cx, cy);
    }
  }

  // ─── Histórico, Estatísticas & Exportações ─────────────────────────────────
  function logMeasurement(m, isAuto = false) {
    if (!m || !Number.isFinite(m.frequency)) {
      if (!isAuto) showToast('Nenhuma frequência ativa para registrar.');
      return;
    }
    state.history.unshift({
      time: m.time || formatTimeClock(),
      frequency: Number(m.frequency.toFixed(1)),
      note: m.note,
      cents: Math.round(m.cents),
      db: Number(m.db.toFixed(1)),
      stability: Math.round(m.stability),
      tag: m.detectedTag || ''
    });
    if (state.history.length > 200) state.history.pop();
    renderHistory();
    if (!isAuto) showToast(`Registrado: ${m.frequency.toFixed(1)} Hz (${m.note})`);
  }

  function getHistoryStats() {
    if (state.history.length === 0) return null;
    const freqs = state.history.map((r) => r.frequency);
    const min = Math.min(...freqs);
    const max = Math.max(...freqs);
    const avg = freqs.reduce((a, b) => a + b, 0) / freqs.length;
    return { count: freqs.length, avg, min, max };
  }

  function renderHistory() {
    const body = $('#historyBody');
    const stats = getHistoryStats();
    if (!stats) {
      $('#statCount').textContent = '0';
      $('#statAvg').textContent = '-- Hz';
      $('#statMin').textContent = '-- Hz';
      $('#statMax').textContent = '-- Hz';
      body.innerHTML = '<tr class="empty-row"><td colspan="7">Nenhuma leitura registrada nesta sessão ainda.</td></tr>';
      return;
    }

    $('#statCount').textContent = String(stats.count);
    $('#statAvg').textContent = `${stats.avg.toFixed(1)} Hz`;
    $('#statMin').textContent = `${stats.min.toFixed(1)} Hz`;
    $('#statMax').textContent = `${stats.max.toFixed(1)} Hz`;

    body.innerHTML = state.history.slice(0, 60).map((r) => {
      const cText = `${r.cents >= 0 ? '+' : ''}${r.cents}¢`;
      return `<tr>
        <td>${escapeHtml(r.time)}</td>
        <td class="tabular-nums"><strong>${r.frequency.toFixed(1)}</strong></td>
        <td>${escapeHtml(r.note)}</td>
        <td class="tabular-nums">${cText}</td>
        <td class="tabular-nums">${r.db.toFixed(1)} dB</td>
        <td class="tabular-nums">${r.stability}%</td>
        <td>${escapeHtml(r.tag || '—')}</td>
      </tr>`;
    }).join('');
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportTXT() {
    if (!requirePro('A exportação de relatórios (.TXT, .CSV e PDF) é exclusiva do plano PRO.')) return;
    const stats = getHistoryStats();
    if (!stats) return showToast('Registre pelo menos uma leitura antes de exportar.');
    const lines = [
      'VibraSom PRO — Relatório de Sessão Sonora',
      `Gerado em: ${new Date().toLocaleString('pt-BR')}`,
      `Referência: A4 = ${state.analyzerRefHz} Hz`,
      `Total de leituras: ${stats.count} | Média: ${stats.avg.toFixed(1)} Hz | Mínima: ${stats.min.toFixed(1)} Hz | Máxima: ${stats.max.toFixed(1)} Hz`,
      '--------------------------------------------------------------------',
      'HORA     | HZ      | NOTA | DESVIO | INTENS.  | ESTAB. | DETECÇÃO'
    ];
    for (const r of state.history) {
      const c = `${r.cents >= 0 ? '+' : ''}${r.cents}¢`;
      lines.push(
        `${r.time} | ${r.frequency.toFixed(1).padStart(7)} | ${r.note.padEnd(4)} | ${c.padStart(6)} | ${r.db.toFixed(1).padStart(5)} dB | ${String(r.stability).padStart(4)}%  | ${r.tag || '-'}`
      );
    }
    downloadFile('vibrasom-sessao.txt', lines.join('\r\n'), 'text/plain;charset=utf-8');
    showToast('Relatório .TXT exportado!');
  }

  function exportCSV() {
    if (!requirePro('A exportação de relatórios (.TXT, .CSV e PDF) é exclusiva do plano PRO.')) return;
    const stats = getHistoryStats();
    if (!stats) return showToast('Registre pelo menos uma leitura antes de exportar.');
    const rows = ['Hora,Frequencia_Hz,Nota,Desvio_Cents,Intensidade_dB,Estabilidade_Pct,Deteccao'];
    for (const r of state.history) {
      const tagEsc = `"${String(r.tag || '').replace(/"/g, '""')}"`;
      rows.push(`${r.time},${r.frequency.toFixed(1)},${r.note},${r.cents},${r.db.toFixed(1)},${r.stability},${tagEsc}`);
    }
    // UTF-8 BOM para abrir com acentos perfeitos no Excel
    downloadFile('vibrasom-sessao.csv', '\uFEFF' + rows.join('\r\n'), 'text/csv;charset=utf-8');
    showToast('Planilha .CSV exportada!');
  }

  function exportPDF() {
    if (!requirePro('A exportação de relatórios (.TXT, .CSV e PDF) é exclusiva do plano PRO.')) return;
    const stats = getHistoryStats();
    if (!stats) return showToast('Registre pelo menos uma leitura antes de gerar o PDF.');
    $('#printMeta').textContent = `Gerado em ${new Date().toLocaleString('pt-BR')} • Referência A4 = ${state.analyzerRefHz} Hz`;
    $('#printStats').innerHTML = `
      <span><strong>Leituras:</strong> ${stats.count}</span>
      <span><strong>Média:</strong> ${stats.avg.toFixed(1)} Hz</span>
      <span><strong>Mínima:</strong> ${stats.min.toFixed(1)} Hz</span>
      <span><strong>Máxima:</strong> ${stats.max.toFixed(1)} Hz</span>
    `;
    $('#printHistoryBody').innerHTML = state.history.map((r) => `
      <tr>
        <td>${escapeHtml(r.time)}</td>
        <td>${r.frequency.toFixed(1)}</td>
        <td>${escapeHtml(r.note)}</td>
        <td>${r.cents >= 0 ? '+' : ''}${r.cents}¢</td>
        <td>${r.db.toFixed(1)} dB</td>
        <td>${r.stability}%</td>
        <td>${escapeHtml(r.tag || '—')}</td>
      </tr>
    `).join('');
    window.print();
  }

  // ─── Síntese de Áudio (Binaural, Tom Puro, Cordas & Preview Aprender) ──────
  const SynthEngine = {
    ctx: null,
    masterGain: null,
    oscL: null,
    oscR: null,
    oscPure: null,
    panL: null,
    panR: null,
    merger: null,
    stringOsc: null,
    stringGain: null,

    ensureContext() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },

    stopAllNodes() {
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.04);
      }
      const toStop = [this.oscL, this.oscR, this.oscPure];
      this.oscL = this.oscR = this.oscPure = null;
      setTimeout(() => {
        for (const osc of toStop) {
          if (osc) {
            try { osc.stop(); osc.disconnect(); } catch {}
          }
        }
      }, 180);
    },

    startSynth() {
      stopLearnPreview(false);
      const ctx = this.ensureContext();
      this.stopAllNodes();

      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.connect(ctx.destination);
      this.masterGain = gain;

      if (state.synthMode === 'binaural') {
        const oscL = ctx.createOscillator();
        const oscR = ctx.createOscillator();
        oscL.type = 'sine';
        oscR.type = 'sine';
        oscL.frequency.setValueAtTime(state.carrierHz, now);
        oscR.frequency.setValueAtTime(state.carrierHz + state.beatHz, now);

        if (typeof ctx.createStereoPanner === 'function') {
          const panL = ctx.createStereoPanner();
          const panR = ctx.createStereoPanner();
          panL.pan.value = -1;
          panR.pan.value = 1;
          oscL.connect(panL).connect(gain);
          oscR.connect(panR).connect(gain);
          this.panL = panL;
          this.panR = panR;
        } else {
          // Fallback para navegadores sem StereoPannerNode
          const merger = ctx.createChannelMerger(2);
          oscL.connect(merger, 0, 0);
          oscR.connect(merger, 0, 1);
          merger.connect(gain);
          this.merger = merger;
        }

        oscL.start(now);
        oscR.start(now);
        this.oscL = oscL;
        this.oscR = oscR;
      } else {
        const osc = ctx.createOscillator();
        osc.type = state.waveform;
        osc.frequency.setValueAtTime(state.pureHz, now);
        osc.connect(gain);
        osc.start(now);
        this.oscPure = osc;
      }

      // Fade-in suave anti-click
      gain.gain.setTargetAtTime(Math.max(0.0001, state.volume * 0.45), now, 0.14);
      state.synthPlaying = true;
      startSessionTimer();
      updateSynthUI();
    },

    stopSynth(smooth = false) {
      clearSessionTimer();
      state.synthPlaying = false;
      if (smooth && this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.5);
      }
      this.stopAllNodes();
      updateSynthUI();
    },

    updateParamsLive() {
      if (!state.synthPlaying || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (this.oscL && this.oscR) {
        this.oscL.frequency.setTargetAtTime(state.carrierHz, now, 0.04);
        this.oscR.frequency.setTargetAtTime(state.carrierHz + state.beatHz, now, 0.04);
      }
      if (this.oscPure) {
        this.oscPure.type = state.waveform;
        this.oscPure.frequency.setTargetAtTime(state.pureHz, now, 0.04);
      }
      if (this.masterGain && !state.timerFadeStarted) {
        this.masterGain.gain.setTargetAtTime(Math.max(0.0001, state.volume * 0.45), now, 0.06);
      }
    },

    playReferenceString(freq) {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);

      const g2 = ctx.createGain();
      // Reforça a 2ª harmônica em sub-graves (< 85 Hz) para ficar audível no alto-falante do celular
      g2.gain.setValueAtTime(freq < 85 ? 0.38 : 0.18, now);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.28, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 2.1);

      osc.connect(g);
      osc2.connect(g2).connect(g);
      g.connect(ctx.destination);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + 2.15);
      osc2.stop(now + 2.15);
    }
  };

  // Timer da sessão com fade-out automático nos últimos 5s
  function startSessionTimer() {
    clearSessionTimer();
    state.timerFadeStarted = false;
    if (state.timerMinutes <= 0) {
      $('#timerCountdown').textContent = 'Livre';
      return;
    }
    state.timerEndAt = Date.now() + state.timerMinutes * 60 * 1000;
    $('#timerCountdown').textContent = formatMMSS(state.timerEndAt - Date.now());

    state.timerInterval = setInterval(() => {
      if (!state.synthPlaying) {
        clearSessionTimer();
        return;
      }
      const remaining = state.timerEndAt - Date.now();
      if (remaining <= 0) {
        $('#timerCountdown').textContent = '00:00';
        SynthEngine.stopSynth(false);
        showToast('Sessão concluída com fade-out suave.');
        return;
      }
      $('#timerCountdown').textContent = formatMMSS(remaining);

      if (remaining <= 5000 && !state.timerFadeStarted && SynthEngine.masterGain && SynthEngine.ctx) {
        state.timerFadeStarted = true;
        const now = SynthEngine.ctx.currentTime;
        SynthEngine.masterGain.gain.cancelScheduledValues(now);
        SynthEngine.masterGain.gain.setValueAtTime(Math.max(0.0001, SynthEngine.masterGain.gain.value), now);
        SynthEngine.masterGain.gain.linearRampToValueAtTime(0.0001, now + remaining / 1000);
      }
    }, 250);
  }

  function clearSessionTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
    state.timerFadeStarted = false;
    if (state.timerMinutes <= 0) {
      $('#timerCountdown').textContent = 'Livre';
    } else {
      $('#timerCountdown').textContent = `${String(state.timerMinutes).padStart(2, '0')}:00`;
    }
  }

  function updateSynthUI() {
    const isBinaural = state.synthMode === 'binaural';
    $('#controlsBinaural').classList.toggle('hidden', !isBinaural);
    $('#controlsPure').classList.toggle('hidden', isBinaural);
    $$('[data-synth-mode]').forEach((b) => b.classList.toggle('active', b.dataset.synthMode === state.synthMode));

    if (isBinaural) {
      const right = state.carrierHz + state.beatHz;
      const presetInfo = BINAURAL_PRESETS[state.binauralPreset];
      $('#synthModeLabel').textContent = 'Binaural Estéreo • Use fones de ouvido';
      $('#synthReadoutMain').innerHTML = `${state.carrierHz.toFixed(1)} Hz <span class="synth-sep">|</span> Δ ${state.beatHz.toFixed(1)} Hz`;
      $('#synthReadoutSub').textContent = `Esq: ${state.carrierHz.toFixed(1)} Hz • Dir: ${right.toFixed(1)} Hz • ${presetInfo ? `${presetInfo.name} (${presetInfo.desc})` : 'Personalizado'}`;
      $('#binauralCarrierVal').textContent = `${state.carrierHz} Hz`;
      $('#binauralBeatVal').textContent = `${state.beatHz.toFixed(1)} Hz`;
    } else {
      const waveLabel = state.waveform === 'sine' ? 'Senoidal' : 'Triangular';
      const noteInfo = freqToNoteInfo(state.pureHz, state.analyzerRefHz);
      const spec = detectSpecialFrequency(state.pureHz);
      $('#synthModeLabel').textContent = `Tom Puro • Onda ${waveLabel}`;
      $('#synthReadoutMain').textContent = `${state.pureHz.toFixed(1)} Hz`;
      $('#synthReadoutSub').textContent = `Nota próxima: ${noteInfo.note} (${noteInfo.cents >= 0 ? '+' : ''}${Math.round(noteInfo.cents)}¢)${spec ? ` • ${spec}` : ''}`;
    }

    const playBtn = $('#btnSynthPlay');
    playBtn.classList.toggle('playing', state.synthPlaying);
    $('#synthPlayIcon').textContent = state.synthPlaying ? '⏹' : '▶';
    $('#synthPlayText').textContent = state.synthPlaying ? 'Parar Som' : 'Iniciar Som';
  }

  function renderPurePresetChips() {
    const chips = [
      { hz: 432, label: '432 Hz' },
      { hz: 440, label: '440 Hz' },
      ...SOLFEGGIO_LIST.map((s) => ({ hz: s.hz, label: `${s.hz} Hz` }))
    ];
    $('#purePresetChips').innerHTML = chips.map((c) => `
      <button type="button" class="freq-chip ${Math.abs(state.pureHz - c.hz) < 0.1 ? 'active' : ''}" data-pure-preset="${c.hz}">${c.label}</button>
    `).join('');

    $$('[data-pure-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.pureHz = Number(btn.dataset.purePreset);
        $('#pureFreqSlider').value = String(state.pureHz);
        $('#pureFreqInput').value = String(state.pureHz);
        $$('[data-pure-preset]').forEach((b) => b.classList.toggle('active', b === btn));
        updateSynthUI();
        SynthEngine.updateParamsLive();
      });
    });
  }

  // ─── UI: Aba 3 Afinador Pro ────────────────────────────────────────────────
  function renderTunerFamilyPills() {
    $$('[data-tuner-family]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tunerFamily === state.tunerFamily);
    });

    const container = $('#tunerModePills');
    if (!container) return;

    if (state.tunerFamily === 'chromatic') {
      container.classList.add('hidden');
      container.innerHTML = '';
      return;
    }

    const entries = Object.entries(TUNER_MODES).filter(([, m]) => m.family === state.tunerFamily);
    container.classList.remove('hidden');
    container.innerHTML = entries.map(([key, m]) => `
      <button type="button" class="mode-pill ${state.tunerMode === key ? 'active' : ''}" data-tuner-mode="${key}">
        ${escapeHtml(m.label)} <span class="pro-lock-dot" data-pro-lock>🔒</span>
      </button>
    `).join('');

    $$('[data-tuner-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.tunerMode;
        if (nextMode !== 'chromatic' && !requirePro('Os modos de instrumentos com notas/cordas de referência são exclusivos do plano PRO.')) {
          return;
        }
        state.tunerMode = nextMode;
        $$('[data-tuner-mode]').forEach((b) => b.classList.toggle('active', b === btn));
        renderTunerStrings();
      });
    });
  }

  function renderTunerStrings() {
    const mode = TUNER_MODES[state.tunerMode];
    const section = $('#stringsSection');
    if (!mode || mode.strings.length === 0) {
      section.classList.add('hidden');
      return;
    }
    section.classList.remove('hidden');
    $('#stringsRefLabel').textContent = `A4 = ${state.tunerRefHz} Hz`;

    $('#stringsGrid').innerHTML = mode.strings.map((s) => {
      const f = midiToFreq(s.midi, state.tunerRefHz);
      const subHtml = s.sub ? `<span class="string-sub">${escapeHtml(s.sub)}</span>` : '';
      return `<button type="button" class="string-btn" data-string-midi="${s.midi}" data-string-freq="${f.toFixed(2)}">
        <strong>${escapeHtml(s.label)}</strong>
        <span>${f.toFixed(1)} Hz</span>
        ${subHtml}
      </button>`;
    }).join('');

    $$('[data-string-midi]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const freq = Number(btn.dataset.stringFreq);
        SynthEngine.playReferenceString(freq);
        showToast(`Tocando referência: ${btn.querySelector('strong').textContent} (${freq.toFixed(1)} Hz)`);
      });
    });
  }

  function updateTunerUI(result, noteInfo) {
    if (!result.freq || !noteInfo) {
      $('#tunerHint').textContent = 'Toque uma corda ou sustente uma nota...';
      return;
    }

    const mode = TUNER_MODES[state.tunerMode];
    let displayNote = noteInfo.note;
    let displayCents = noteInfo.cents;
    let targetMidi = noteInfo.midi;

    // Se modo instrumento estiver ativo, compara contra a corda mais próxima
    if (mode && mode.strings.length > 0) {
      let nearest = mode.strings[0];
      let minDiff = Infinity;
      for (const s of mode.strings) {
        const sf = midiToFreq(s.midi, state.tunerRefHz);
        const centsDiff = Math.abs(1200 * Math.log2(result.freq / sf));
        if (centsDiff < minDiff) {
          minDiff = centsDiff;
          nearest = s;
        }
      }
      const targetFreq = midiToFreq(nearest.midi, state.tunerRefHz);
      displayNote = nearest.note;
      displayCents = 1200 * Math.log2(result.freq / targetFreq);
      targetMidi = nearest.midi;
    }

    const clamped = Math.max(-50, Math.min(50, displayCents));
    const angle = (clamped / 50) * 78; // -78° a +78°
    $('#tunerNeedle').setAttribute('transform', `rotate(${angle.toFixed(1)} 180 185)`);

    const noteEl = $('#tunerNote');
    noteEl.textContent = displayNote;
    $('#tunerHz').textContent = `${result.freq.toFixed(1)} Hz`;
    const cRound = Math.round(displayCents);
    $('#tunerCents').textContent = `${cRound >= 0 ? '+' : ''}${cRound}¢`;

    const absC = Math.abs(displayCents);
    let hintText = 'Afinado! ✓';
    let stateClass = 'in-tune';
    if (absC <= 3) {
      hintText = '✓ Afinado perfeitamente (±3¢)';
      stateClass = 'in-tune';
    } else if (absC <= 15) {
      hintText = displayCents < 0 ? '▲ Um pouco baixa — suba levemente' : '▼ Um pouco alta — desça levemente';
      stateClass = 'close-tune';
    } else {
      hintText = displayCents < 0 ? '▲ Muito baixa — tensione/suba' : '▼ Muito alta — afrouxe/desça';
      stateClass = 'off-tune';
    }
    noteEl.className = `tuner-note ${stateClass}`;
    $('#tunerHint').textContent = hintText;

    // Destaca a corda alvo
    $$('[data-string-midi]').forEach((btn) => {
      const m = Number(btn.dataset.stringMidi);
      btn.classList.toggle('target', m === targetMidi);
      btn.classList.toggle('in-tune', m === targetMidi && absC <= 3);
    });
  }

  // ─── UI: Aba 4 Aprender ────────────────────────────────────────────────────
  function stopLearnPreview(updateUi = true) {
    if (state.previewId) {
      state.previewId = null;
      SynthEngine.stopAllNodes();
      if (updateUi) renderLearnCards();
    }
  }

  function playLearnItem(item) {
    if (state.previewId === item.id) {
      stopLearnPreview(true);
      return;
    }
    if (state.synthPlaying) {
      SynthEngine.stopSynth(false);
    }

    const ctx = SynthEngine.ensureContext();
    SynthEngine.stopAllNodes();
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.connect(ctx.destination);
    SynthEngine.masterGain = gain;

    if (item.type === 'binaural') {
      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      oscL.frequency.setValueAtTime(item.carrier, now);
      oscR.frequency.setValueAtTime(item.carrier + item.beat, now);
      if (typeof ctx.createStereoPanner === 'function') {
        const pL = ctx.createStereoPanner();
        const pR = ctx.createStereoPanner();
        pL.pan.value = -1;
        pR.pan.value = 1;
        oscL.connect(pL).connect(gain);
        oscR.connect(pR).connect(gain);
      } else {
        const m = ctx.createChannelMerger(2);
        oscL.connect(m, 0, 0);
        oscR.connect(m, 0, 1);
        m.connect(gain);
      }
      oscL.start(now);
      oscR.start(now);
      SynthEngine.oscL = oscL;
      SynthEngine.oscR = oscR;
    } else {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(item.freq, now);
      osc.connect(gain);
      osc.start(now);
      SynthEngine.oscPure = osc;
    }

    gain.gain.setTargetAtTime(0.16, now, 0.12);
    state.previewId = item.id;
    renderLearnCards();
  }

  function renderLearnCards() {
    const items = state.learnFilter === 'all'
      ? LEARN_LIBRARY
      : LEARN_LIBRARY.filter((it) => it.category === state.learnFilter);

    $('#learnGrid').innerHTML = items.map((item) => {
      const isPlaying = state.previewId === item.id;
      return `<article class="learn-card">
        <div>
          <div class="learn-top">
            <span class="learn-cat cat-${escapeHtml(item.category)}">${escapeHtml(item.catLabel)}</span>
            <span class="learn-hz tabular-nums">${escapeHtml(item.badge)}</span>
          </div>
          <h3 class="learn-title" style="margin-top:8px">${escapeHtml(item.title)}</h3>
          <p class="learn-body" style="margin-top:6px">${escapeHtml(item.body)}</p>
          <p class="learn-note" style="margin-top:6px">${escapeHtml(item.note)}</p>
        </div>
        <div class="learn-actions">
          <button type="button" class="btn-small btn-listen ${isPlaying ? 'playing' : ''}" data-learn-play="${item.id}">
            ${isPlaying ? '⏹ Parar' : '🔊 Ouvir'}
          </button>
          <button type="button" class="btn-small btn-ghost" data-learn-send="${item.id}" title="Abrir no gerador">
            🎚️ Usar
          </button>
        </div>
      </article>`;
    }).join('');

    $$('[data-learn-play]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const it = LEARN_LIBRARY.find((x) => x.id === btn.dataset.learnPlay);
        if (it) playLearnItem(it);
      });
    });

    $$('[data-learn-send]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const it = LEARN_LIBRARY.find((x) => x.id === btn.dataset.learnSend);
        if (!it) return;
        if (it.type === 'binaural' && !requirePro('O gerador de Batidas Binaurais Estéreo é exclusivo do plano PRO.')) {
          return;
        }
        stopLearnPreview(true);
        if (it.type === 'binaural') {
          state.synthMode = 'binaural';
          state.carrierHz = it.carrier;
          state.beatHz = it.beat;
          $('#binauralCarrier').value = String(it.carrier);
          $('#binauralBeat').value = String(it.beat);
        } else {
          state.synthMode = 'pure';
          state.pureHz = it.freq;
          $('#pureFreqSlider').value = String(it.freq);
          $('#pureFreqInput').value = String(it.freq);
          renderPurePresetChips();
        }
        updateSynthUI();
        switchTab('binaural');
        showToast(`${it.title} carregado em Binaural & Tons!`);
      });
    });
  }

  // ─── UI: Aba 5 Tutor IA (/api/tutor) ───────────────────────────────────────
  function updateTutorContextBanner() {
    const el = $('#tutorContextText');
    if (!state.lastMeasurement) {
      el.innerHTML = 'Nenhuma medição recente do Analisador ainda. Você pode fazer perguntas ou medir um som na aba <strong>Analisador</strong>.';
      return;
    }
    const m = state.lastMeasurement;
    const cText = `${m.cents >= 0 ? '+' : ''}${Math.round(m.cents)}¢`;
    const tag = m.detectedTag ? ` • ${m.detectedTag}` : '';
    el.innerHTML = `Contexto automático ativo: <strong>${m.frequency.toFixed(1)} Hz (${escapeHtml(m.note)})</strong>, ${cText}, estab. ${Math.round(m.stability)}%${escapeHtml(tag)}`;
  }

  function formatBotMarkdownSafe(raw) {
    const safe = escapeHtml(raw);
    const lines = safe.split(/\r?\n/);
    let html = '';
    let inList = false;

    for (const line of lines) {
      const trimmed = line.trim();
      const bulletMatch = trimmed.match(/^[-•*]\s+(.*)$/);
      if (bulletMatch) {
        if (!inList) {
          html += '<ul>';
          inList = true;
        }
        html += `<li>${inlineFormat(bulletMatch[1])}</li>`;
      } else {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        if (trimmed) {
          html += `<p>${inlineFormat(trimmed)}</p>`;
        }
      }
    }
    if (inList) html += '</ul>';
    return html || `<p>${inlineFormat(safe)}</p>`;
  }

  function inlineFormat(txt) {
    return txt
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  function appendChatMessage(role, text, metaLabel = '') {
    const box = $('#chatMessages');
    const div = document.createElement('div');
    div.className = `chat-msg ${role === 'user' ? 'msg-user' : 'msg-bot'}`;
    const avatar = role === 'user' ? '🧑' : '✨';
    const content = role === 'user' ? `<p>${escapeHtml(text)}</p>` : formatBotMarkdownSafe(text);
    const meta = metaLabel ? `<span class="msg-meta">${escapeHtml(metaLabel)}</span>` : '';
    div.innerHTML = `<div class="msg-avatar" aria-hidden="true">${avatar}</div><div class="msg-bubble">${content}${meta}</div>`;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    return div;
  }

  async function sendTutorMessage(question) {
    const msg = String(question || '').trim();
    if (!msg || state.chatBusy) return;

    // Exige login gratuito para usar o Tutor IA (protegido no servidor)
    if (!state.session || !state.session.access_token) {
      openAuthModal('login', 'Faça login gratuito (ou crie sua conta) para usar o Tutor IA — 3 perguntas grátis por dia!');
      return;
    }

    state.chatBusy = true;
    $('#btnTutorSend').disabled = true;
    $('#tutorInput').value = '';

    appendChatMessage('user', msg);
    const loadingEl = appendChatMessage('model', 'Analisando sua pergunta...');

    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.session.access_token}`
        },
        body: JSON.stringify({
          message: msg,
          measurement: state.lastMeasurement,
          history: state.chatHistory.slice(-8)
        })
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        loadingEl.querySelector('.msg-bubble').innerHTML = `<p>${escapeHtml(data.message || 'Faça login gratuito para usar o Tutor IA.')}</p>`;
        openAuthModal('login', data.message || 'Sua sessão expirou. Faça login novamente.');
        return;
      }

      if (res.status === 403 && data.error === 'LIMIT_REACHED') {
        if (state.profile) {
          state.profile.ai_daily_count = FREE_AI_DAILY_LIMIT;
          state.profile.ai_last_used_date = getBrazilTodayStr();
        }
        updateTutorQuotaUI();
        loadingEl.querySelector('.msg-bubble').innerHTML = `<p>${escapeHtml(data.message || 'Você atingiu o limite diário gratuito.')}</p>`;
        openProModal('Você atingiu as 3 perguntas gratuitas de hoje no Tutor IA. Assine o PRO para uso ilimitado!');
        return;
      }

      if (!res.ok) {
        throw new Error(data.message || `HTTP ${res.status}`);
      }

      if (data.usage && !data.usage.unlimited && state.profile) {
        state.profile.ai_daily_count = Number(data.usage.used || 0);
        state.profile.ai_last_used_date = getBrazilTodayStr();
        updateTutorQuotaUI();
        updateAccountModalUI();
      }

      const reply = data.reply || 'Não recebi uma resposta válida agora. Tente novamente.';
      const modeTag = data.mode === 'gemini' ? (data.model ? `Gemini (${data.model})` : 'Gemini') : 'Assistente local';

      loadingEl.querySelector('.msg-bubble').innerHTML = `${formatBotMarkdownSafe(reply)}<span class="msg-meta">${escapeHtml(modeTag)}</span>`;

      state.chatHistory.push({ role: 'user', text: msg });
      state.chatHistory.push({ role: 'model', text: reply });
      if (state.chatHistory.length > 16) state.chatHistory.splice(0, 2);
    } catch (err) {
      loadingEl.querySelector('.msg-bubble').innerHTML = `<p>${escapeHtml(err.message || 'Não foi possível conectar ao Tutor IA agora.')}</p>`;
    } finally {
      state.chatBusy = false;
      $('#btnTutorSend').disabled = false;
      $('#chatMessages').scrollTop = $('#chatMessages').scrollHeight;
    }
  }

  // ─── Navegação entre Abas & Modais ─────────────────────────────────────────
  function switchTab(tabId) {
    state.activeTab = tabId;
    $$('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabId}`));
    $$('.nav-btn, .mob-nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));

    if (tabId === 'analyzer' && !MicManager.active) {
      drawIdleVisualizer();
    }
    if (tabId === 'tutor') {
      updateTutorContextBanner();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function openModal(id) {
    $(`#${id}`).classList.remove('hidden');
  }

  function closeModal(id) {
    $(`#${id}`).classList.add('hidden');
  }

  // ─── PWA: Instalação Android / iOS ─────────────────────────────────────────
  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  }

  function openInstallModal() {
    const content = $('#modalInstallContent');
    const nativeBtn = $('#btnTriggerNativeInstall');
    nativeBtn.classList.add('hidden');

    if (isStandalone()) {
      content.innerHTML = '<p>✅ O <strong>VibraSom PRO</strong> já está instalado neste dispositivo como aplicativo!</p>';
    } else if (state.deferredInstallPrompt) {
      content.innerHTML = '<p>Instale o <strong>VibraSom PRO</strong> na tela inicial para abrir em tela cheia e ter acesso rápido aos seus instrumentos sonoros.</p>';
      nativeBtn.classList.remove('hidden');
    } else if (isIOS()) {
      content.innerHTML = `
        <p>No <strong>iPhone / iPad (Safari)</strong>, siga estes 3 passos simples:</p>
        <ol>
          <li>Toque no ícone de <strong>Compartilhar</strong> (quadrado com seta para cima) na barra do Safari.</li>
          <li>Role para baixo e toque em <strong>Adicionar à Tela de Início</strong>.</li>
          <li>Confirme tocando em <strong>Adicionar</strong> no canto superior direito.</li>
        </ol>
        <p>Pronto! O app aparecerá com o ícone neon do VibraSom PRO na sua tela.</p>
      `;
    } else {
      content.innerHTML = `
        <p>Para instalar no <strong>Android (Chrome/Edge)</strong> ou computador:</p>
        <ol>
          <li>Abra o menu do navegador (<strong>⋮</strong>).</li>
          <li>Toque em <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</li>
          <li>Confirme a instalação.</li>
        </ol>
      `;
    }
    openModal('modalInstall');
  }

  // ─── Inicialização de Eventos ──────────────────────────────────────────────
  function initCommercialLinks() {
    $$('[data-checkout-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        startMercadoPagoCheckout(btn.dataset.checkoutPlan);
      });
    });
    const closeBannerBtn = $('#btnClosePaymentBanner');
    if (closeBannerBtn) {
      closeBannerBtn.addEventListener('click', () => {
        $('#paymentReturnBanner').classList.add('hidden');
      });
    }
  }

  function bindAuthEvents() {
    // Botão Entrar / Minha Conta no cabeçalho
    $('#btnAccount').addEventListener('click', () => {
      if (state.session && state.session.user) {
        updateAccountModalUI();
        openModal('modalAccount');
      } else {
        openAuthModal('login');
      }
    });

    // Botão de ação na barra de cota do Tutor IA
    $('#btnTutorQuotaAction').addEventListener('click', () => {
      if ($('#btnTutorQuotaAction').dataset.action === 'upgrade') {
        openProModal('Assine o VibraSom PRO para perguntas ilimitadas no Tutor IA.');
      } else {
        openAuthModal('login');
      }
    });

    // Tabs do modal de autenticação
    $$('[data-auth-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchAuthTab(btn.dataset.authTab));
    });

    // Login
    $('#formLogin').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.supabaseClient) {
        setAuthFeedback('Supabase ainda não configurado na Vercel (SUPABASE_URL e SUPABASE_ANON_KEY).', 'error');
        return;
      }
      const btn = $('#btnLoginSubmit');
      btn.disabled = true;
      setAuthFeedback('Entrando...', 'info');
      try {
        const { data: loginData, error } = await state.supabaseClient.auth.signInWithPassword({
          email: $('#loginEmail').value.trim(),
          password: $('#loginPassword').value
        });
        if (error) throw error;
        state.session = (loginData && loginData.session) || state.session;
        closeModal('modalAuth');
        if (state.pendingCheckoutPlan) {
          const plan = state.pendingCheckoutPlan;
          state.pendingCheckoutPlan = null;
          openProModal('');
          await startMercadoPagoCheckout(plan);
        } else {
          showToast('Bem-vindo ao VibraSom PRO! 👋');
        }
      } catch (err) {
        setAuthFeedback(err.message || 'E-mail ou senha inválidos.', 'error');
      } finally {
        btn.disabled = false;
      }
    });

    // Cadastro gratuito
    $('#formSignup').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.supabaseClient) {
        setAuthFeedback('Supabase ainda não configurado na Vercel (SUPABASE_URL e SUPABASE_ANON_KEY).', 'error');
        return;
      }
      const btn = $('#btnSignupSubmit');
      btn.disabled = true;
      setAuthFeedback('Criando sua conta...', 'info');
      try {
        const email = $('#signupEmail').value.trim();
        const password = $('#signupPassword').value;
        const fullName = $('#signupName').value.trim();
        const { data, error } = await state.supabaseClient.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName }
          }
        });
        if (error) throw error;
        if (data && data.session) {
          state.session = data.session;
          closeModal('modalAuth');
          if (state.pendingCheckoutPlan) {
            const plan = state.pendingCheckoutPlan;
            state.pendingCheckoutPlan = null;
            openProModal('');
            await startMercadoPagoCheckout(plan);
          } else {
            showToast('Conta criada com sucesso! 🎉');
          }
        } else {
          setAuthFeedback('Conta criada! Verifique seu e-mail para confirmar o cadastro e depois faça login.', 'success');
        }
      } catch (err) {
        setAuthFeedback(err.message || 'Não foi possível criar sua conta.', 'error');
      } finally {
        btn.disabled = false;
      }
    });

    // Esqueci minha senha
    $('#formForgot').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.supabaseClient) {
        setAuthFeedback('Supabase ainda não configurado na Vercel.', 'error');
        return;
      }
      const btn = $('#btnForgotSubmit');
      btn.disabled = true;
      setAuthFeedback('Enviando link de recuperação...', 'info');
      try {
        const { error } = await state.supabaseClient.auth.resetPasswordForEmail(
          $('#forgotEmail').value.trim(),
          { redirectTo: window.location.origin }
        );
        if (error) throw error;
        setAuthFeedback('Se este e-mail estiver cadastrado, enviamos um link para redefinir sua senha!', 'success');
      } catch (err) {
        setAuthFeedback(err.message || 'Não foi possível enviar o e-mail de recuperação.', 'error');
      } finally {
        btn.disabled = false;
      }
    });

    // Definir nova senha após link de recuperação
    $('#formRecovery').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.supabaseClient) return;
      const btn = $('#btnRecoverySubmit');
      btn.disabled = true;
      try {
        const { error } = await state.supabaseClient.auth.updateUser({
          password: $('#recoveryPassword').value
        });
        if (error) throw error;
        closeModal('modalAuth');
        showToast('Senha atualizada com sucesso!');
      } catch (err) {
        setAuthFeedback(err.message || 'Erro ao atualizar a senha.', 'error');
      } finally {
        btn.disabled = false;
      }
    });

    // Ações do modal Minha Conta
    $('#btnRefreshProfile').addEventListener('click', () => refreshProfile(true));
    $('#btnAccountUpgrade').addEventListener('click', () => {
      closeModal('modalAccount');
      openProModal('Assine o VibraSom PRO para desbloquear todos os recursos!');
    });
    $('#btnLogout').addEventListener('click', async () => {
      if (state.supabaseClient) {
        await state.supabaseClient.auth.signOut().catch(() => {});
      }
      state.session = null;
      state.profile = null;
      updatePlanUI();
      closeModal('modalAccount');
      showToast('Você saiu da sua conta.');
    });
  }

  function bindEvents() {
    bindAuthEvents();

    // Navegação (desktop + mobile + brand)
    $$('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    $$('[data-tab-link]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        switchTab(a.dataset.tabLink);
      });
    });

    // Referência do Analisador (440 / 432 Hz — gratuita)
    $$('[data-analyzer-ref]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.analyzerRefHz = Number(btn.dataset.analyzerRef);
        $$('[data-analyzer-ref]').forEach((b) => b.classList.toggle('active', Number(b.dataset.analyzerRef) === state.analyzerRefHz));
        updateSynthUI();
        showToast(`Analisador: referência A4 = ${state.analyzerRefHz} Hz`);
      });
    });

    // Referência do Afinador Pro (440 Hz grátis; 432 Hz exclusivo PRO)
    $$('[data-tuner-ref]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ref = Number(btn.dataset.tunerRef);
        if (ref === 432 && !requirePro('A afinação em 432 Hz no Afinador Pro é exclusiva do plano PRO.')) {
          return;
        }
        state.tunerRefHz = ref;
        $$('[data-tuner-ref]').forEach((b) => b.classList.toggle('active', Number(b.dataset.tunerRef) === ref));
        renderTunerStrings();
        showToast(`Afinador Pro: referência A4 = ${state.tunerRefHz} Hz`);
      });
    });

    // Botões de Microfone
    $('#btnAnalyzerMic').addEventListener('click', () => MicManager.start('analyzer'));
    $('#btnTunerMic').addEventListener('click', () => MicManager.start('tuner'));

    // Diagnóstico Técnico
    $('#btnCloseDiagnostic').addEventListener('click', hideDiagnostic);
    $('#btnCopyDiagnostic').addEventListener('click', async () => {
      if (!state.lastDiagnosticText) return;
      try {
        await navigator.clipboard.writeText(state.lastDiagnosticText);
        showToast('Diagnóstico copiado!');
      } catch {
        // Fallback simples
        const ta = document.createElement('textarea');
        ta.value = state.lastDiagnosticText;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        showToast('Diagnóstico copiado!');
      }
    });

    // Modo Visualizador
    $$('[data-viz-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.vizMode = btn.dataset.vizMode;
        $$('[data-viz-mode]').forEach((b) => b.classList.toggle('active', b === btn));
        if (!MicManager.active) drawIdleVisualizer();
      });
    });

    // Histórico & Exportações
    $('#btnLogManual').addEventListener('click', () => logMeasurement(state.lastMeasurement, false));
    $('#btnClearHistory').addEventListener('click', () => {
      state.history = [];
      renderHistory();
      showToast('Histórico limpo.');
    });
    $('#btnExportTxt').addEventListener('click', exportTXT);
    $('#btnExportCsv').addEventListener('click', exportCSV);
    $('#btnExportPdf').addEventListener('click', exportPDF);

    // Síntese (Aba 2 — Binaural Estéreo exclusivo PRO; Tom Puro sem timer gratuito)
    $$('[data-synth-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.synthMode;
        if (nextMode === 'binaural' && !requirePro('O gerador de Batidas Binaurais Estéreo é exclusivo do plano PRO.')) {
          return;
        }
        state.synthMode = nextMode;
        updateSynthUI();
        if (state.synthPlaying) SynthEngine.startSynth();
      });
    });

    $$('[data-binaural-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.binauralPreset;
        const p = BINAURAL_PRESETS[key];
        if (!p) return;
        state.binauralPreset = key;
        state.carrierHz = p.carrier;
        state.beatHz = p.beat;
        $('#binauralCarrier').value = String(p.carrier);
        $('#binauralBeat').value = String(p.beat);
        $$('[data-binaural-preset]').forEach((b) => b.classList.toggle('active', b === btn));
        updateSynthUI();
        SynthEngine.updateParamsLive();
      });
    });

    $('#binauralCarrier').addEventListener('input', (e) => {
      state.carrierHz = Number(e.target.value);
      updateSynthUI();
      SynthEngine.updateParamsLive();
    });

    $('#binauralBeat').addEventListener('input', (e) => {
      state.beatHz = Number(e.target.value);
      state.binauralPreset = null;
      $$('[data-binaural-preset]').forEach((b) => b.classList.remove('active'));
      updateSynthUI();
      SynthEngine.updateParamsLive();
    });

    $('#pureFreqSlider').addEventListener('input', (e) => {
      state.pureHz = Number(e.target.value);
      $('#pureFreqInput').value = String(state.pureHz);
      $$('[data-pure-preset]').forEach((b) => b.classList.toggle('active', Math.abs(Number(b.dataset.purePreset) - state.pureHz) < 0.1));
      updateSynthUI();
      SynthEngine.updateParamsLive();
    });

    $('#pureFreqInput').addEventListener('change', (e) => {
      const val = Math.max(50, Math.min(1200, Number(e.target.value) || 432));
      state.pureHz = val;
      $('#pureFreqInput').value = String(val);
      $('#pureFreqSlider').value = String(val);
      $$('[data-pure-preset]').forEach((b) => b.classList.toggle('active', Math.abs(Number(b.dataset.purePreset) - val) < 0.1));
      updateSynthUI();
      SynthEngine.updateParamsLive();
    });

    $$('[data-waveform]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.waveform = btn.dataset.waveform;
        $$('[data-waveform]').forEach((b) => b.classList.toggle('active', b === btn));
        updateSynthUI();
        SynthEngine.updateParamsLive();
      });
    });

    $('#synthVolume').addEventListener('input', (e) => {
      state.volume = Number(e.target.value) / 100;
      $('#synthVolumeVal').textContent = `${e.target.value}%`;
      SynthEngine.updateParamsLive();
    });

    $$('[data-timer-min]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mins = Number(btn.dataset.timerMin);
        if (mins > 0 && !requirePro('O Timer de sessão com fade-out automático é exclusivo do plano PRO.')) {
          return;
        }
        state.timerMinutes = mins;
        $$('[data-timer-min]').forEach((b) => b.classList.toggle('active', b === btn));
        if (state.synthPlaying) startSessionTimer();
        else clearSessionTimer();
      });
    });

    $('#btnSynthPlay').addEventListener('click', () => {
      if (state.synthPlaying) SynthEngine.stopSynth(true);
      else SynthEngine.startSynth();
    });

    // Afinador Pro (Aba 3 — famílias organizadas; Cromático 440 Hz grátis)
    $$('[data-tuner-family]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fam = btn.dataset.tunerFamily;
        state.tunerFamily = fam;
        if (fam === 'chromatic') {
          state.tunerMode = 'chromatic';
          renderTunerStrings();
        }
        renderTunerFamilyPills();
      });
    });

    // Biblioteca Aprender (Aba 4)
    $$('[data-learn-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.learnFilter = btn.dataset.learnFilter;
        $$('[data-learn-filter]').forEach((b) => b.classList.toggle('active', b === btn));
        renderLearnCards();
      });
    });

    // Tutor IA (Aba 5)
    $('#tutorForm').addEventListener('submit', (e) => {
      e.preventDefault();
      sendTutorMessage($('#tutorInput').value);
    });
    $$('[data-prompt]').forEach((chip) => {
      chip.addEventListener('click', () => sendTutorMessage(chip.dataset.prompt));
    });

    // Modais Comerciais & PWA
    $('#btnInstallApp').addEventListener('click', openInstallModal);
    $('#btnOpenPro').addEventListener('click', () => openProModal(''));

    $('#btnTriggerNativeInstall').addEventListener('click', async () => {
      if (!state.deferredInstallPrompt) return;
      state.deferredInstallPrompt.prompt();
      const choice = await state.deferredInstallPrompt.userChoice.catch(() => ({ outcome: 'dismissed' }));
      state.deferredInstallPrompt = null;
      closeModal('modalInstall');
      if (choice.outcome === 'accepted') showToast('VibraSom PRO instalado com sucesso!');
    });

    $$('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    $$('.modal-backdrop').forEach((bd) => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) bd.classList.add('hidden');
      });
    });

    // Eventos PWA
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
    });
    window.addEventListener('appinstalled', () => {
      state.deferredInstallPrompt = null;
      showToast('App instalado! 🎉');
    });

    // Redesenho responsivo do Canvas em idle
    window.addEventListener('resize', () => {
      if (!MicManager.active && state.activeTab === 'analyzer') {
        drawIdleVisualizer();
      }
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
      });
    }
  }

  // Bootstrap
  function init() {
    initCommercialLinks();
    renderPurePresetChips();
    renderTunerFamilyPills();
    renderTunerStrings();
    renderLearnCards();
    updateSynthUI();
    renderHistory();
    drawIdleVisualizer();
    bindEvents();
    updatePlanUI();
    initSupabaseAndConfig().then(() => {
      handlePaymentReturnParams();
    });
    registerServiceWorker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
