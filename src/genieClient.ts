import * as THREE from 'three';
import {GoogleGenAI} from '@google/genai';

export type GenieMoveKey =
  | 'key_w'
  | 'key_a'
  | 'key_s'
  | 'key_d'
  | 'arrow_up'
  | 'arrow_down'
  | 'arrow_left'
  | 'arrow_right';

export interface GenieWorldPreset {
  id: string;
  label: string;
  prompt: string;
  steerActions: Array<{keyHint: string; label: string; steerPrompt: string}>;
}

export const GENIE_WORLD_PRESETS: GenieWorldPreset[] = [
  {
    id: 'foundry',
    label: 'Fundición de Silicio Android',
    prompt:
      'First-person continuous POV gliding forward along a raised glass catwalk inside an illuminated semiconductor cleanroom and Android NDK compilation bay. Overhead gantry arms assemble glowing silicon wafers while pressurized air valves hiss softly and metallic magnetic deck plates click underfoot.',
    steerActions: [
      {
        keyHint: 'E',
        label: 'Inspeccionar núcleo de oblea',
        steerPrompt:
          'Steer toward the central illuminated silicon wafer core with sparkling blue coolant conduits opening.',
      },
      {
        keyHint: 'Q',
        label: 'Revisar bastidor NDK',
        steerPrompt:
          'Turn gently toward the towering robotic compilation racks assembling glowing circuit modules.',
      },
      {
        keyHint: 'R',
        label: 'Sobrecarga de reloj',
        steerPrompt:
          'Illuminate the foundry floor conduits in crisp electric cyan as robotic arms accelerate.',
      },
      {
        keyHint: 'Espacio',
        label: 'Liberar niebla refrigerante',
        steerPrompt:
          'Trigger crisp pneumatic coolant mist vents along the glass walkway edges with subtle hissing foley.',
      },
    ],
  },
  {
    id: 'openssl',
    label: 'Bóveda Criptográfica OpenSSL',
    prompt:
      'First-person continuous POV drifting forward inside an obsidian cryptographic server vault where suspended brass and frosted-glass cipher rings rotate smoothly in midair. Crisp mechanical latch clicks, pneumatic seal releases, and subtle glass chimes sound on each forward glide.',
    steerActions: [
      {
        keyHint: 'E',
        label: 'Girar anillos de cifrado',
        steerPrompt:
          'Align the concentric brass and glass cipher rings directly ahead as mechanical latches click into place.',
      },
      {
        keyHint: 'Q',
        label: 'Abrir compuerta Estática/Compartida',
        steerPrompt:
          'Part the heavy crystalline vault doors ahead to reveal mirrored cryptographic corridors.',
      },
      {
        keyHint: 'R',
        label: 'Verificar suma SHA',
        steerPrompt:
          'Sweep emerald verification beams across the floating obsidian server monoliths.',
      },
      {
        keyHint: 'Espacio',
        label: 'Pulsar intercambio de llaves',
        steerPrompt:
          'Send a bright golden pulse of light racing along the floor rails into the central cipher core.',
      },
    ],
  },
  {
    id: 'dockyard',
    label: 'Astillero de Compilación Docker',
    prompt:
      'First-person continuous POV moving along a rain-slicked industrial container harbor at dusk where towering steel shipping containers stamped with Android ABI markings glide on overhead gantry cranes. Crisp footsteps on wet steel grating, crane cable clanks, and hydraulic releases resonate cleanly.',
    steerActions: [
      {
        keyHint: 'E',
        label: 'Izar contenedor ARM64',
        steerPrompt:
          'Raise the massive cobalt container directly ahead using the overhead steel gantry crane.',
      },
      {
        keyHint: 'Q',
        label: 'Escanear bahía del puerto',
        steerPrompt:
          'Look across the illuminated container stacks as floodlights sweep through light harbor mist.',
      },
      {
        keyHint: 'R',
        label: 'Desplegar tdlib.zip',
        steerPrompt:
          'Open the sealed steel loading bay doors ahead revealing bright amber cargo beacons.',
      },
      {
        keyHint: 'Espacio',
        label: 'Activar sirena de grúa',
        steerPrompt:
          'Flash amber gantry strobe beacons and release pneumatic brake steam along the steel pier.',
      },
    ],
  },
];

export type GenieConnectionState = 'idle' | 'connecting' | 'live' | 'error';

export interface GenieStatusSnapshot {
  state: GenieConnectionState;
  remainingSeconds: number;
  message: string;
}

const SESSION_DURATION_SECONDS = 120;

export class GenieWorldClient {
  readonly videoElement: HTMLVideoElement;
  readonly texture: THREE.VideoTexture;

  private session: Awaited<ReturnType<GoogleGenAI['interactions']['connect']>> | null = null;
  private state: GenieConnectionState = 'idle';
  private remainingSeconds = SESSION_DURATION_SECONDS;
  private message = 'En espera — Lanza Genie 4 para abrir el portal WebRTC';
  private countdownTimer: number | null = null;
  private cooldownUntil = 0;
  private stopping = false;
  private onStatusChange?: (snapshot: GenieStatusSnapshot) => void;

