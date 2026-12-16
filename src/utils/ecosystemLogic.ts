export type EcosystemTopic =
  | 'telegram'
  | 'libreria-digital'
  | 'superagente'
  | 'sistemobile'
  | 'msndigital'
  | 'sxcaner';

export interface MsnAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  phoneVerified: boolean;
  createdAtIso: string;
}

export interface TwoFactorAiChallenge {
  challengeId: string;
  email: string;
  code: string;
  deliveredBy: string;
  createdAtIso: string;
  verified: boolean;
}

export interface MsnMailMessage {
  id: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  category: 'bienvenida' | '2f-ai' | 'sxcore' | 'general';
  read: boolean;
  createdAtIso: string;
}

export interface WwsmobileMessage {
  id: string;
  sender: 'me' | 'contact';
  senderName: string;
  text: string;
  timestampIso: string;
  readStatus: 'sent' | 'read';
}

export interface WwsmobileThread {
  id: string;
  contactName: string;
  handle: string;
  phone: string;
  status: 'En línea' | 'IA activa' | 'Conectado';
  topic: EcosystemTopic;
  messages: WwsmobileMessage[];
}

export interface DigitalLibraryBook {
  id: string;
  title: string;
  author: string;
  topic: EcosystemTopic;
  summary: string;
  content: string;
  pages: number;
  scriptCommand?: string;
}

export interface SistemobileSearchItem {
  id: string;
  source: 'wwsmobile' | 'msndigital' | 'libreria' | 'chatld' | 'nodos' | 'sxcore';
  title: string;
  subtitle: string;
  snippet: string;
  topic?: EcosystemTopic;
  targetTab: 'social' | 'wwsmobile' | 'sistemobile' | 'nodes' | 'builder';
  targetSubTab?: 'search' | 'msn' | 'library' | 'sxcaner';
  targetId?: string;
  score: number;
}

export interface TimeGreetingInfo {
  period: 'morning' | 'afternoon' | 'night';
  salutation: string;
  headline: string;
  companionNote: string;
}

export function getTimeBasedAiGreeting(
  hour: number = new Date().getHours(),
  userName?: string
): TimeGreetingInfo {
  const normalizedHour = ((Math.floor(hour) % 24) + 24) % 24;
  let period: TimeGreetingInfo['period'] = 'night';
  let salutation = 'Buenas noches';

  if (normalizedHour >= 5 && normalizedHour < 12) {
    period = 'morning';
    salutation = 'Buenos días';
  } else if (normalizedHour >= 12 && normalizedHour < 19) {
    period = 'afternoon';
    salutation = 'Buenas tardes';
  }

  const targetName = userName?.trim() ? `, ${userName.trim()}` : '';
  return {
    period,
    salutation,
    headline: `${salutation}${targetName} — SXcaner AI conectado`,
    companionNote:
      'Soy tu IA compañera de ChaTLD SAI y SXcore LaB. Recibo tus códigos 2F/AI de 6 dígitos en MSNdigital y coordino Sistemobile y wwsmobile.',
  };
}

export function normalizeMsnEmail(input: string): string {
  const cleaned = input.trim().toLowerCase().replace(/\s+/g, '');
  if (!cleaned) return '';
  if (cleaned.includes('@')) {
    const localPart = cleaned.split('@')[0]?.replace(/[^a-z0-9._-]/g, '') ?? '';
    return localPart ? `${localPart}@msndigital.com` : '';
  }
  const localPart = cleaned.replace(/[^a-z0-9._-]/g, '');
  return localPart ? `${localPart}@msndigital.com` : '';
}

export function isValidMsnEmail(email: string): boolean {
  return /^[a-z0-9][a-z0-9._-]{2,31}@msndigital\.com$/.test(email.trim().toLowerCase());
}

export function normalizePhoneNumber(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  return trimmed.startsWith('+') ? `+${digits}` : `+${digits}`;
}

