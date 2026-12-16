import {
  SEED_LIBRARY_BOOKS,
  SEED_MSN_ACCOUNTS,
  SEED_MSN_MAILS,
  SEED_WWSMOBILE_THREADS,
} from '../data/ecosystemSeed.ts';
import {
  type MsnAccount,
  type MsnMailMessage,
  type SistemobileSearchItem,
  type TwoFactorAiChallenge,
  type WwsmobileThread,
  generateSixDigitCode,
  getTimeBasedAiGreeting,
  isValidSixDigitCode,
  normalizeMsnEmail,
  searchSistemobileEcosystem,
  validateMsnRegistration,
} from '../utils/ecosystemLogic.ts';

const STORAGE_ACCOUNTS_KEY = 'chatld_msn_accounts_v1';
const STORAGE_ACTIVE_SESSION_KEY = 'chatld_msn_session_v1';
const STORAGE_MAILS_KEY = 'chatld_msn_mails_v1';
const STORAGE_WWS_KEY = 'chatld_wwsmobile_threads_v1';

interface LocalStoredAccount extends MsnAccount {
  password: string;
}

const localPendingPhones = new Map<string, {code: string; account: LocalStoredAccount}>();
const localChallenges = new Map<string, TwoFactorAiChallenge>();

function readAccounts(): LocalStoredAccount[] {
  try {
    const raw = localStorage.getItem(STORAGE_ACCOUNTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalStoredAccount[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to seed
  }
  return SEED_MSN_ACCOUNTS.map((a) => ({...a, password: 'chatld2026'}));
}

function writeAccounts(accounts: LocalStoredAccount[]) {
  try {
    localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota
  }
}

export function loadActiveMsnSession(): MsnAccount | null {
  try {
    const raw = localStorage.getItem(STORAGE_ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MsnAccount;
    return parsed?.email ? parsed : null;
  } catch {
    return null;
  }
}

export function saveActiveMsnSession(account: MsnAccount | null) {
  try {
    if (!account) {
      localStorage.removeItem(STORAGE_ACTIVE_SESSION_KEY);
    } else {
      localStorage.setItem(STORAGE_ACTIVE_SESSION_KEY, JSON.stringify(account));
    }
  } catch {
    // Ignore storage quota
  }
}

export function loadLocalMsnMails(): MsnMailMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_MAILS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MsnMailMessage[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback
  }
  return SEED_MSN_MAILS;
}

export function saveLocalMsnMails(mails: MsnMailMessage[]) {
  try {
    localStorage.setItem(STORAGE_MAILS_KEY, JSON.stringify(mails));
  } catch {
    // Ignore
  }
}

export function loadLocalWwsmobileThreads(): WwsmobileThread[] {
  try {
    const raw = localStorage.getItem(STORAGE_WWS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WwsmobileThread[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback
  }
  return SEED_WWSMOBILE_THREADS;
}

export function saveLocalWwsmobileThreads(threads: WwsmobileThread[]) {
  try {
    localStorage.setItem(STORAGE_WWS_KEY, JSON.stringify(threads));
  } catch {
    // Ignore
  }
}

export async function registerMsnAccount(input: {
  fullName: string;
  emailInput: string;
  phone: string;
  password: string;
}): Promise<
  | {ok: true; account: MsnAccount; phoneCodeHint: string; mails: MsnMailMessage[]; message: string}
  | {ok: false; error: string}
> {
  const localCheck = validateMsnRegistration(input);
  if (!localCheck.ok) {
    return {ok: false, error: localCheck.error};
  }

  try {
    const resp = await fetch('/api/msn/register', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(input),
    });
    const data = await resp.json();
    if (resp.ok && data.ok) {
      const accounts = readAccounts().filter((a) => a.email !== data.account.email);
      accounts.unshift({...data.account, password: input.password});
      writeAccounts(accounts);
      if (Array.isArray(data.mails)) saveLocalMsnMails(data.mails);
      localPendingPhones.set(data.account.email, {
        code: data.phoneCodeHint,
        account: {...data.account, password: input.password},
      });
      return {
        ok: true,
        account: data.account,
        phoneCodeHint: data.phoneCodeHint,
        mails: data.mails ?? loadLocalMsnMails(),
        message: data.message,
      };
    }
    if (resp.status >= 400 && resp.status < 500 && data?.error) {
      return {ok: false, error: String(data.error)};
    }
  } catch {
    // Local demo fallback below
  }

  const accounts = readAccounts();
  if (accounts.some((a) => a.email === localCheck.email)) {
    return {
      ok: false,
      error: `La cuenta ${localCheck.email} ya está registrada. Usa Iniciar sesión 2F/AI.`,
    };
  }

  const nowIso = new Date().toISOString();
  const created: LocalStoredAccount = {
    id: `msn-${Date.now().toString(36)}`,
    fullName: localCheck.fullName,
    email: localCheck.email,
    phone: localCheck.phone,
    phoneVerified: false,
    password: localCheck.password,
    createdAtIso: nowIso,
  };
  accounts.unshift(created);
  writeAccounts(accounts);

  const phoneCode = generateSixDigitCode();
  localPendingPhones.set(created.email, {code: phoneCode, account: created});

  const mails = [
    {
      id: `mail-reg-${Date.now().toString(36)}`,
      from: 'sxcaner@msndigital.com',
      to: created.email,
      subject: `Confirmación de registro MSNdigital · Código teléfono ${phoneCode}`,
      body: `Hola ${created.fullName}, confirma tu número ${created.phone} con el código ${phoneCode} para activar wwsmobile y acceso 2F/AI.`,
      category: 'bienvenida' as const,
      read: false,
      createdAtIso: nowIso,
    },
    ...loadLocalMsnMails(),
  ];
  saveLocalMsnMails(mails);

  const {password: _pw, ...publicAccount} = created;
  return {
    ok: true,
    account: publicAccount,
    phoneCodeHint: phoneCode,
    mails,
    message: `Cuenta ${created.email} creada. Confirma tu teléfono ${created.phone}.`,
  };
}

export async function confirmMsnPhone(
  email: string,
  code: string
): Promise<
  | {ok: true; account: MsnAccount; threads: WwsmobileThread[]; message: string}
  | {ok: false; error: string}
> {
  const normalizedEmail = normalizeMsnEmail(email);
  const cleanCode = code.trim();

  try {
    const resp = await fetch('/api/msn/confirm-phone', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({email: normalizedEmail, code: cleanCode}),
    });
    const data = await resp.json();
    if (resp.ok && data.ok) {
      const accounts = readAccounts().map((a) =>
        a.email === normalizedEmail ? {...a, phoneVerified: true} : a
      );
      writeAccounts(accounts);
      saveActiveMsnSession(data.account);
      if (Array.isArray(data.threads)) saveLocalWwsmobileThreads(data.threads);
      return {
        ok: true,
        account: data.account,
        threads: data.threads ?? loadLocalWwsmobileThreads(),
        message: data.message,
      };
    }
    if (resp.status >= 400 && resp.status < 500 && data?.error) {
      return {ok: false, error: String(data.error)};
    }
  } catch {
    // Local fallback
  }

  const pending = localPendingPhones.get(normalizedEmail);
  if (!isValidSixDigitCode(cleanCode) || (pending && pending.code !== cleanCode)) {
    return {ok: false, error: 'El código de confirmación de 6 dígitos no es válido.'};
  }
  const accounts = readAccounts();
  const target = accounts.find((a) => a.email === normalizedEmail);
  if (!target) {
    return {ok: false, error: 'Cuenta @msndigital.com no encontrada.'};
  }
  target.phoneVerified = true;
  writeAccounts(accounts);

  const threads = loadLocalWwsmobileThreads().map((t) =>
    t.id === 'wws-sxcaner'
      ? {
          ...t,
          messages: [
            ...t.messages,
            {
              id: `wws-act-${Date.now().toString(36)}`,
              sender: 'contact' as const,
              senderName: 'IA Compañera SXcaner',
              text: `¡Número ${target.phone} confirmado para ${target.fullName}! Ya cuentas con wwsmobile en línea conectado a ${target.email}.`,
              timestampIso: new Date().toISOString(),
              readStatus: 'read' as const,
            },
          ],
        }
      : t
  );
  saveLocalWwsmobileThreads(threads);

  const {password: _pw, ...publicAccount} = target;
  saveActiveMsnSession(publicAccount);
  return {
    ok: true,
    account: publicAccount,
    threads,
    message: `Teléfono ${target.phone} confirmado y wwsmobile habilitado.`,
  };
}

export async function loginMsnAccount(
  emailInput: string,
  password: string
): Promise<
  | {
      ok: true;
      challenge: TwoFactorAiChallenge;
      mails: MsnMailMessage[];
      threads: WwsmobileThread[];
      message: string;
    }
  | {ok: false; error: string}
> {
  const email = normalizeMsnEmail(emailInput);
  if (!email || !password) {
    return {ok: false, error: 'Ingresa tu correo @msndigital.com y contraseña.'};
  }

  try {
    const resp = await fetch('/api/msn/login', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({email, password}),
    });
    const data = await resp.json();
    if (resp.ok && data.ok) {
      localChallenges.set(data.challenge.challengeId, data.challenge);
      if (Array.isArray(data.mails)) saveLocalMsnMails(data.mails);
      if (Array.isArray(data.threads)) saveLocalWwsmobileThreads(data.threads);
      return {
        ok: true,
        challenge: data.challenge,
        mails: data.mails ?? loadLocalMsnMails(),
        threads: data.threads ?? loadLocalWwsmobileThreads(),
        message: data.message,
      };
    }
    if (resp.status >= 400 && resp.status < 500 && data?.error) {
      return {ok: false, error: String(data.error)};
    }
  } catch {
    // Local fallback
  }

  const accounts = readAccounts();
  const account = accounts.find((a) => a.email === email);
  if (!account || account.password !== password) {
    return {ok: false, error: 'Correo @msndigital.com o contraseña incorrectos.'};
  }

  const nowIso = new Date().toISOString();
  const code = generateSixDigitCode();
  const challenge: TwoFactorAiChallenge = {
    challengeId: `2fai-${Date.now().toString(36)}`,
    email: account.email,
    code,
    deliveredBy: 'IA Compañera SXcaner (sin SMS)',
    createdAtIso: nowIso,
    verified: false,
  };
  localChallenges.set(challenge.challengeId, challenge);

  const mails: MsnMailMessage[] = [
    {
      id: `mail-2fai-${Date.now().toString(36)}`,
      from: 'sxcaner-2fai@msndigital.com',
      to: account.email,
      subject: `Tu código 2F/AI es ${code} (recibido por SXcaner IA)`,
      body: `Tu IA compañera SXcaner recibió el código de verificación 2F/AI de 6 dígitos: ${code} en lugar de SMS.`,
      category: '2f-ai',
      read: false,
      createdAtIso: nowIso,
    },
    ...loadLocalMsnMails(),
  ];
  saveLocalMsnMails(mails);

  const threads = loadLocalWwsmobileThreads().map((t) =>
    t.id === 'wws-sxcaner'
      ? {
          ...t,
          messages: [
            ...t.messages,
            {
              id: `wws-2fai-${Date.now().toString(36)}`,
              sender: 'contact' as const,
              senderName: 'IA Compañera SXcaner',
              text: `Código 2F/AI recibido para ${account.email}: ${code}.`,
              timestampIso: nowIso,
              readStatus: 'read' as const,
            },
          ],
        }
      : t
  );
  saveLocalWwsmobileThreads(threads);

  return {
    ok: true,
    challenge,
    mails,
    threads,
    message: 'Código 2F/AI de 6 dígitos entregado por tu IA compañera SXcaner.',
  };
}

export async function verifyMsnTwoFactorCode(
  challengeId: string,
  code: string
): Promise<{ok: true; account: MsnAccount; message: string} | {ok: false; error: string}> {
  const cleanCode = code.trim();
  if (!isValidSixDigitCode(cleanCode)) {
    return {ok: false, error: 'El código 2F/AI debe tener exactamente 6 dígitos.'};
  }

  try {
    const resp = await fetch('/api/msn/verify-2fa', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({challengeId, code: cleanCode}),
    });
    const data = await resp.json();
    if (resp.ok && data.ok) {
      saveActiveMsnSession(data.account);
      return {ok: true, account: data.account, message: data.message};
    }
    if (resp.status >= 400 && resp.status < 500 && data?.error) {
      return {ok: false, error: String(data.error)};
    }
  } catch {
    // Local fallback
  }

  const challenge = localChallenges.get(challengeId);
  if (!challenge || challenge.code !== cleanCode) {
    return {ok: false, error: 'Código 2F/AI incorrecto. Revisa tu tarjeta SXcaner o MSNdigital.'};
  }
  const account = readAccounts().find((a) => a.email === challenge.email);
  if (!account) {
    return {ok: false, error: 'Cuenta MSNdigital no encontrada.'};
  }
  const {password: _pw, ...publicAccount} = account;
  saveActiveMsnSession(publicAccount);
  return {
    ok: true,
    account: publicAccount,
    message: `Acceso 2F/AI verificado para ${publicAccount.email}.`,
  };
}

