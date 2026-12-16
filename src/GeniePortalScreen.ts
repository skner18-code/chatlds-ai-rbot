import * as THREE from 'three';
import * as xb from 'xrblocks';
import {
  GENIE_WORLD_PRESETS,
  type GenieStatusSnapshot,
  type GenieWorldClient,
} from './genieClient.ts';

export class GeniePortalScreen extends xb.Script {
  private genieClient: GenieWorldClient;
  private screenMesh!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private standbyCanvas: HTMLCanvasElement;
  private standbyCtx: CanvasRenderingContext2D | null;
  private standbyTexture: THREE.CanvasTexture;
  private statusBeacon!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

  private presetTitle = GENIE_WORLD_PRESETS[0].label;
  private statusSnapshot: GenieStatusSnapshot = {
    state: 'idle',
    remainingSeconds: 120,
    message: 'En espera — Lanza Genie 4 para abrir el portal WebRTC',
  };

  private geos: THREE.BufferGeometry[] = [];
  private mats: THREE.Material[] = [];

  constructor(genieClient: GenieWorldClient) {
    super();
    this.genieClient = genieClient;

    this.standbyCanvas = document.createElement('canvas');
    this.standbyCanvas.width = 1280;
    this.standbyCanvas.height = 720;
    this.standbyCtx = this.standbyCanvas.getContext('2d');
    this.standbyTexture = new THREE.CanvasTexture(this.standbyCanvas);
    this.standbyTexture.colorSpace = THREE.SRGBColorSpace;
    this.standbyTexture.minFilter = THREE.LinearFilter;
    this.standbyTexture.magFilter = THREE.LinearFilter;
  }

  init() {
    this.name = 'Genie4PortalScreen';
    this.position.set(0, 1.82, -2.05);
    this.xb = {manipulation: true};

    const width = 1.44;
    const height = 0.81;

    const screenGeo = new THREE.PlaneGeometry(width, height, 24, 1);
    // Subtle cylindrical curvature for panoramic immersion
    const pos = screenGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const zCurve = (x * x) * 0.14;
      pos.setZ(i, zCurve);
    }
    screenGeo.computeVertexNormals();
    this.geos.push(screenGeo);

    const screenMat = new THREE.MeshBasicMaterial({
      map: this.standbyTexture,
      side: THREE.DoubleSide,
    });
    this.mats.push(screenMat);
    this.screenMesh = new THREE.Mesh(screenGeo, screenMat);
    this.add(this.screenMesh);

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.85,
      roughness: 0.24,
    });
    this.mats.push(frameMat);

    const barGeo = new THREE.BoxGeometry(width + 0.06, 0.024, 0.032);
    this.geos.push(barGeo);
    const topBar = new THREE.Mesh(barGeo, frameMat);
    topBar.position.set(0, height / 2 + 0.015, 0.06);
    const botBar = new THREE.Mesh(barGeo, frameMat);
    botBar.position.set(0, -height / 2 - 0.015, 0.06);

    const pillarGeo = new THREE.BoxGeometry(0.024, height + 0.04, 0.032);
    this.geos.push(pillarGeo);
    const leftPillar = new THREE.Mesh(pillarGeo, frameMat);
    leftPillar.position.set(-width / 2 - 0.015, 0, 0.072);
    const rightPillar = new THREE.Mesh(pillarGeo, frameMat);
    rightPillar.position.set(width / 2 + 0.015, 0, 0.072);

    const beaconGeo = new THREE.BoxGeometry(0.18, 0.01, 0.014);
    this.geos.push(beaconGeo);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    this.mats.push(beaconMat);
    this.statusBeacon = new THREE.Mesh(beaconGeo, beaconMat);
    this.statusBeacon.position.set(0, height / 2 + 0.032, 0.06);

    this.add(topBar, botBar, leftPillar, rightPillar, this.statusBeacon);
    this.redrawStandby();
  }

  setPresetTitle(title: string) {
    this.presetTitle = title;
    this.redrawStandby();
  }

  updateStatus(snapshot: GenieStatusSnapshot) {
    this.statusSnapshot = snapshot;
    const isLive = snapshot.state === 'live';

    if (isLive) {
      this.screenMesh.material.map = this.genieClient.texture;
      this.screenMesh.material.needsUpdate = true;
      this.statusBeacon.material.color.setHex(0x34d399);
      this.statusBeacon.material.emissive.setHex(0x34d399);
    } else {
      this.screenMesh.material.map = this.standbyTexture;
      this.screenMesh.material.needsUpdate = true;
      const colorHex =
        snapshot.state === 'error'
          ? 0xf43f5e
          : snapshot.state === 'connecting'
            ? 0xf59e0b
            : 0x38bdf8;
      this.statusBeacon.material.color.setHex(colorHex);
      this.statusBeacon.material.emissive.setHex(colorHex);
      this.redrawStandby();
    }
  }

  private redrawStandby() {
    const ctx = this.standbyCtx;
    if (!ctx) return;

    const w = this.standbyCanvas.width;
    const h = this.standbyCanvas.height;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#090d16');
    grad.addColorStop(0.55, '#0f172a');
    grad.addColorStop(1, '#111c33');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle blueprint grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 26px "Google Sans", Roboto, sans-serif';
    ctx.fillText('PORTAL DE MUNDO EN VIVO GENIE 4 • 720p @ 24 FPS WEBRTC', w / 2, h * 0.31);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 54px "Google Sans", Roboto, sans-serif';
    ctx.fillText(this.presetTitle, w / 2, h * 0.44);

    ctx.fillStyle =
      this.statusSnapshot.state === 'error'
        ? '#fb7185'
        : this.statusSnapshot.state === 'connecting'
          ? '#fbbf24'
          : '#94a3b8';
    ctx.font = '400 28px "Google Sans", Roboto, sans-serif';
    ctx.fillText(this.statusSnapshot.message.slice(0, 74), w / 2, h * 0.56);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 22px "Google Sans", Roboto, sans-serif';
    ctx.fillText(
      'Navegación: W A S D / Flechas   •   Eventos de dirección: E / Q / R / Espacio',
      w / 2,
      h * 0.72
    );

    this.standbyTexture.needsUpdate = true;
  }

  update() {
    if (
      this.statusSnapshot.state === 'live' &&
      this.genieClient.videoElement.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
    ) {
      this.genieClient.texture.needsUpdate = true;
    }
  }

  dispose() {
    this.standbyTexture.dispose();
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
  }
}
