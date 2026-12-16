import {
  GENIE_WORLD_PRESETS,
  type GenieMoveKey,
  type GenieStatusSnapshot,
  type GenieWorldClient,
} from './genieClient.ts';
import {
  type TdlibBuildConfig,
  generateBuildCommands,
} from './tdlibConfig.ts';

export interface DesktopHudCallbacks {
  onPresetSelect: (index: number) => void;
  onSimulateBuild: () => void;
}

export class DesktopHud {
  private root: HTMLDivElement;
  private collapsed = false;
  private dockBody!: HTMLDivElement;
  private collapseBtn!: HTMLButtonElement;
  private commandPre!: HTMLPreElement;
  private copyBtn!: HTMLButtonElement;
  private genieBtn!: HTMLButtonElement;
  private presetSelect!: HTMLSelectElement;
  private statusLine!: HTMLDivElement;
  private timerBadge!: HTMLSpanElement;
  private videoPreview!: HTMLVideoElement;
  private videoContainer!: HTMLDivElement;
  private steerRow!: HTMLDivElement;

  private genieClient: GenieWorldClient;
  private callbacks: DesktopHudCallbacks;
  private activePresetIdx = 0;

  constructor(
    initialConfig: TdlibBuildConfig,
    genieClient: GenieWorldClient,
    callbacks: DesktopHudCallbacks
  ) {
    this.genieClient = genieClient;
    this.callbacks = callbacks;

    this.root = document.createElement('div');
    this.root.id = 'tdlib-desktop-hud';
    this.buildDom(initialConfig);
    document.body.appendChild(this.root);
    this.updateStatus(this.genieClient.getSnapshot());
  }

  private buildDom(initialConfig: TdlibBuildConfig) {
    this.collapseBtn = document.createElement('button');
    this.collapseBtn.type = 'button';
    this.collapseBtn.className = 'hud-collapse-btn';
    this.collapseBtn.textContent = '▾ Ocultar controles';
    this.collapseBtn.addEventListener('click', () => this.toggleCollapse());

    this.dockBody = document.createElement('div');
    this.dockBody.className = 'hud-dock-body';

    // Left section: TDLib command preview + copy + simulate
    const cmdSection = document.createElement('div');
    cmdSection.className = 'hud-section hud-section-cmd';

    const cmdHeader = document.createElement('div');
    cmdHeader.className = 'hud-row-between';

    const cmdTitle = document.createElement('span');
    cmdTitle.className = 'hud-label';
    cmdTitle.textContent = 'Script TDLib Android';

    const cmdActions = document.createElement('div');
    cmdActions.className = 'hud-btn-group';

    const simBtn = document.createElement('button');
    simBtn.type = 'button';
    simBtn.className = 'hud-btn hud-btn-secondary';
    simBtn.textContent = 'Ejecutar pipeline';
    simBtn.addEventListener('click', () => this.callbacks.onSimulateBuild());

    this.copyBtn = document.createElement('button');
    this.copyBtn.type = 'button';
    this.copyBtn.className = 'hud-btn hud-btn-secondary';
    this.copyBtn.textContent = 'Copiar';
    this.copyBtn.addEventListener('click', () => void this.copyCommand());

    cmdActions.append(simBtn, this.copyBtn);
    cmdHeader.append(cmdTitle, cmdActions);

    this.commandPre = document.createElement('pre');
    this.commandPre.className = 'hud-code';
    this.commandPre.textContent = generateBuildCommands(initialConfig);

    cmdSection.append(cmdHeader, this.commandPre);

    // Right section: Genie 4 Playable World controls + WebRTC video mirror
    const genieSection = document.createElement('div');
    genieSection.className = 'hud-section hud-section-genie';

    const genieHeader = document.createElement('div');
    genieHeader.className = 'hud-row-between';

    const genieTitleWrap = document.createElement('div');
    genieTitleWrap.className = 'hud-title-wrap';
    const genieTitle = document.createElement('span');
    genieTitle.className = 'hud-label';
    genieTitle.textContent = 'Mundo Genie 4';
    this.timerBadge = document.createElement('span');
    this.timerBadge.className = 'hud-badge';
    this.timerBadge.textContent = '120s';
    genieTitleWrap.append(genieTitle, this.timerBadge);

    this.presetSelect = document.createElement('select');
    this.presetSelect.className = 'hud-select';
    GENIE_WORLD_PRESETS.forEach((p, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = p.label;
      this.presetSelect.appendChild(opt);
    });
    this.presetSelect.addEventListener('change', () => {
      this.activePresetIdx = Number(this.presetSelect.value) || 0;
      this.callbacks.onPresetSelect(this.activePresetIdx);
      this.renderSteerButtons();
    });

    this.genieBtn = document.createElement('button');
    this.genieBtn.type = 'button';
    this.genieBtn.className = 'hud-btn hud-btn-primary';
    this.genieBtn.textContent = 'Lanzar Genie 4';
    this.genieBtn.addEventListener('click', () => void this.toggleGenie());

    genieHeader.append(genieTitleWrap, this.presetSelect, this.genieBtn);

    this.statusLine = document.createElement('div');
    this.statusLine.className = 'hud-status';

    this.steerRow = document.createElement('div');
    this.steerRow.className = 'hud-steer-row';
    this.renderSteerButtons();

    // Compact live mirror + D-pad for pointer-only steering
    this.videoContainer = document.createElement('div');
    this.videoContainer.className = 'hud-video-wrap';
    this.videoContainer.style.display = 'none';

    this.videoPreview = document.createElement('video');
    this.videoPreview.className = 'hud-video';
    this.videoPreview.playsInline = true;
    this.videoPreview.autoplay = true;
    this.videoPreview.muted = true;

    const dpad = document.createElement('div');
    dpad.className = 'hud-dpad';
    const dpadKeys: Array<{label: string; key: GenieMoveKey}> = [
      {label: '↑ W', key: 'key_w'},
      {label: '← A', key: 'key_a'},
      {label: '↓ S', key: 'key_s'},
      {label: '→ D', key: 'key_d'},
    ];
    for (const item of dpadKeys) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'hud-dpad-btn';
      b.textContent = item.label;
      b.addEventListener('pointerdown', () => void this.genieClient.sendKey('key_down', item.key));
      b.addEventListener('pointerup', () => void this.genieClient.sendKey('key_up', item.key));
      b.addEventListener('pointerleave', () => void this.genieClient.sendKey('key_up', item.key));
      dpad.appendChild(b);
    }