export async function fetchMsnMails(): Promise<MsnMailMessage[]> {
  try {
    const resp = await fetch('/api/msn/mail');
    const data = await resp.json();
    if (resp.ok && Array.isArray(data.mails)) {
      saveLocalMsnMails(data.mails);
      return data.mails;
    }
  } catch {
    // Fallback
  }
  return loadLocalMsnMails();
}

export async function sendMsnMail(input: {
  from: string;
  to: string;
  subject: string;
  body: string;
}): Promise<{ok: true; mails: MsnMailMessage[]} | {ok: false; error: string}> {
  const cleanTo = normalizeMsnEmail(input.to);
  if (!cleanTo || !input.subject.trim() || !input.body.trim()) {
    return {ok: false, error: 'Completa correo destino @msndigital.com, asunto y mensaje.'};
  }

  try {
    const resp = await fetch('/api/msn/mail', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({...input, to: cleanTo}),
    });
    const data = await resp.json();
    if (resp.ok && Array.isArray(data.mails)) {
      saveLocalMsnMails(data.mails);
      return {ok: true, mails: data.mails};
    }
  } catch {
    // Fallback
  }

  const nextMails: MsnMailMessage[] = [
    {
      id: `mail-${Date.now().toString(36)}`,
      from: input.from,
      to: cleanTo,
      subject: input.subject.trim(),
      body: input.body.trim(),
      category: 'general',
      read: true,
      createdAtIso: new Date().toISOString(),
    },
    ...loadLocalMsnMails(),
  ];
  saveLocalMsnMails(nextMails);
  return {ok: true, mails: nextMails};
}