export function isValidPhoneNumber(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

export function validateMsnRegistration(input: {
  fullName: string;
  emailInput: string;
  phone: string;
  password: string;
}):
  | {ok: true; fullName: string; email: string; phone: string; password: string}
  | {ok: false; error: string} {
  const fullName = input.fullName.trim();
  if (fullName.length < 2) {
    return {ok: false, error: 'Escribe tu nombre completo (mínimo 2 caracteres).'};
  }

  const rawTrimmed = input.emailInput.trim().toLowerCase();
  if (rawTrimmed.includes('@') && !rawTrimmed.endsWith('@msndigital.com')) {
    return {
      ok: false,
      error: 'El correo debe pertenecer al dominio @msndigital.com.',
    };
  }

  const email = normalizeMsnEmail(rawTrimmed);
  if (!isValidMsnEmail(email)) {
    return {
      ok: false,
      error: 'Ingresa un usuario válido (mín. 3 caracteres) para crear tu cuenta @msndigital.com.',
    };
  }

  if (!isValidPhoneNumber(input.phone)) {
    return {
      ok: false,
      error: 'Ingresa un número de teléfono válido (8 a 15 dígitos) para confirmar tu registro.',
    };
  }

  if (input.password.length < 6) {
    return {
      ok: false,
      error: 'La contraseña debe tener al menos 6 caracteres.',
    };
  }

  return {
    ok: true,
    fullName,
    email,
    phone: normalizePhoneNumber(input.phone),
    password: input.password,
  };
}

export function generateSixDigitCode(randomFn: () => number = Math.random): string {
  const num = Math.floor(100000 + randomFn() * 900000);
  return String(Math.min(999999, Math.max(100000, num)));
}

export function isValidSixDigitCode(code: string): boolean {
  return /^\d{6}$/.test(code.trim());
}

export function filterLibraryBooks(
  books: DigitalLibraryBook[],
  topic: EcosystemTopic | 'all',
  query: string
): DigitalLibraryBook[] {
  const q = query.trim().toLowerCase();
  return books.filter((book) => {
    if (topic !== 'all' && book.topic !== topic) return false;
    if (!q) return true;
    return (
      book.title.toLowerCase().includes(q) ||
      book.summary.toLowerCase().includes(q) ||
      book.content.toLowerCase().includes(q) ||
      book.topic.toLowerCase().includes(q) ||
      book.author.toLowerCase().includes(q)
    );
  });
}

export function filterWwsmobileThreads(
  threads: WwsmobileThread[],
  query: string
): WwsmobileThread[] {
  const q = query.trim().toLowerCase();
  if (!q) return threads;
  return threads.filter((thread) => {
    if (
      thread.contactName.toLowerCase().includes(q) ||
      thread.handle.toLowerCase().includes(q) ||
      thread.phone.toLowerCase().includes(q) ||
      thread.topic.toLowerCase().includes(q)
    ) {
      return true;
    }
    return thread.messages.some((m) => m.text.toLowerCase().includes(q));
  });
}

export function searchSistemobileEcosystem(params: {
  query: string;
  threads: WwsmobileThread[];
  mails: MsnMailMessage[];
  books: DigitalLibraryBook[];
  channels: Array<{id: string; title: string; slug: string; description: string}>;
  nodes: Array<{id: string; name: string; region: string; status: string; abiTarget: string}>;
}): SistemobileSearchItem[] {
  const q = params.query.trim().toLowerCase();
  const results: SistemobileSearchItem[] = [];

  const scoreText = (...fields: Array<string | undefined>): number => {
    if (!q) return 10;
    let total = 0;
    for (const f of fields) {
      if (!f) continue;
      const lower = f.toLowerCase();
      if (lower === q) total += 100;
      else if (lower.startsWith(q)) total += 60;
      else if (lower.includes(q)) total += 35;
    }
    return total;
  };

  for (const t of params.threads) {
    const score = scoreText(t.contactName, t.handle, t.phone, t.topic, t.messages.map((m) => m.text).join(' '));
    if (score > 0) {
      results.push({
        id: `wws-${t.id}`,
        source: 'wwsmobile',
        title: t.contactName,
        subtitle: `wwsmobile · ${t.phone} · ${t.status}`,
        snippet: t.messages[t.messages.length - 1]?.text ?? 'Chat en línea wwsmobile disponible',
        topic: t.topic,
        targetTab: 'wwsmobile',
        targetId: t.id,
        score: score + 8,
      });
    }
  }

  for (const b of params.books) {
    const score = scoreText(b.title, b.topic, b.summary, b.content, b.author);
    if (score > 0) {
      results.push({
        id: `lib-${b.id}`,
        source: 'libreria',
        title: b.title,
        subtitle: `Librería Digital · Tema: ${b.topic} · ${b.pages} págs.`,
        snippet: b.summary,
        topic: b.topic,
        targetTab: 'sistemobile',
        targetSubTab: 'library',
        targetId: b.id,
        score: score + 6,
      });
    }
  }

  for (const m of params.mails) {
    const score = scoreText(m.subject, m.from, m.to, m.body, m.category);
    if (score > 0) {
      results.push({
        id: `msn-${m.id}`,
        source: 'msndigital',
        title: m.subject,
        subtitle: `MSNdigital · De: ${m.from}`,
        snippet: m.body.slice(0, 140),
        topic: 'msndigital',
        targetTab: 'sistemobile',
        targetSubTab: 'msn',
        targetId: m.id,
        score: score + 4,
      });
    }
  }

  for (const c of params.channels) {
    const score = scoreText(c.title, c.slug, c.description);
    if (score > 0) {
      results.push({
        id: `ch-${c.id}`,
        source: 'chatld',
        title: c.title,
        subtitle: `ChaTLD SAI (Telegram) · @${c.slug}`,
        snippet: c.description,
        topic: 'telegram',
        targetTab: 'social',
        targetId: c.id,
        score,
      });
    }
  }

  for (const n of params.nodes) {
    const score = scoreText(n.name, n.region, n.status, n.abiTarget);
    if (score > 0) {
      results.push({
        id: `node-${n.id}`,
        source: 'nodos',
        title: n.name,
        subtitle: `Monitor de Nodos · ${n.region} · ${n.status}`,
        snippet: `Objetivo ABI: ${n.abiTarget}`,
        topic: 'sxcaner',
        targetTab: 'nodes',
        targetId: n.id,
        score,
      });
    }
  }

  if (!q || 'sxcore lab superagente sxcaner sistemobile'.includes(q) || q.includes('sxcore') || q.includes('sxcaner')) {
    results.push({
      id: 'sxcore-master-node',
      source: 'sxcore',
      title: 'SXcore LaB · Superagente SXcaner',
      subtitle: 'Núcleo AI central · Conectado a Sistemobile, MSNdigital y wwsmobile',
      snippet:
        'Coordina verificación 2F/AI de 6 dígitos, respuestas en wwsmobile y búsqueda de alta velocidad en Sistemobile.',
      topic: 'sxcaner',
      targetTab: 'sistemobile',
      targetSubTab: 'sxcaner',
      score: q.includes('sx') ? 120 : 25,
    });
  }

  return results.sort((a, b) => b.score - a.score);
}
