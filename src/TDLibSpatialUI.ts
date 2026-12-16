import * as xb from 'xrblocks';
import {
  type AbiName,
  type AndroidStl,
  type OpenSslVersion,
  PIPELINE_STAGES,
  type PipelineStageId,
  type TdlibBuildConfig,
  type TdlibInterface,
  generateBuildCommands,
  getArtifactSummary,
} from './tdlibConfig.ts';
import {
  GENIE_WORLD_PRESETS,
  type GenieStatusSnapshot,
  type GenieWorldClient,
} from './genieClient.ts';

const INTERFACES: TdlibInterface[] = ['Java', 'JSON', 'JSONJava'];
const SSL_VERSIONS: OpenSslVersion[] = ['1.1.1', '3.0', '3.3'];

export interface SpatialUIHandlers {
  onConfigChanged: (config: TdlibBuildConfig) => void;
  onSimulateBuild: () => void;
  onPresetChanged: (presetIndex: number) => void;
}

export class TDLibSpatialUI extends xb.Script {
  private config: TdlibBuildConfig;
  private genieClient: GenieWorldClient;
  private handlers: SpatialUIHandlers;

  private presetIndex = 0;
  private selectedStageId: PipelineStageId = 'tdlib';
  private analyzing = false;

  // Config card controls
  private ifaceButton!: xb.UIButton;
  private sslVerButton!: xb.UIButton;
  private stlToggle!: xb.UIToggle;
  private sharedSslToggle!: xb.UIToggle;
  private dockerToggle!: xb.UIToggle;
  private skipSdkToggle!: xb.UIToggle;
  private apiValueText!: xb.UIText;
  private apiSlider!: xb.UISlider;
  private arm64Toggle!: xb.UIToggle;
  private arm32Toggle!: xb.UIToggle;
  private x86_64Toggle!: xb.UIToggle;

  // Command & Artifact inspector card controls
  private stageTitleText!: xb.UIText;
  private stageDescText!: xb.UIText;
  private commandText!: xb.UIText;
  private artifactText!: xb.UIText;
  private statusText!: xb.UIText;
  private simulateButton!: xb.UIButton;
  private analyzeButton!: xb.UIButton;

  // Genie 4 card controls
  private presetTitleText!: xb.UIText;
  private genieStatusText!: xb.UIText;
  private genieTimerText!: xb.UIText;
  private launchGenieButton!: xb.UIButton;
  private steerButtons: xb.UIButton[] = [];

  constructor(
    initialConfig: TdlibBuildConfig,
    genieClient: GenieWorldClient,
    handlers: SpatialUIHandlers
  ) {
    super();
    this.config = structuredClone(initialConfig);
    this.genieClient = genieClient;
    this.handlers = handlers;
  }

  init() {
    const configCard = this.buildConfigCard();
    configCard.position.set(-0.78, 1.38, -1.16);
    configCard.rotation.y = 0.25;

    const commandCard = this.buildCommandCard();
    commandCard.position.set(0, 0.72, -1.14);

    const genieCard = this.buildGenieCard();
    genieCard.position.set(0.78, 1.38, -1.16);
    genieCard.rotation.y = -0.25;

    this.add(configCard, commandCard, genieCard);
    this.refreshCommandUI();
    this.refreshGenieUI(this.genieClient.getSnapshot());
  }

