import * as xb from 'xrblocks';
import {BuildPipeline3D} from './BuildPipeline3D.ts';
import {DesktopHud} from './DesktopHud.ts';
import {
  GENIE_WORLD_PRESETS,
  type GenieMoveKey,
  GenieWorldClient,
} from './genieClient.ts';
import {GeniePortalScreen} from './GeniePortalScreen.ts';
import {TDLibSpatialUI} from './TDLibSpatialUI.ts';
import {DEFAULT_TDLIB_CONFIG, type TdlibBuildConfig} from './tdlibConfig.ts';

const KEY_MAP: Record<string, GenieMoveKey> = {
  KeyW: 'key_w',
  KeyA: 'key_a',
  KeyS: 'key_s',
  KeyD: 'key_d',
  ArrowUp: 'arrow_up',
  ArrowDown: 'arrow_down',
  ArrowLeft: 'arrow_left',
  ArrowRight: 'arrow_right',
};

const STEER_KEY_INDEX: Record<string, number> = {
  KeyE: 0,
  KeyQ: 1,
  KeyR: 2,
  Space: 3,
};

class TDLibXRStudio extends xb.Script {
  private config: TdlibBuildConfig = structuredClone(DEFAULT_TDLIB_CONFIG);
  private genieClient!: GenieWorldClient;
  private pipeline3D!: BuildPipeline3D;
  private portalScreen!: GeniePortalScreen;
  private spatialUI!: TDLibSpatialUI;
  private desktopHud!: DesktopHud;
  private activeMoveKeys = new Set<GenieMoveKey>();

  init() {
    this.genieClient = new GenieWorldClient((snapshot) => {
      this.portalScreen?.updateStatus(snapshot);
      this.spatialUI?.refreshGenieUI(snapshot);
      this.desktopHud?.updateStatus(snapshot);
    });

    this.portalScreen = new GeniePortalScreen(this.genieClient);

    this.pipeline3D = new BuildPipeline3D(
      (stageId) => {
        this.spatialUI?.setSelectedStage(stageId);
      },
      (stageId, progress, done) => {
        this.spatialUI?.setSimulationFeedback(stageId, progress, done);
      }
    );

    this.spatialUI = new TDLibSpatialUI(this.config, this.genieClient, {
      onConfigChanged: (nextConfig) => {
        this.config = nextConfig;
        this.pipeline3D.applyConfig(nextConfig);
        this.desktopHud.updateConfig(nextConfig);
      },
      onSimulateBuild: () => {
        this.pipeline3D.startBuildSimulation();
      },
      onPresetChanged: (presetIdx) => {
        this.portalScreen.setPresetTitle(GENIE_WORLD_PRESETS[presetIdx].label);
        this.desktopHud.setPresetIndex(presetIdx);
      },
    });

    this.desktopHud = new DesktopHud(this.config, this.genieClient, {
      onPresetSelect: (presetIdx) => {
        this.spatialUI.setPresetIndex(presetIdx);
        this.portalScreen.setPresetTitle(GENIE_WORLD_PRESETS[presetIdx].label);
      },
      onSimulateBuild: () => {
        this.pipeline3D.startBuildSimulation();
      },
    });

    this.add(this.portalScreen, this.pipeline3D, this.spatialUI);

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
  }

  private isTypingTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  private handleKeyDown = (event: KeyboardEvent) => {
    if (this.isTypingTarget(event.target)) return;
    if (this.genieClient.getSnapshot().state !== 'live') return;

    const moveKey = KEY_MAP[event.code];
    if (moveKey) {
      if (event.repeat) return;
      this.activeMoveKeys.add(moveKey);
      void this.genieClient.sendKey('key_down', moveKey);
      return;
    }

    const steerIdx = STEER_KEY_INDEX[event.code];
    if (steerIdx !== undefined && !event.repeat) {
      event.preventDefault();
      const preset = GENIE_WORLD_PRESETS[this.spatialUI.getActivePresetIndex()];
      const action = preset?.steerActions[steerIdx];
      if (action) {
        void this.genieClient.steerWorld(action.steerPrompt);
      }
    }
  };

  private handleKeyUp = (event: KeyboardEvent) => {
    const moveKey = KEY_MAP[event.code];
    if (!moveKey) return;
    if (this.activeMoveKeys.delete(moveKey)) {
      void this.genieClient.sendKey('key_up', moveKey);
    }
  };

  private handleWindowBlur = () => {
    for (const key of this.activeMoveKeys) {
      void this.genieClient.sendKey('key_up', key);
    }
    this.activeMoveKeys.clear();
  };

  dispose() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    this.desktopHud?.dispose();
    this.genieClient?.dispose();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const options = new xb.Options();
  options.setAppTitle('TDLib Android XR Studio');
  options.setAppDescription(
    'Configure TDLib Android NDK & OpenSSL builds in 3D and explore Genie 4 live worlds.'
  );
  options.enableReticles();
  xb.add(new TDLibXRStudio());
  void xb.init(options);
});