export async function fetchWwsmobileThreads(): Promise<WwsmobileThread[]> {
  try {
    const resp = await fetch('/api/wwsmobile/threads');
    const data = await resp.json();
    if (resp.ok && Array.isArray(data.threads)) {
      saveLocalWwsmobileThreads(data.threads);
      return data.threads;
    }
  } catch {
    // Fallback
  }
  return loadLocalWwsmobileThreads();
}

export async function sendWwsmobileMessage(input: {
  threadId: string;
  text: string;
  senderName: string;
}): Promise<{ok: true; threads: WwsmobileThread[]} | {ok: false; error: string}> {
  if (!input.text.trim()) {
    return {ok: false, error: 'Escribe un mensaje para enviar por wwsmobile.'};
  }

  try {
    const resp = await fetch('/api/wwsmobile/message', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(input),
    });
    const data = await resp.json();
    if (resp.ok && Array.isArray(data.threads)) {
      saveLocalWwsmobileThreads(data.threads);
      return {ok: true, threads: data.threads};
    }
  } catch {
    // Fallback
  }

  const nowIso = new Date().toISOString();
  const threads = loadLocalWwsmobileThreads().map((t) => {
    if (t.id !== input.threadId) return t;
    const nextMessages = [
      ...t.messages,
      {
        id: `wws-u-${Date.now().toString(36)}`,
        sender: 'me' as const,
        senderName: input.senderName,
        text: input.text.trim(),
        timestampIso: nowIso,
        readStatus: 'read' as const,
      },
    ];
    if (t.id === 'wws-sxcaner' || t.id === 'wws-sistemobile') {
      nextMessages.push({
        id: `wws-ai-${Date.now().toString(36)}`,
        sender: 'contact' as const,
        senderName: t.contactName,
        text:
          t.id === 'wws-sxcaner'
            ? `Recibido en wwsmobile por SXcaner: "${input.text.trim().slice(0, 80)}".`
            : `Sistemobile indexó "${input.text.trim().slice(0, 80)}" al instante.`,
        timestampIso: new Date().toISOString(),
        readStatus: 'read' as const,
      });
    }
    return {...t, messages: nextMessages};
  });
  saveLocalWwsmobileThreads(threads);
  return {ok: true, threads};
}

