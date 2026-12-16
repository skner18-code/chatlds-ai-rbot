import express, {type Request, type Response} from 'express';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {GoogleGenAI, ThinkingLevel} from '@google/genai';
import {
  type ClusterNode,
  type NodeEventEntry,
  type NodeStatus,
  type PostApiAction,
  type PostApiRequest,
  VALID_NODE_STATUSES,
  computeClusterSummary,
  validateNewNodeInput,
} from './src/utils/nodeMonitorLogic.ts';
import {
  type MsnAccount,
  type MsnMailMessage,
  type TwoFactorAiChallenge,
  type WwsmobileThread,
  generateSixDigitCode,
  getTimeBasedAiGreeting,
  isValidSixDigitCode,
  normalizeMsnEmail,
  searchSistemobileEcosystem,
  validateMsnRegistration,
} from './src/utils/ecosystemLogic.ts';
import {
  SEED_LIBRARY_BOOKS,
  SEED_MSN_ACCOUNTS,
  SEED_MSN_MAILS,
  SEED_WWSMOBILE_THREADS,
} from './src/data/ecosystemSeed.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

function getApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY || process.env.API_KEY;
}

function createGenieClient(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {'User-Agent': 'aistudio-build'},
    },
  });
}

function createStandardClient(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {'User-Agent': 'aistudio-build'},
    },
  });
}

// Ecosystem in-memory stores for MSNdigital, 2F/AI, wwsmobile, and Sistemobile
interface StoredMsnUser extends MsnAccount {
  password: string;
}

const msnAccounts: StoredMsnUser[] = SEED_MSN_ACCOUNTS.map((acc) => ({
  ...acc,
  password: 'chatld2026',
}));
const pendingPhoneCodes = new Map<string, {code: string; phone: string}>();
const activeTwoFactorChallenges = new Map<string, TwoFactorAiChallenge>();
const msnMails: MsnMailMessage[] = [...SEED_MSN_MAILS];
const wwsmobileThreads: WwsmobileThread[] = SEED_WWSMOBILE_THREADS.map((t) => ({
  ...t,
  messages: [...t.messages],
}));

// Authoritative server-side cluster state for POST /api Node Monitor
const nodeRegistry: ClusterNode[] = [
  {
    id: 'ndk-arm64-builder-01',
    name: 'ndk-arm64-builder-01',
    region: 'us-west2',
    role: 'builder',
    status: 'online',
    latencyMs: 18,
    cpuPercent: 34,
    memoryGb: 16,
    abiTarget: 'arm64-v8a · armeabi-v7a',
    activeCommand: "./build-tdlib.sh '' '' '' '' 'Java' '21' 'arm64-v8a armeabi-v7a'",
    buildsCompleted: 42,
    lastHeartbeatAt: new Date().toISOString(),
    isDemo: true,
  },
  {
    id: 'openssl-crypto-02',
    name: 'openssl-crypto-02',
    region: 'eu-central1',
    role: 'openssl',
    status: 'online',
    latencyMs: 39,
    cpuPercent: 22,
    memoryGb: 8,
    abiTarget: 'arm64-v8a · x86_64',
    activeCommand: './build-openssl.sh',
    buildsCompleted: 31,
    lastHeartbeatAt: new Date().toISOString(),
    isDemo: true,
  },
  {
    id: 'tdlib-jni-relay-03',
    name: 'tdlib-jni-relay-03',
    region: 'us-east1',
    role: 'relay',
    status: 'building',
    latencyMs: 27,
    cpuPercent: 78,
    memoryGb: 32,
    abiTarget: 'JSONJava · API 24+',
    activeCommand: "./build-tdlib.sh '' '' '' 'c++_shared' 'JSONJava' '24'",
    buildsCompleted: 64,
    lastHeartbeatAt: new Date().toISOString(),
    isDemo: true,
  },
  {
    id: 'docker-ci-runner-04',
    name: 'docker-ci-runner-04',
    region: 'ap-northeast1',
    role: 'docker',
    status: 'online',
    latencyMs: 54,
    cpuPercent: 41,
    memoryGb: 16,
    abiTarget: 'arm64-v8a · x86_64',
    activeCommand: 'docker build --build-arg TDLIB_INTERFACE=JSON --output tdlib .',
    buildsCompleted: 19,
    lastHeartbeatAt: new Date().toISOString(),
    isDemo: true,
  },
];