    this.videoContainer.append(this.videoPreview, dpad);
    genieSection.append(genieHeader, this.statusLine, this.steerRow, this.videoContainer);

    this.dockBody.append(cmdSection, genieSection);
    this.root.append(this.collapseBtn, this.dockBody);
  }

  private renderSteerButtons() {
    this.steerRow.replaceChildren();
    const preset = GENIE_WORLD_PRESETS[this.activePresetIdx];
    const isLive = this.genieClient.getSnapshot().state === 'live';

    preset.steerActions.forEach((act) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hud-btn hud-btn-steer';
      btn.disabled = !isLive;
      btn.textContent = `[${act.keyHint}] ${act.label}`;
      btn.addEventListener('click', () => {
        void this.genieClient.steerWorld(act.steerPrompt);
      });
      this.steerRow.appendChild(btn);
    });
  }

  private toggleCollapse() {
    this.collapsed = !this.collapsed;
    this.dockBody.style.display = this.collapsed ? 'none' : 'grid';
    this.collapseBtn.textContent = this.collapsed ? '▴ Mostrar controles' : '▾ Ocultar controles';
  }

  updateConfig(config: TdlibBuildConfig) {
    this.commandPre.textContent = generateBuildCommands(config);
  }

  setPresetIndex(index: number) {
    this.activePresetIdx = index;
    this.presetSelect.value = String(index);
    this.renderSteerButtons();
  }

  updateStatus(snapshot: GenieStatusSnapshot) {
    const isLive = snapshot.state === 'live';
    const isConnecting = snapshot.state === 'connecting';

    this.timerBadge.textContent = `${snapshot.remainingSeconds}s`;
    this.timerBadge.dataset.state = snapshot.state;

    this.statusLine.textContent = snapshot.message;
    this.statusLine.dataset.state = snapshot.state;

    this.genieBtn.disabled = isConnecting;
    this.genieBtn.textContent = isLive
      ? 'Detener Genie 4'
      : isConnecting
        ? 'Conectando…'
        : 'Lanzar Genie 4';

    if (isLive && this.genieClient.videoElement.srcObject) {
      if (this.videoPreview.srcObject !== this.genieClient.videoElement.srcObject) {
        this.videoPreview.srcObject = this.genieClient.videoElement.srcObject;
        void this.videoPreview.play().catch(() => {});
      }
      this.videoContainer.style.display = 'flex';
    } else if (!isLive) {
      this.videoPreview.srcObject = null;
      this.videoContainer.style.display = 'none';
    }

    Array.from(this.steerRow.querySelectorAll('button')).forEach((b) => {
      b.disabled = !isLive;
    });
  }

  private async toggleGenie() {
    const snap = this.genieClient.getSnapshot();
    if (snap.state === 'live' || snap.state === 'connecting') {
      await this.genieClient.stop();
    } else {
      const preset = GENIE_WORLD_PRESETS[this.activePresetIdx];
      await this.genieClient.start(preset.prompt);
    }
  }

  private async copyCommand() {
    try {
      await navigator.clipboard.writeText(this.commandPre.textContent ?? '');
      this.copyBtn.textContent = '¡Copiado!';
      setTimeout(() => {
        this.copyBtn.textContent = 'Copiar';
      }, 1500);
    } catch {
      this.copyBtn.textContent = 'Error';
      setTimeout(() => {
        this.copyBtn.textContent = 'Copiar';
      }, 1500);
    }
  }

  dispose() {
    this.root.remove();
  }
}