export async function querySistemobileSearch(params: {
  query: string;
  threads: WwsmobileThread[];
  mails: MsnMailMessage[];
  channels: Array<{id: string; title: string; slug: string; description: string}>;
  nodes: Array<{id: string; name: string; region: string; status: string; abiTarget: string}>;
}): Promise<{results: SistemobileSearchItem[]; aiInsight: string}> {
  try {
    const resp = await fetch('/api/sistemobile/search', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        query: params.query,
        channels: params.channels.map((c) => ({
          id: c.id,
          title: c.title,
          slug: c.slug,
          description: c.description,
        })),
      }),
    });
    const data = await resp.json();
    if (resp.ok && Array.isArray(data.results)) {
      return {results: data.results, aiInsight: data.aiInsight};
    }
  } catch {
    // Local fast index fallback
  }

  const results = searchSistemobileEcosystem({
    query: params.query,
    threads: params.threads,
    mails: params.mails,
    books: SEED_LIBRARY_BOOKS,
    channels: params.channels,
    nodes: params.nodes,
  });
  return {
    results,
    aiInsight: `Sistemobile (modo local rápido) encontró ${results.length} ${results.length === 1 ? 'coincidencia' : 'coincidencias'} en wwsmobile, MSNdigital, Librería Digital y SXcore LaB.`,
  };
}

export async function askSxcanerSuperagent(input: {
  prompt: string;
  userEmail?: string;
  userName?: string;
}): Promise<{reply: string; mode: string}> {
  const hour = new Date().getHours();
  try {
    const resp = await fetch('/api/sxcaner/chat', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({...input, hour}),
    });
    const data = await resp.json();
    if (resp.ok && data.reply) {
      return {reply: data.reply, mode: data.mode || 'local-demo'};
    }
  } catch {
    // Fallback
  }

  const greeting = getTimeBasedAiGreeting(hour, input.userName);
  return {
    mode: 'local-demo',
    reply: `${greeting.salutation}. Soy SXcaner (SXcore LaB). Enlazado con MSNdigital, wwsmobile, Sistemobile y la Librería Digital para responder tus consultas.`,
  };
}