const nodeEvents: NodeEventEntry[] = [
  {
    id: 'evt-init-1',
    timestamp: new Date().toISOString(),
    nodeId: 'ndk-arm64-builder-01',
    nodeName: 'ndk-arm64-builder-01',
    action: 'sync',
    statusCode: 200,
    detail: 'Android SDK 34 y CMake 3.22.1 verificados vía check-environment.sh',
  },
  {
    id: 'evt-init-2',
    timestamp: new Date().toISOString(),
    nodeId: 'tdlib-jni-relay-03',
    nodeName: 'tdlib-jni-relay-03',
    action: 'dispatch_build',
    statusCode: 200,
    detail: 'Empaquetando tdlib/tdlib.zip y tdlib/java para interfaz JSONJava',
  },
];

function appendNodeEvent(entry: Omit<NodeEventEntry, 'id' | 'timestamp'>) {
  nodeEvents.unshift({
    ...entry,
    id: `evt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  });
  if (nodeEvents.length > 25) {
    nodeEvents.length = 25;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true, hasApiKey: Boolean(getApiKey())});
  });

  // Primary Node Monitor endpoint: POST /api
  app.post('/api', (req: Request, res: Response) => {
    const startedAt = Date.now();
    const body = (req.body ?? {}) as PostApiRequest;
    const action: PostApiAction = body.action ?? 'sync';
    const nowIso = new Date().toISOString();

    if (action === 'register_node') {
      const validation = validateNewNodeInput(body.node ?? {});
      if (!validation.ok) {
        res.status(400).json({ok: false, route: 'POST /api', error: validation.error});
        return;
      }
      const slugId = `${validation.value.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}-${Date.now().toString(36).slice(-4)}`;
      const created: ClusterNode = {
        id: slugId,
        name: validation.value.name,
        region: validation.value.region,
        role: validation.value.role,
        status: 'online',
        latencyMs: 22 + Math.floor(Math.random() * 18),
        cpuPercent: 18 + Math.floor(Math.random() * 24),
        memoryGb: 16,
        abiTarget: validation.value.abiTarget,
        activeCommand: './check-environment.sh && ./build-tdlib.sh',
        buildsCompleted: 0,
        lastHeartbeatAt: nowIso,
        custom: true,
      };
      nodeRegistry.unshift(created);
      appendNodeEvent({
        nodeId: created.id,
        nodeName: created.name,
        action: 'register_node',
        statusCode: 200,
        detail: `Nodo registrado en ${created.region} (${created.abiTarget})`,
      });
      res.json({
        ok: true,
        route: 'POST /api',
        action,
        timestamp: nowIso,
        roundTripHintMs: Math.max(1, Date.now() - startedAt),
        message: `Nodo ${created.name} conectado vía POST /api.`,
        summary: computeClusterSummary(nodeRegistry),
        nodes: nodeRegistry,
        events: nodeEvents,
      });
      return;
    }

    if (action === 'remove_node') {
      const targetIdx = nodeRegistry.findIndex((n) => n.id === body.nodeId);
      if (targetIdx === -1) {
        res.status(404).json({ok: false, route: 'POST /api', error: 'Nodo no encontrado.'});
        return;
      }
      const [removed] = nodeRegistry.splice(targetIdx, 1);
      appendNodeEvent({
        nodeId: removed.id,
        nodeName: removed.name,
        action: 'remove_node',
        statusCode: 200,
        detail: `Nodo desconectado del clúster ChaTLDigital`,
      });
      res.json({
        ok: true,
        route: 'POST /api',
        action,
        timestamp: nowIso,
        roundTripHintMs: Math.max(1, Date.now() - startedAt),
        message: `Nodo ${removed.name} desconectado.`,
        summary: computeClusterSummary(nodeRegistry),
        nodes: nodeRegistry,
        events: nodeEvents,
      });
      return;
    }

    if (action === 'ping' || action === 'heartbeat') {
      const target = nodeRegistry.find((n) => n.id === body.nodeId);
      if (!target) {
        res.status(404).json({ok: false, route: 'POST /api', error: 'Nodo no encontrado.'});
        return;
      }
      if (target.status === 'offline') {
        target.status = 'online';
      }
      const jitter = Math.floor(Math.random() * 9) - 4;
      target.latencyMs = Math.max(8, Math.min(180, target.latencyMs + jitter));
      target.cpuPercent = Math.max(12, Math.min(95, target.cpuPercent + (Math.floor(Math.random() * 11) - 5)));
      target.lastHeartbeatAt = nowIso;
      appendNodeEvent({
        nodeId: target.id,
        nodeName: target.name,
        action,
        statusCode: 200,
        detail: `Heartbeat OK (${target.latencyMs} ms · CPU ${target.cpuPercent}%)`,
      });
      res.json({
        ok: true,
        route: 'POST /api',
        action,
        timestamp: nowIso,
        roundTripHintMs: Math.max(1, Date.now() - startedAt),
        message: `Ping POST /api -> ${target.name}: ${target.latencyMs} ms`,
        summary: computeClusterSummary(nodeRegistry),
        nodes: nodeRegistry,
        events: nodeEvents,
      });
      return;
    }

    if (action === 'dispatch_build') {
      const target = nodeRegistry.find((n) => n.id === body.nodeId);
      if (!target) {
        res.status(404).json({ok: false, route: 'POST /api', error: 'Nodo no encontrado.'});
        return;
      }
      const cmd = typeof body.tdlibCommand === 'string' && body.tdlibCommand.trim()
        ? body.tdlibCommand.trim().slice(0, 300)
        : target.activeCommand;
      const abi = typeof body.abiTarget === 'string' && body.abiTarget.trim()
        ? body.abiTarget.trim().slice(0, 64)
        : target.abiTarget;

      target.status = 'building';
      target.activeCommand = cmd;
      target.abiTarget = abi;
      target.cpuPercent = Math.min(96, Math.max(68, target.cpuPercent + 25));
      target.buildsCompleted += 1;
      target.lastHeartbeatAt = nowIso;

      appendNodeEvent({
        nodeId: target.id,
        nodeName: target.name,
        action: 'dispatch_build',
        statusCode: 200,
        detail: `Compilación TDLib iniciada (${abi}): ${cmd.split('\n').pop()}`,
      });

      res.json({
        ok: true,
        route: 'POST /api',
        action,
        timestamp: nowIso,
        roundTripHintMs: Math.max(1, Date.now() - startedAt),
        message: `Build TDLib despachado en ${target.name}.`,
        summary: computeClusterSummary(nodeRegistry),
        nodes: nodeRegistry,
        events: nodeEvents,
      });
      return;
    }

    if (action === 'toggle_status') {
      const target = nodeRegistry.find((n) => n.id === body.nodeId);
      if (!target) {
        res.status(404).json({ok: false, route: 'POST /api', error: 'Nodo no encontrado.'});
        return;
      }
      const nextStatus: NodeStatus =
        body.status && VALID_NODE_STATUSES.includes(body.status)
          ? body.status
          : target.status === 'offline'
            ? 'online'
            : target.status === 'building'
              ? 'online'
              : 'offline';
      target.status = nextStatus;
      target.cpuPercent = nextStatus === 'offline' ? 0 : nextStatus === 'building' ? 76 : 29;
      target.lastHeartbeatAt = nowIso;

      appendNodeEvent({
        nodeId: target.id,
        nodeName: target.name,
        action: 'toggle_status',
        statusCode: 200,
        detail: `Estado actualizado a ${nextStatus}`,
      });

      res.json({
        ok: true,
        route: 'POST /api',
        action,
        timestamp: nowIso,
        roundTripHintMs: Math.max(1, Date.now() - startedAt),
        message: `Estado de ${target.name}: ${nextStatus}.`,
        summary: computeClusterSummary(nodeRegistry),
        nodes: nodeRegistry,
        events: nodeEvents,
      });
      return;
    }

    // Default 'sync' action: refresh telemetry across active nodes
    for (const node of nodeRegistry) {
      if (node.status === 'offline') continue;
      const latDelta = Math.floor(Math.random() * 5) - 2;
      const cpuDelta = Math.floor(Math.random() * 7) - 3;
      node.latencyMs = Math.max(10, Math.min(140, node.latencyMs + latDelta));
      node.cpuPercent = Math.max(12, Math.min(94, node.cpuPercent + cpuDelta));
      node.lastHeartbeatAt = nowIso;
    }

    appendNodeEvent({
      nodeId: 'cluster',
      nodeName: 'ChaTLDigital Cluster',
      action: 'sync',
      statusCode: 200,
      detail: `Sincronizados ${nodeRegistry.length} nodos vía POST /api`,
    });

    res.json({
      ok: true,
      route: 'POST /api',
      action: 'sync',
      timestamp: nowIso,
      roundTripHintMs: Math.max(1, Date.now() - startedAt),
      message: `Clúster sincronizado (${nodeRegistry.length} nodos activos).`,
      summary: computeClusterSummary(nodeRegistry),
      nodes: nodeRegistry,
      events: nodeEvents,
    });
  });

  app.post('/api/genie/session', async (_req: Request, res: Response) => {
    try {
      const serverAi = createGenieClient();
      const interaction = await serverAi.interactions.create({
        model: 'models/genie-4',
        api_version: 'v1beta',
      });
      const tokenResp = await serverAi.interactions.authTokens.create(
        interaction.id,
        {api_version: 'v1beta'}
      );
      res.json({
        interactionId: interaction.id,
        authToken: tokenResp.auth_token,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to create Genie 4 session.';
      console.error('Genie 4 session error:', error);
      res.status(500).json({error: message});
    }
  });

  app.post('/api/tdlib/analyze', async (req: Request, res: Response) => {
    try {
      const {command, configSummary} = (req.body ?? {}) as {
        command?: string;
        configSummary?: string;
      };
      if (!command || typeof command !== 'string') {
        res.status(400).json({error: 'Missing build command payload.'});
        return;
      }
      const ai = createStandardClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Audit this TDLib Android build configuration:\n${configSummary ?? ''}\nCommand:\n${command}`,
        config: {
          systemInstruction:
            'You are a concise Android NDK and TDLib C++ build engineer. Respond in 3 short bullet points (max 70 words total) in Spanish covering ABI/APK footprint, OpenSSL/STL linkage, and Android SDK 34 / CMake 3.22.1 readiness.',
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
        },
      });
      res.json({
        analysis: response.text || 'Auditoría completada.',
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to analyze TDLib build configuration.';
      console.error('TDLib analyze error:', error);
      res.status(500).json({error: message});
    }
  });

  // --- MSNdigital (@msndigital.com) Registration, Phone Confirmation, Login & 2F/AI ---
  app.post('/api/msn/register', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      fullName?: string;
      emailInput?: string;
      phone?: string;
      password?: string;
    };
    const validation = validateMsnRegistration({
      fullName: String(body.fullName ?? ''),
      emailInput: String(body.emailInput ?? ''),
      phone: String(body.phone ?? ''),
      password: String(body.password ?? ''),
    });
    if (!validation.ok) {
      res.status(400).json({ok: false, error: validation.error});
      return;
    }

    const existing = msnAccounts.find((a) => a.email === validation.email);
    if (existing) {
      res.status(409).json({
        ok: false,
        error: `La cuenta ${validation.email} ya existe en MSNdigital. Inicia sesión con 2F/AI.`,
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const created: StoredMsnUser = {
      id: `msn-${Date.now().toString(36)}`,
      fullName: validation.fullName,
      email: validation.email,
      phone: validation.phone,
      phoneVerified: false,
      password: validation.password,
      createdAtIso: nowIso,
    };
    msnAccounts.unshift(created);

    const phoneCode = generateSixDigitCode();
    pendingPhoneCodes.set(created.email, {code: phoneCode, phone: created.phone});

    msnMails.unshift({
      id: `mail-reg-${Date.now().toString(36)}`,
      from: 'sxcaner@msndigital.com',
      to: created.email,
      subject: `Confirmación de registro MSNdigital · Código teléfono ${phoneCode}`,
      body: `Hola ${created.fullName}, confirma tu número ${created.phone} con el código ${phoneCode} para activar tu chat en línea wwsmobile y acceso 2F/AI en ChaTLD SAI.`,
      category: 'bienvenida',
      read: false,
      createdAtIso: nowIso,
    });

    const {password: _pw, ...publicAccount} = created;
    res.json({
      ok: true,
      account: publicAccount,
      phoneCodeHint: phoneCode,
      mails: msnMails,
      message: `Cuenta ${created.email} creada. Confirma tu teléfono ${created.phone} para activar wwsmobile.`,
    });
  });

  app.post('/api/msn/confirm-phone', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {email?: string; code?: string};
    const email = normalizeMsnEmail(String(body.email ?? ''));
    const code = String(body.code ?? '').trim();

    const account = msnAccounts.find((a) => a.email === email);
    if (!account) {
      res.status(404).json({ok: false, error: 'Cuenta @msndigital.com no encontrada.'});
      return;
    }
    const pending = pendingPhoneCodes.get(email);
    if (!isValidSixDigitCode(code) || (pending && pending.code !== code)) {
      res.status(400).json({ok: false, error: 'El código de confirmación telefónica de 6 dígitos no coincide.'});
      return;
    }

    account.phoneVerified = true;
    pendingPhoneCodes.delete(email);

    const nowIso = new Date().toISOString();
    const sxThread = wwsmobileThreads.find((t) => t.id === 'wws-sxcaner');
    if (sxThread) {
      sxThread.messages.push({
        id: `wws-act-${Date.now().toString(36)}`,
        sender: 'contact',
        senderName: 'IA Compañera SXcaner',
        text: `¡Número ${account.phone} confirmado para ${account.fullName}! Tu línea wwsmobile ya está activa y conectada con ${account.email} y Sistemobile.`,
        timestampIso: nowIso,
        readStatus: 'read',
      });
    }

    const {password: _pw, ...publicAccount} = account;
    res.json({
      ok: true,
      account: publicAccount,
      threads: wwsmobileThreads,
      message: `Teléfono ${account.phone} confirmado. Chat wwsmobile habilitado.`,
    });
  });

  app.post('/api/msn/login', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {email?: string; password?: string};
    const email = normalizeMsnEmail(String(body.email ?? ''));
    const password = String(body.password ?? '');

    const account = msnAccounts.find((a) => a.email === email);
    if (!account || account.password !== password) {
      res.status(401).json({
        ok: false,
        error: 'Correo @msndigital.com o contraseña incorrectos. Regístrate primero si aún no tienes cuenta.',
      });
      return;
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
    activeTwoFactorChallenges.set(challenge.challengeId, challenge);

    msnMails.unshift({
      id: `mail-2fai-${Date.now().toString(36)}`,
      from: 'sxcaner-2fai@msndigital.com',
      to: account.email,
      subject: `Tu código 2F/AI es ${code} (recibido por SXcaner IA)`,
      body: `Tu IA compañera SXcaner recibió el código de verificación 2F/AI de 6 dígitos: ${code}. No se usó SMS. Úsalo para entrar a ChaTLD SAI, wwsmobile y Sistemobile.`,
      category: '2f-ai',
      read: false,
      createdAtIso: nowIso,
    });

    const sxThread = wwsmobileThreads.find((t) => t.id === 'wws-sxcaner');
    if (sxThread) {
      sxThread.messages.push({
        id: `wws-2fai-${Date.now().toString(36)}`,
        sender: 'contact',
        senderName: 'IA Compañera SXcaner',
        text: `Código 2F/AI recibido para ${account.email}: ${code}. Ingrésalo en acceso para entrar sin SMS.`,
        timestampIso: nowIso,
        readStatus: 'read',
      });
    }

    res.json({
      ok: true,
      challenge,
      mails: msnMails,
      threads: wwsmobileThreads,
      message: 'Código 2F/AI de 6 dígitos enviado a tu IA compañera SXcaner y a MSNdigital.',
    });
  });

  app.post('/api/msn/verify-2fa', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {challengeId?: string; code?: string; email?: string};
    const challengeId = String(body.challengeId ?? '');
    const code = String(body.code ?? '').trim();

    const challenge = activeTwoFactorChallenges.get(challengeId);
    if (!challenge) {
      res.status(404).json({ok: false, error: 'Sesión 2F/AI expirada. Solicita un nuevo código.'});
      return;
    }
    if (challenge.code !== code) {
      res.status(400).json({ok: false, error: 'Código 2F/AI incorrecto. Revisa el código de tu IA compañera.'});
      return;
    }

    challenge.verified = true;
    const account = msnAccounts.find((a) => a.email === challenge.email);
    if (!account) {
      res.status(404).json({ok: false, error: 'Cuenta MSNdigital no encontrada.'});
      return;
    }
    account.phoneVerified = true;
    const {password: _pw, ...publicAccount} = account;
    res.json({
      ok: true,
      account: publicAccount,
      message: `Acceso 2F/AI verificado para ${publicAccount.email}.`,
    });
  });

  app.get('/api/msn/mail', (_req: Request, res: Response) => {
    res.json({ok: true, mails: msnMails});
  });

  app.post('/api/msn/mail', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      from?: string;
      to?: string;
      subject?: string;
      body?: string;
    };
    const to = normalizeMsnEmail(String(body.to ?? ''));
    const subject = String(body.subject ?? '').trim();
    const content = String(body.body ?? '').trim();
    if (!to || !subject || !content) {
      res.status(400).json({ok: false, error: 'Completa destinatario @msndigital.com, asunto y mensaje.'});
      return;
    }
    const mail: MsnMailMessage = {
      id: `mail-${Date.now().toString(36)}`,
      from: String(body.from || 'henry@msndigital.com'),
      to,
      subject: subject.slice(0, 140),
      body: content.slice(0, 1500),
      category: 'general',
      read: false,
      createdAtIso: new Date().toISOString(),
    };
    msnMails.unshift(mail);
    res.json({ok: true, mail, mails: msnMails});
  });

  // --- wwsmobile (WhatsApp-style online chat) ---
  app.get('/api/wwsmobile/threads', (_req: Request, res: Response) => {
    res.json({ok: true, threads: wwsmobileThreads});
  });

  app.post('/api/wwsmobile/message', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      threadId?: string;
      text?: string;
      senderName?: string;
    };
    const threadId = String(body.threadId ?? '');
    const text = String(body.text ?? '').trim();
    if (!threadId || !text) {
      res.status(400).json({ok: false, error: 'Escribe un mensaje válido para wwsmobile.'});
      return;
    }
    const thread = wwsmobileThreads.find((t) => t.id === threadId);
    if (!thread) {
      res.status(404).json({ok: false, error: 'Hilo de wwsmobile no encontrado.'});
      return;
    }
    const nowIso = new Date().toISOString();
    thread.messages.push({
      id: `wws-u-${Date.now().toString(36)}`,
      sender: 'me',
      senderName: String(body.senderName || 'Usuario MSNdigital'),
      text: text.slice(0, 1200),
      timestampIso: nowIso,
      readStatus: 'read',
    });

    if (thread.id === 'wws-sxcaner' || thread.id === 'wws-sistemobile') {
      const reply =
        thread.id === 'wws-sxcaner'
          ? `Recibido en wwsmobile por SXcaner: "${text.slice(0, 80)}". Estoy sincronizada con MSNdigital y SXcore LaB.`
          : `Sistemobile Central indexó tu consulta "${text.slice(0, 80)}" y enlazó resultados en Librería Digital y Nodos.`;
      thread.messages.push({
        id: `wws-ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        sender: 'contact',
        senderName: thread.contactName,
        text: reply,
        timestampIso: new Date().toISOString(),
        readStatus: 'read',
      });
    }

    res.json({ok: true, thread, threads: wwsmobileThreads});
  });

  // --- Sistemobile Central Search + SXcaner / SXcore LaB ---
  app.post('/api/sistemobile/search', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      query?: string;
      channels?: Array<{id: string; title: string; slug: string; description: string}>;
    };
    const queryText = String(body.query ?? '').trim();
    const results = searchSistemobileEcosystem({
      query: queryText,
      threads: wwsmobileThreads,
      mails: msnMails,
      books: SEED_LIBRARY_BOOKS,
      channels: Array.isArray(body.channels) ? body.channels : [],
      nodes: nodeRegistry,
    });

    let aiInsight =
      results.length > 0
        ? `Sistemobile encontró ${results.length} ${results.length === 1 ? 'coincidencia activa' : 'coincidencias activas'} en wwsmobile, MSNdigital, Librería Digital y SXcore LaB.`
        : `Sistemobile revisó todo el ecosistema para "${queryText}". Prueba consultar al superagente SXcaner o filtrar por tema.`;

    const apiKey = getApiKey();
    if (apiKey && queryText.length >= 2) {
      try {
        const ai = createStandardClient();
        const topSummary = results
          .slice(0, 4)
          .map((r) => `[${r.source}] ${r.title}: ${r.snippet}`)
          .join('\n');
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Consulta del usuario en Sistemobile: "${queryText}"\nResultados del índice:\n${topSummary || 'Sin coincidencias directas.'}`,
          config: {
            systemInstruction:
              'Eres Sistemobile AI conectado a SXcore LaB, MSNdigital y wwsmobile. Responde en español en máximo 2 frases claras explicando dónde encontró la información o cómo proceder.',
            thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          },
        });
        if (response.text?.trim()) {
          aiInsight = response.text.trim();
        }
      } catch {
        // Keep deterministic Sistemobile index insight on demo/offline fallback
      }
    }

    res.json({
      ok: true,
      query: queryText,
      results,
      aiInsight,
    });
  });

  app.post('/api/sxcaner/chat', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      prompt?: string;
      userEmail?: string;
      userName?: string;
      hour?: number;
    };
    const prompt = String(body.prompt ?? '').trim();
    if (!prompt) {
      res.status(400).json({ok: false, error: 'Escribe una consulta para SXcaner.'});
      return;
    }

    const greeting = getTimeBasedAiGreeting(body.hour, body.userName);
    const latest2fa = Array.from(activeTwoFactorChallenges.values()).pop();
    const apiKey = getApiKey();

    if (apiKey) {
      try {
        const ai = createStandardClient();
        const context = [
          `Saludo horario: ${greeting.salutation}`,
          `Usuario MSNdigital: ${body.userEmail || 'Modo Demo Local'}`,
          `Nodos activos: ${nodeRegistry.map((n) => `${n.name}(${n.status})`).join(', ')}`,
          `Hilos wwsmobile: ${wwsmobileThreads.map((t) => t.contactName).join(', ')}`,
          latest2fa ? `Último código 2F/AI activo para ${latest2fa.email}: ${latest2fa.code}` : 'Sin reto 2F/AI pendiente',
        ].join('\n');
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `${context}\n\nPregunta del usuario: ${prompt}`,
          config: {
            systemInstruction:
              'Eres SXcaner, el superagente AI de ChaTLD SAI y SXcore LaB conectado a Sistemobile, MSNdigital (@msndigital.com) y wwsmobile. Responde siempre en español claro, útil y conciso (máximo 90 palabras).',
            thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          },
        });
        if (response.text?.trim()) {
          res.json({ok: true, mode: 'gemini-4-hydrogen', reply: response.text.trim()});
          return;
        }
      } catch {
        // Fall through to local deterministic ecosystem answer
      }
    }

    const lower = prompt.toLowerCase();
    let reply = `${greeting.salutation}. Soy SXcaner (SXcore LaB) en modo local/demo. Puedo ayudarte con acceso 2F/AI en MSNdigital, mensajes en wwsmobile, búsquedas en Sistemobile, libros técnicos y compilación TDLib JSONJava.`;
    if (lower.includes('2f') || lower.includes('código') || lower.includes('codigo')) {
      reply = latest2fa
        ? `Tu código 2F/AI actual para ${latest2fa.email} es ${latest2fa.code} (recibido directamente por SXcaner sin SMS y respaldado en MSNdigital).`
        : 'Inicia sesión con tu correo @msndigital.com en la pantalla de acceso para que yo reciba al instante tu código 2F/AI de 6 dígitos.';
    } else if (lower.includes('nodo') || lower.includes('tdlib') || lower.includes('build')) {
      reply = `Hay ${nodeRegistry.length} nodos monitoreados vía POST /api y el TDLib Builder está configurado con JSONJava, c++_shared, OpenSSL 1.1.1 y API 24.`;
    } else if (lower.includes('wws') || lower.includes('whatsapp') || lower.includes('sistemobile')) {
      reply =
        'wwsmobile ya está enlazado con tus hilos en línea y Sistemobile indexa contactos, correos @msndigital.com y la Librería Digital al instante.';
    }
    res.json({ok: true, mode: 'local-demo', reply});
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`ChaTLDigital ★ listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