  private createToggleRow(label: string, checked: boolean, onChange: (v: boolean) => void) {
    const toggle = new xb.UIToggle({
      ariaLabel: label,
      checked,
      onChange,
    });
    const row = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
      },
      children: [
        new xb.UIText({
          text: label,
          style: {fontSize: 15, color: '#e2e8f0'},
        }),
        toggle,
      ],
    });
    return {row, toggle};
  }

  private buildConfigCard(): xb.UICard {
    this.ifaceButton = new xb.UIButton({
      label: `Interfaz: ${this.config.tdlibInterface}`,
      icon: 'code',
      style: {width: '100%'},
      onClick: () => {
        const nextIdx = (INTERFACES.indexOf(this.config.tdlibInterface) + 1) % INTERFACES.length;
        this.config.tdlibInterface = INTERFACES[nextIdx];
        this.ifaceButton.label = `Interfaz: ${this.config.tdlibInterface}`;
        this.emitConfigChange();
      },
    });

    this.sslVerButton = new xb.UIButton({
      label: `OpenSSL: ${this.config.openSslVersion}`,
      icon: 'lock',
      style: {width: '100%'},
      onClick: () => {
        const nextIdx = (SSL_VERSIONS.indexOf(this.config.openSslVersion) + 1) % SSL_VERSIONS.length;
        this.config.openSslVersion = SSL_VERSIONS[nextIdx];
        this.sslVerButton.label = `OpenSSL: ${this.config.openSslVersion}`;
        this.emitConfigChange();
      },
    });

    const stlRow = this.createToggleRow('C++ STL compartida', this.config.stl === 'c++_shared', (v) => {
      this.config.stl = v ? ('c++_shared' satisfies AndroidStl) : 'c++_static';
      this.emitConfigChange();
    });
    this.stlToggle = stlRow.toggle;

    const sharedSslRow = this.createToggleRow('OpenSSL compartido', this.config.sharedOpenSsl, (v) => {
      this.config.sharedOpenSsl = v;
      this.emitConfigChange();
    });
    this.sharedSslToggle = sharedSslRow.toggle;

    const dockerRow = this.createToggleRow('Compilación Docker', this.config.useDocker, (v) => {
      this.config.useDocker = v;
      this.emitConfigChange();
    });
    this.dockerToggle = dockerRow.toggle;

    const sdkRow = this.createToggleRow('SDK/NDK preinstalado', this.config.skipSdk, (v) => {
      this.config.skipSdk = v;
      this.emitConfigChange();
    });
    this.skipSdkToggle = sdkRow.toggle;

    this.apiValueText = new xb.UIText({
      text: `API ${this.config.minApi}`,
      style: {fontSize: 15, fontWeight: 'bold', color: '#38bdf8'},
    });

    this.apiSlider = new xb.UISlider({
      ariaLabel: 'Nivel mínimo de Android API',
      min: 21,
      max: 34,
      step: 1,
      value: this.config.minApi,
      style: {width: '100%', height: 32},
      onInput: (val) => {
        this.config.minApi = Math.round(val);
        this.apiValueText.text = `API ${this.config.minApi}`;
        this.emitConfigChange();
      },
    });

    const arm64Row = this.createToggleRow('arm64-v8a', this.config.abis['arm64-v8a'], (v) =>
      this.toggleAbi('arm64-v8a', v)
    );
    this.arm64Toggle = arm64Row.toggle;

    const arm32Row = this.createToggleRow('armeabi-v7a', this.config.abis['armeabi-v7a'], (v) =>
      this.toggleAbi('armeabi-v7a', v)
    );
    this.arm32Toggle = arm32Row.toggle;

    const x64Row = this.createToggleRow('x86_64', this.config.abis['x86_64'], (v) =>
      this.toggleAbi('x86_64', v)
    );
    this.x86_64Toggle = x64Row.toggle;

    return new xb.UICard({
      size: {width: 0.48, height: 'auto'},
      manipulation: true,
      edge: true,
      style: {flexDirection: 'column', gap: 10, padding: 16},
      children: [
        new xb.UIText({
          text: 'PARÁMETROS DE COMPILACIÓN TDLIB',
          style: {fontSize: 18, fontWeight: 'bold', textAlign: 'center', color: '#38bdf8'},
        }),
        this.ifaceButton,
        this.sslVerButton,
        stlRow.row,
        sharedSslRow.row,
        dockerRow.row,
        sdkRow.row,
        new xb.UIPanel({
          style: {
            width: '100%',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          },
          children: [
            new xb.UIText({text: 'API mínima de Android', style: {fontSize: 15}}),
            this.apiValueText,
          ],
        }),
        this.apiSlider,
        arm64Row.row,
        arm32Row.row,
        x64Row.row,
      ],
    });
  }

  private buildCommandCard(): xb.UICard {
    this.stageTitleText = new xb.UIText({
      text: 'TDLib Android Pipeline',
      style: {fontSize: 20, fontWeight: 'bold', color: '#f8fafc', textAlign: 'center'},
    });

    this.stageDescText = new xb.UIText({
      text: '',
      style: {fontSize: 14, color: '#cbd5e1', lineHeight: 1.3, textAlign: 'center'},
    });

    this.commandText = new xb.UIText({
      text: '',
      style: {
        width: '100%',
        padding: 12,
        backgroundColor: '#090d16',
        borderRadius: 12,
        fontSize: 13,
        lineHeight: 1.35,
        color: '#38bdf8',
        whiteSpace: 'pre-line',
      },
    });

    this.artifactText = new xb.UIText({
      text: '',
      style: {
        width: '100%',
        fontSize: 13,
        lineHeight: 1.3,
        color: '#94a3b8',
        whiteSpace: 'pre-line',
      },
    });

    this.statusText = new xb.UIText({
      text: 'Toca una estación 3D del pipeline o edita los parámetros.',
      style: {fontSize: 14, color: '#a5b4fc', textAlign: 'center', whiteSpace: 'pre-line'},
    });

    this.simulateButton = new xb.UIButton({
      label: 'Ejecutar pipeline',
      icon: 'play_arrow',
      style: {flexGrow: 1, flexBasis: 0},
      onClick: () => {
        this.statusText.text = 'Simulando pipeline de compilación TDLib Android…';
        this.handlers.onSimulateBuild();
      },
    });

    this.analyzeButton = new xb.UIButton({
      label: 'Auditoría IA',
      icon: 'auto_awesome',
      style: {flexGrow: 1, flexBasis: 0},
      onClick: () => void this.runAiAudit(),
    });

    const copyButton = new xb.UIButton({
      label: 'Copiar',
      icon: 'content_copy',
      style: {flexGrow: 1, flexBasis: 0},
      onClick: () => void this.copyCommand(),
    });

    return new xb.UICard({
      size: {width: 0.72, height: 'auto'},
      manipulation: true,
      edge: true,
      style: {flexDirection: 'column', gap: 10, padding: 16},
      children: [
        this.stageTitleText,
        this.stageDescText,
        this.commandText,
        this.artifactText,
        new xb.UIPanel({
          style: {width: '100%', flexDirection: 'row', gap: 8},
          children: [this.simulateButton, this.analyzeButton, copyButton],
        }),
        this.statusText,
        new xb.UIExitButton(),
      ],
    });
  }

  private buildGenieCard(): xb.UICard {
    this.presetTitleText = new xb.UIText({
      text: GENIE_WORLD_PRESETS[0].label,
      style: {fontSize: 16, fontWeight: 'bold', color: '#f8fafc', textAlign: 'center'},
    });

    const nextPresetButton = new xb.UIButton({
      label: 'Cambiar escenario de mundo',
      icon: 'public',
      style: {width: '100%'},
      onClick: () => {
        this.presetIndex = (this.presetIndex + 1) % GENIE_WORLD_PRESETS.length;
        this.updatePresetDisplay();
        this.handlers.onPresetChanged(this.presetIndex);
      },
    });

    this.launchGenieButton = new xb.UIButton({
      label: 'Lanzar mundo Genie 4',
      icon: 'rocket_launch',
      style: {width: '100%'},
      onClick: () => void this.toggleGenieSession(),
    });

    this.genieTimerText = new xb.UIText({
      text: 'Límite de sesión: 120s',
      style: {fontSize: 14, fontWeight: 'bold', color: '#34d399', textAlign: 'center'},
    });

    this.genieStatusText = new xb.UIText({
      text: 'En espera',
      style: {
        fontSize: 13,
        color: '#cbd5e1',
        textAlign: 'center',
        lineHeight: 1.3,
        whiteSpace: 'pre-line',
      },
    });

    const steerContainer = new xb.UIPanel({
      style: {width: '100%', flexDirection: 'column', gap: 6},
      children: [],
    });

    this.steerButtons = GENIE_WORLD_PRESETS[0].steerActions.map((act, idx) => {
      const btn = new xb.UIButton({
        label: `[${act.keyHint}] ${act.label}`,
        icon: 'explore',
        disabled: true,
        style: {width: '100%'},
        onClick: () => {
          const action = GENIE_WORLD_PRESETS[this.presetIndex].steerActions[idx];
          if (action) void this.genieClient.steerWorld(action.steerPrompt);
        },
      });
      steerContainer.add(btn);
      return btn;
    });

    return new xb.UICard({
      size: {width: 0.48, height: 'auto'},
      manipulation: true,
      edge: true,
      style: {flexDirection: 'column', gap: 10, padding: 16},
      children: [
        new xb.UIText({
          text: 'MUNDO GENIE 4',
          style: {fontSize: 20, fontWeight: 'bold', textAlign: 'center', color: '#34d399'},
        }),
        this.presetTitleText,
        nextPresetButton,
        this.launchGenieButton,
        this.genieTimerText,
        this.genieStatusText,
        new xb.UIText({
          text: 'Dirección de mundo en sesión',
          style: {fontSize: 13, color: '#94a3b8', textAlign: 'center'},
        }),
        steerContainer,
      ],
    });
  }

  private toggleAbi(abi: AbiName, enabled: boolean) {
    this.config.abis[abi] = enabled;
    this.emitConfigChange();
  }

  private emitConfigChange() {
    this.refreshCommandUI();
    this.handlers.onConfigChanged(structuredClone(this.config));
  }

  setConfigFromExternal(nextConfig: TdlibBuildConfig) {
    this.config = structuredClone(nextConfig);
    this.ifaceButton.label = `Interface: ${this.config.tdlibInterface}`;
    this.sslVerButton.label = `OpenSSL: ${this.config.openSslVersion}`;
    this.stlToggle.checked = this.config.stl === 'c++_shared';
    this.sharedSslToggle.checked = this.config.sharedOpenSsl;
    this.dockerToggle.checked = this.config.useDocker;
    this.skipSdkToggle.checked = this.config.skipSdk;
    this.apiSlider.value = this.config.minApi;
    this.apiValueText.text = `API ${this.config.minApi}`;
    this.arm64Toggle.checked = this.config.abis['arm64-v8a'];
    this.arm32Toggle.checked = this.config.abis['armeabi-v7a'];
    this.x86_64Toggle.checked = this.config.abis['x86_64'];
    this.refreshCommandUI();
  }

  setSelectedStage(stageId: PipelineStageId) {
    this.selectedStageId = stageId;
    this.refreshCommandUI();
  }

  setSimulationFeedback(stageId: PipelineStageId, progress: number, done: boolean) {
    this.selectedStageId = stageId;
    this.refreshCommandUI();
    this.statusText.text = done
      ? 'Build simulation complete: tdlib/tdlib.zip & tdlib-debug.zip ready.'
      : `Building ${stageId.toUpperCase()} (${Math.round(progress * 100)}%)…`;
  }

  private refreshCommandUI() {
    const stage =
      PIPELINE_STAGES.find((s) => s.id === this.selectedStageId) ?? PIPELINE_STAGES[3];
    this.stageTitleText.text = stage.title;
    this.stageDescText.text = stage.details;

    this.commandText.text = generateBuildCommands(this.config);

    const summary = getArtifactSummary(this.config);
    const notesLine = summary.notes.length ? `\nNote: ${summary.notes[0]}` : '';
    this.artifactText.text = `Outputs (~${summary.estimatedMb} MB): ${summary.outputs.join(' • ')}${notesLine}`;
  }

  private updatePresetDisplay() {
    const preset = GENIE_WORLD_PRESETS[this.presetIndex];
    this.presetTitleText.text = preset.label;
    preset.steerActions.forEach((act, idx) => {
      if (this.steerButtons[idx]) {
        this.steerButtons[idx].label = `[${act.keyHint}] ${act.label}`;
      }
    });
  }

  getActivePresetIndex(): number {
    return this.presetIndex;
  }

  setPresetIndex(index: number) {
    this.presetIndex = ((index % GENIE_WORLD_PRESETS.length) + GENIE_WORLD_PRESETS.length) % GENIE_WORLD_PRESETS.length;
    this.updatePresetDisplay();
  }

  async toggleGenieSession() {
    const snap = this.genieClient.getSnapshot();
    if (snap.state === 'live' || snap.state === 'connecting') {
      await this.genieClient.stop();
    } else {
      const preset = GENIE_WORLD_PRESETS[this.presetIndex];
      await this.genieClient.start(preset.prompt);
    }
  }

  refreshGenieUI(snapshot: GenieStatusSnapshot) {
    const isLive = snapshot.state === 'live';
    const isConnecting = snapshot.state === 'connecting';
    this.launchGenieButton.disabled = isConnecting;
    this.launchGenieButton.label = isLive
      ? 'Detener mundo Genie 4'
      : isConnecting
        ? 'Conectando…'
        : 'Lanzar mundo Genie 4';
    this.launchGenieButton.icon = isLive ? 'stop' : 'rocket_launch';

    this.genieTimerText.text = isLive
      ? `En vivo • ${snapshot.remainingSeconds}s restantes`
      : `Límite de sesión: ${snapshot.remainingSeconds}s`;
    this.genieTimerText.style.color = isLive
      ? '#34d399'
      : snapshot.state === 'error'
        ? '#fb7185'
        : '#38bdf8';

    this.genieStatusText.text = snapshot.message;

    for (const btn of this.steerButtons) {
      btn.disabled = !isLive;
    }
  }

  private async copyCommand() {
    const cmd = generateBuildCommands(this.config);
    try {
      await navigator.clipboard.writeText(cmd);
      this.statusText.text = 'Script de compilación TDLib Android copiado al portapapeles.';
    } catch {
      this.statusText.text = 'Acceso denegado al portapapeles; cópialo desde el panel inferior.';
    }
  }

  private async runAiAudit() {
    if (this.analyzing) return;
    this.analyzing = true;
    this.analyzeButton.disabled = true;
    this.statusText.text = 'Auditing TDLib NDK/CMake flags with Gemini…';
    try {
      const command = generateBuildCommands(this.config);
      const summary = getArtifactSummary(this.config);
      const resp = await fetch('/api/tdlib/analyze', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          command,
          configSummary: `Interface=${this.config.tdlibInterface}, STL=${this.config.stl}, OpenSSL=${this.config.openSslVersion} (shared=${this.config.sharedOpenSsl}), MinAPI=${this.config.minApi}, EstSize=${summary.estimatedMb}MB`,
        }),
      });
      const data = (await resp.json()) as {analysis?: string; error?: string};
      if (!resp.ok || !data.analysis) {
        throw new Error(data.error || 'Audit failed.');
      }
      this.statusText.text = data.analysis;
    } catch (err) {
      this.statusText.text = err instanceof Error ? err.message : String(err);
    } finally {
      this.analyzing = false;
      this.analyzeButton.disabled = false;
    }
  }
}