  constructor(onStatusChange?: (snapshot: GenieStatusSnapshot) => void) {
    this.onStatusChange = onStatusChange;

    this.videoElement = document.createElement('video');
    this.videoElement.playsInline = true;
    this.videoElement.autoplay = true;
    this.videoElement.crossOrigin = 'anonymous';
    this.videoElement.style.display = 'none';
    document.body.appendChild(this.videoElement);

    this.texture = new THREE.VideoTexture(this.videoElement);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = false;

    window.addEventListener('beforeunload', this.handleBeforeUnload);
  }

  private handleBeforeUnload = () => {
    if (this.session) {
      void this.session.complete().catch(() => {
        this.session?.detach();
      });
    }
  };

  getSnapshot(): GenieStatusSnapshot {
    return {
      state: this.state,
      remainingSeconds: this.remainingSeconds,
      message: this.message,
    };
  }

  private emit(state: GenieConnectionState, message: string, remaining = this.remainingSeconds) {
    this.state = state;
    this.message = message;
    this.remainingSeconds = remaining;
    this.onStatusChange?.(this.getSnapshot());
  }

  async start(worldPrompt: string): Promise<void> {
    if (this.state === 'connecting' || this.state === 'live') {
      await this.stop();
    }

    this.stopping = false;
    this.emit('connecting', 'Generando token efímero de Genie 4…', SESSION_DURATION_SECONDS);

    try {
      const resp = await fetch('/api/genie/session', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
      });
      const payload = (await resp.json()) as {
        interactionId?: string;
        authToken?: string;
        error?: string;
      };
      if (!resp.ok || !payload.interactionId || !payload.authToken) {
        throw new Error(payload.error || 'Could not mint Genie 4 session token.');
      }

      this.emit('connecting', 'Negociando transmisión WebRTC con Genie 4…');

      const clientAi = new GoogleGenAI({
        apiKey: payload.authToken,
        apiVersion: 'v1beta',
      });

      const session = await clientAi.interactions.connect(payload.interactionId, {
        transport: 'webrtc',
      });
      this.session = session;
      session.transport.setVideoElement(this.videoElement);

      void this.drainEvents(session);

      await session.send({
        event_type: 'world_setup',
        world_prompt: {text: worldPrompt},
      });

      this.videoElement.muted = false;
      void this.videoElement.play().catch(() => {
        // Fallback if autoplay policy blocks unmuted playback; keep video running muted
        this.videoElement.muted = true;
        void this.videoElement.play().catch(() => {});
      });

      this.startCountdown();
      this.emit('live', 'Mundo WebRTC en vivo activo (WASD / Flechas)', SESSION_DURATION_SECONDS);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await this.cleanupSession();
      this.emit('error', msg, SESSION_DURATION_SECONDS);
    }
  }

  private async drainEvents(
    session: NonNullable<GenieWorldClient['session']>
  ): Promise<void> {
    try {
      for await (const event of session.receive()) {
        if (event.event_type === 'error') {
          const errMsg = event.error?.message ?? 'Genie 4 session error.';
          this.emit('error', errMsg);
        } else if (event.event_type === 'interaction.completed') {
          if (!this.stopping) {
            await this.cleanupSession();
            this.emit('idle', 'Sesión finalizada (límite de 120s alcanzado).', 0);
          }
          break;
        }
      }
    } catch (err) {
      if (!this.stopping) {
        const msg = err instanceof Error ? err.message : String(err);
        this.emit('error', msg);
      }
    }
  }

  private startCountdown() {
    this.stopCountdown();
    this.remainingSeconds = SESSION_DURATION_SECONDS;
    this.countdownTimer = window.setInterval(() => {
      if (this.state !== 'live') return;
      this.remainingSeconds = Math.max(0, this.remainingSeconds - 1);
      this.onStatusChange?.(this.getSnapshot());
      if (this.remainingSeconds === 0) {
        void this.stop();
      }
    }, 1000);
  }

  private stopCountdown() {
    if (this.countdownTimer !== null) {
      window.clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  }

  async sendKey(action: 'key_down' | 'key_up', input: GenieMoveKey): Promise<void> {
    if (!this.session || this.state !== 'live') return;
    try {
      await this.session.send({event_type: 'user_action', action, input});
    } catch {
      // Ignore transient key send errors during teardown
    }
  }

  async steerWorld(text: string): Promise<boolean> {
    if (!this.session || this.state !== 'live') return false;
    if (Date.now() < this.cooldownUntil) return false;
    this.cooldownUntil = Date.now() + 2000;
    this.emit('live', `Dirigiendo mundo: ${text.slice(0, 48)}…`);
    for (let i = 0; i < 10; i++) {
      if (!this.session || this.state !== 'live') break;
      try {
        await this.session.send(text);
      } catch {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    return true;
  }

  async stop(): Promise<void> {
    if (!this.session && this.state === 'idle') return;
    this.stopping = true;
    await this.cleanupSession();
    this.emit('idle', 'Sesión de Genie 4 detenida.', SESSION_DURATION_SECONDS);
  }

  private async cleanupSession(): Promise<void> {
    this.stopCountdown();
    const active = this.session;
    this.session = null;
    if (active) {
      try {
        await active.complete();
      } catch {
        active.detach();
      }
    }
  }

  dispose(): void {
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
    void this.stop();
    this.texture.dispose();
    this.videoElement.remove();
  }
}
