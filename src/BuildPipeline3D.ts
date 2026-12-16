import * as THREE from 'three';
import * as xb from 'xrblocks';
import {
  type AbiName,
  PIPELINE_STAGES,
  type PipelineStageId,
  type TdlibBuildConfig,
  getSelectedAbis,
} from './tdlibConfig.ts';

interface StationNode {
  id: PipelineStageId;
  group: THREE.Group;
  hitTarget: THREE.Mesh;
  ring: THREE.Mesh;
  coreGroup: THREE.Group;
  badgeCard: xb.UICard;
  badgeStatus: xb.UIText;
  baseColor: THREE.Color;
}

const STAGE_POSITIONS: Record<PipelineStageId, THREE.Vector3> = {
  env: new THREE.Vector3(-0.96, 1.02, -1.78),
  sdk: new THREE.Vector3(-0.48, 1.02, -1.96),
  openssl: new THREE.Vector3(0.0, 1.02, -2.04),
  tdlib: new THREE.Vector3(0.48, 1.02, -1.96),
  artifacts: new THREE.Vector3(0.96, 1.02, -1.78),
};

const _vec3 = new THREE.Vector3();

export class BuildPipeline3D extends xb.Script {
  private stations = new Map<PipelineStageId, StationNode>();
  private conduits: THREE.Mesh[] = [];
  private packets: Array<{mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; offset: number}> = [];
  private abiBlades = new Map<AbiName, THREE.Mesh>();
  private javaCrates: THREE.Mesh[] = [];
  private sharedCollar?: THREE.Mesh;
  private dockerFrame?: THREE.Group;

  private activeStage: PipelineStageId = 'tdlib';
  private simulating = false;
  private simProgress = 0;
  private onSelectStage?: (stageId: PipelineStageId) => void;
  private onSimulationUpdate?: (stageId: PipelineStageId, progress: number, done: boolean) => void;

  private sharedGeometries: THREE.BufferGeometry[] = [];
  private sharedMaterials: THREE.Material[] = [];

  constructor(
    onSelectStage?: (stageId: PipelineStageId) => void,
    onSimulationUpdate?: (stageId: PipelineStageId, progress: number, done: boolean) => void
  ) {
    super();
    this.onSelectStage = onSelectStage;
    this.onSimulationUpdate = onSimulationUpdate;
  }

  init() {
    this.buildLighting();
    this.buildStations();
    this.buildConduitsAndPackets();
    this.highlightStage('tdlib');
  }

  private trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.sharedGeometries.push(geo);
    return geo;
  }

  private trackMat<T extends THREE.Material>(mat: T): T {
    this.sharedMaterials.push(mat);
    return mat;
  }

  private buildLighting() {
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 2.2);
    this.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4e6, 2.4);
    key.position.set(1.8, 3.2, 1.4);
    this.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rim.position.set(-2.2, 2.0, -2.5);
    this.add(rim);
  }

  private buildStations() {
    const basePlinthGeo = this.trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.035, 24));
    const ringGeo = this.trackGeo(new THREE.TorusGeometry(0.135, 0.008, 12, 36));
    const hitGeo = this.trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 16));
    const hitMat = this.trackMat(
      new THREE.MeshBasicMaterial({transparent: true, opacity: 0.0, depthWrite: false})
    );

    const colors: Record<PipelineStageId, number> = {
      env: 0x38bdf8,
      sdk: 0x34d399,
      openssl: 0xf59e0b,
      tdlib: 0x818cf8,
      artifacts: 0xec4899,
    };

    for (const stage of PIPELINE_STAGES) {
      const pos = STAGE_POSITIONS[stage.id];
      const group = new THREE.Group();
      group.name = `Stage_${stage.id}`;
      group.position.copy(pos);
      group.lookAt(0, pos.y, 0);

      const plinthMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          metalness: 0.72,
          roughness: 0.28,
        })
      );
      const plinth = new THREE.Mesh(basePlinthGeo, plinthMat);
      plinth.position.y = 0.0175;
      group.add(plinth);

      const ringMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: colors[stage.id],
          emissive: colors[stage.id],
          emissiveIntensity: 0.45,
          metalness: 0.4,
          roughness: 0.25,
        })
      );
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.038;
      group.add(ring);

      const coreGroup = new THREE.Group();
      coreGroup.position.y = 0.18;
      this.populateStageGeometry(stage.id, coreGroup, colors[stage.id]);
      group.add(coreGroup);

      const hitTarget = new THREE.Mesh(hitGeo, hitMat);
      hitTarget.position.y = 0.17;
      hitTarget.name = `StageHit_${stage.id}`;
      hitTarget.userData.stageId = stage.id;
      group.add(hitTarget);

      const badgeStatus = new xb.UIText({
        text: stage.script,
        pointerEvents: 'none',
        style: {
          fontSize: 13,
          color: '#cbd5e1',
          textAlign: 'center',
        },
      });
      const badgeCard = new xb.UICard({
        size: {width: 0.28, height: 'auto'},
        pointerEvents: 'none',
        style: {
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2,
          padding: 8,
          borderRadius: 12,
        },
        children: [
          new xb.UIText({
            text: stage.title,
            pointerEvents: 'none',
            style: {
              fontSize: 15,
              fontWeight: 'bold',
              color: '#f8fafc',
              textAlign: 'center',
            },
          }),
          badgeStatus,
        ],
      });
      badgeCard.position.set(0, 0.38, 0);
      badgeCard.add(new xb.FaceCamera({mode: 'spherical', smoothing: 0.25}));
      group.add(badgeCard);

      this.add(group);
      this.stations.set(stage.id, {
        id: stage.id,
        group,
        hitTarget,
        ring,
        coreGroup,
        badgeCard,
        badgeStatus,
        baseColor: new THREE.Color(colors[stage.id]),
      });
    }
  }

  private populateStageGeometry(id: PipelineStageId, coreGroup: THREE.Group, accentHex: number) {
    const darkMetal = this.trackMat(
      new THREE.MeshStandardMaterial({color: 0x334155, metalness: 0.85, roughness: 0.22})
    );
    const accentMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.35,
        metalness: 0.45,
        roughness: 0.25,
      })
    );
    const matteMat = this.trackMat(
      new THREE.MeshStandardMaterial({color: 0x94a3b8, metalness: 0.15, roughness: 0.65})
    );

    if (id === 'env') {
      // Multi-part toolchain terminal rack (3 stacked modules + antenna spire + bezel)
      const frame = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.14, 0.16, 0.08)),
        darkMetal
      );
      coreGroup.add(frame);
      for (let i = -1; i <= 1; i++) {
        const blade = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.11, 0.025, 0.092)),
          i === 0 ? accentMat : matteMat
        );
        blade.position.y = i * 0.045;
        coreGroup.add(blade);
      }
      const spire = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.008, 0.012, 0.07, 12)),
        accentMat
      );
      spire.position.set(0.045, 0.11, 0);
      coreGroup.add(spire);
    } else if (id === 'sdk') {
      // Android SDK 34 + CMake 3.22.1 twin wafer tower
      const spine = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.02, 0.025, 0.18, 16)),
        darkMetal
      );
      coreGroup.add(spine);

      const discGeo = this.trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.014, 24));
      const lowerDisc = new THREE.Mesh(discGeo, matteMat);
      lowerDisc.position.y = -0.04;
      const upperDisc = new THREE.Mesh(discGeo, accentMat);
      upperDisc.position.y = 0.03;
      const cap = new THREE.Mesh(
        this.trackGeo(new THREE.OctahedronGeometry(0.032, 0)),
        accentMat
      );
      cap.position.y = 0.095;
      coreGroup.add(lowerDisc, upperDisc, cap);
    } else if (id === 'openssl') {
      // Rotating crypto knot + gimbal + static/shared collar
      const knot = new THREE.Mesh(
        this.trackGeo(new THREE.TorusKnotGeometry(0.052, 0.015, 72, 12)),
        accentMat
      );
      const gimbal = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(0.092, 0.008, 12, 32)),
        darkMetal
      );
      this.sharedCollar = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(0.11, 0.006, 10, 32)),
        this.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.4,
            metalness: 0.7,
            roughness: 0.2,
          })
        )
      );
      this.sharedCollar.rotation.x = Math.PI / 2;
      this.sharedCollar.visible = false;
      coreGroup.add(knot, gimbal, this.sharedCollar);
    } else if (id === 'tdlib') {
      // Central TDLib C++ stator + 4 ABI blades + Docker halo
      const stator = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.048, 0.056, 0.14, 8)),
        darkMetal
      );
      coreGroup.add(stator);

      const abiOrder: AbiName[] = ['arm64-v8a', 'armeabi-v7a', 'x86', 'x86_64'];
      const bladeGeo = this.trackGeo(new THREE.BoxGeometry(0.05, 0.085, 0.014));
      abiOrder.forEach((abi, idx) => {
        const angle = (idx / 4) * Math.PI * 2 + Math.PI / 4;
        const bladeMat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: accentHex,
            emissive: accentHex,
            emissiveIntensity: 0.35,
            metalness: 0.5,
            roughness: 0.25,
          })
        );
        const blade = new THREE.Mesh(bladeGeo, bladeMat);
        blade.position.set(Math.cos(angle) * 0.075, 0, Math.sin(angle) * 0.075);
        blade.rotation.y = -angle;
        coreGroup.add(blade);
        this.abiBlades.set(abi, blade);
      });

      this.dockerFrame = new THREE.Group();
      const dockerHalo = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(0.115, 0.009, 10, 24)),
        this.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x0ea5e9,
            emissive: 0x0ea5e9,
            emissiveIntensity: 0.55,
            metalness: 0.65,
            roughness: 0.2,
          })
        )
      );
      dockerHalo.rotation.x = Math.PI / 2;
      dockerHalo.position.y = 0.095;
      this.dockerFrame.add(dockerHalo);
      this.dockerFrame.visible = false;
      coreGroup.add(this.dockerFrame);
    } else if (id === 'artifacts') {
      // 4 output archive modules: libs, java, javadoc, tdlib.zip
      const libsCrate = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.11, 0.05, 0.09)),
        darkMetal
      );
      libsCrate.position.y = -0.055;

      const javaCrate = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.085, 0.036, 0.075)),
        matteMat
      );
      javaCrate.position.set(-0.02, 0.0, 0);

      const javadocCrate = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.075, 0.028, 0.065)),
        matteMat
      );
      javadocCrate.position.set(0.025, 0.036, 0);

      const zipCore = new THREE.Mesh(
        this.trackGeo(new THREE.OctahedronGeometry(0.042, 1)),
        accentMat
      );
      zipCore.position.y = 0.09;

      this.javaCrates.push(javaCrate, javadocCrate);
      coreGroup.add(libsCrate, javaCrate, javadocCrate, zipCore);
    }
  }

  private buildConduitsAndPackets() {
    const stageIds: PipelineStageId[] = ['env', 'sdk', 'openssl', 'tdlib', 'artifacts'];
    const conduitMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x475569,
        metalness: 0.65,
        roughness: 0.35,
        transparent: true,
        opacity: 0.72,
      })
    );
    const packetGeo = this.trackGeo(new THREE.SphereGeometry(0.016, 14, 14));
    const packetMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })
    );

    for (let i = 0; i < stageIds.length - 1; i++) {
      const a = STAGE_POSITIONS[stageIds[i]].clone().add(new THREE.Vector3(0, 0.14, 0));
      const b = STAGE_POSITIONS[stageIds[i + 1]].clone().add(new THREE.Vector3(0, 0.14, 0));
      const mid = a.clone().lerp(b, 0.5);
      mid.y += 0.06;

      const curve = new THREE.CatmullRomCurve3([a, mid, b]);
      const tubeGeo = this.trackGeo(new THREE.TubeGeometry(curve, 20, 0.007, 8, false));
      const tube = new THREE.Mesh(tubeGeo, conduitMat);
      this.add(tube);
      this.conduits.push(tube);

      const packet = new THREE.Mesh(packetGeo, packetMat);
      packet.xb = {pointerEvents: 'none'};
      this.add(packet);
      this.packets.push({mesh: packet, curve, offset: i * 0.22});
    }
  }

  applyConfig(config: TdlibBuildConfig) {
    const selectedAbis = getSelectedAbis(config);
    for (const [abi, blade] of this.abiBlades.entries()) {
      const enabled = selectedAbis.includes(abi);
      blade.scale.setScalar(enabled ? 1 : 0.45);
      const mat = blade.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = enabled ? 0.45 : 0.05;
      mat.opacity = enabled ? 1 : 0.35;
      mat.transparent = !enabled;
    }

    if (this.sharedCollar) {
      this.sharedCollar.visible = config.sharedOpenSsl;
    }
    if (this.dockerFrame) {
      this.dockerFrame.visible = config.useDocker;
    }

    const showJava = config.tdlibInterface !== 'JSON';
    for (const crate of this.javaCrates) {
      crate.visible = showJava;
    }

    const sdkNode = this.stations.get('sdk');
    if (sdkNode) {
      sdkNode.badgeStatus.text = config.skipSdk ? 'Prebuilt SDK' : './fetch-sdk.sh';
    }
    const sslNode = this.stations.get('openssl');
    if (sslNode) {
      sslNode.badgeStatus.text = config.skipOpenSsl
        ? 'Prebuilt SSL'
        : `OpenSSL ${config.openSslVersion}`;
    }
    const tdlibNode = this.stations.get('tdlib');
    if (tdlibNode) {
      tdlibNode.badgeStatus.text = config.useDocker
        ? `Docker (${config.tdlibInterface})`
        : `${config.tdlibInterface} • API ${config.minApi}`;
    }
    const artNode = this.stations.get('artifacts');
    if (artNode) {
      artNode.badgeStatus.text = showJava ? 'libs + java + zip' : 'libs + zip';
    }
  }

  highlightStage(stageId: PipelineStageId) {
    this.activeStage = stageId;
    for (const [id, node] of this.stations.entries()) {
      const active = id === stageId;
      const mat = node.ring.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = active ? 1.15 : 0.3;
      node.ring.scale.setScalar(active ? 1.08 : 1.0);
    }
  }

  startBuildSimulation() {
    this.simulating = true;
    this.simProgress = 0;
  }

  onSelectStart(event: xb.SelectEvent) {
    const stageId = event.target?.userData?.stageId as PipelineStageId | undefined;
    if (!stageId) return;
    event.stopPropagation();
    this.highlightStage(stageId);
    this.onSelectStage?.(stageId);
  }

  update() {
    const dt = Math.min(xb.getDeltaTime(), 0.05);
    const now = performance.now() * 0.001;

    for (const [id, node] of this.stations.entries()) {
      const isSelected = id === this.activeStage;
      const speed = this.simulating ? 1.8 : isSelected ? 0.75 : 0.35;
      node.coreGroup.rotation.y += dt * speed;
      node.coreGroup.position.y = 0.18 + Math.sin(now * 2.0 + node.group.position.x * 2) * 0.012;
    }

    const packetSpeed = this.simulating ? 0.85 : 0.25;
    for (const p of this.packets) {
      const t = (now * packetSpeed + p.offset) % 1;
      p.curve.getPointAt(t, _vec3);
      p.mesh.position.copy(_vec3);
      p.mesh.scale.setScalar(this.simulating ? 1.35 : 0.9);
    }

    if (this.simulating) {
      this.simProgress += dt / 5.5;
      const stageOrder: PipelineStageId[] = ['env', 'sdk', 'openssl', 'tdlib', 'artifacts'];
      const stageIdx = Math.min(4, Math.floor(this.simProgress * 5));
      const stageId = stageOrder[stageIdx];
      if (stageId !== this.activeStage) {
        this.highlightStage(stageId);
      }
      if (this.simProgress >= 1) {
        this.simulating = false;
        this.simProgress = 1;
        this.onSimulationUpdate?.('artifacts', 1, true);
      } else {
        this.onSimulationUpdate?.(stageId, this.simProgress, false);
      }
    }
  }

  dispose() {
    for (const geo of this.sharedGeometries) geo.dispose();
    for (const mat of this.sharedMaterials) mat.dispose();
    this.sharedGeometries = [];
    this.sharedMaterials = [];
  }
}
