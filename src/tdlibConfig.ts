export type TdlibInterface = 'Java' | 'JSON' | 'JSONJava';
export type AndroidStl = 'c++_static' | 'c++_shared';
export type OpenSslVersion = '1.1.1' | '3.0' | '3.3';
export type AbiName = 'arm64-v8a' | 'armeabi-v7a' | 'x86' | 'x86_64';

export type PipelineStageId = 'env' | 'sdk' | 'openssl' | 'tdlib' | 'artifacts';

export interface PipelineStageInfo {
  id: PipelineStageId;
  title: string;
  script: string;
  summary: string;
  details: string;
}

export const PIPELINE_STAGES: PipelineStageInfo[] = [
  {
    id: 'env',
    title: '1. Verificar entorno',
    script: './check-environment.sh',
    summary: 'Verifica herramientas Unix, compilador C++, JDK, PHP, perl y gperf.',
    details:
      'Confirma Bash, compilador C++, JDK, PHP, perl y gperf antes de descargar el Android SDK o compilar binarios nativos.',
  },
  {
    id: 'sdk',
    title: '2. Android SDK y NDK',
    script: './fetch-sdk.sh',
    summary: 'Descarga Android SDK (android-34) y CMake 3.22.1.',
    details:
      'Opcional si ya tienes Android SDK/NDK instalado. Requiere plataforma android-34 y CMake 3.22.1; pasa ruta SDK y versión NDK como parámetros 1 y 2.',
  },
  {
    id: 'openssl',
    title: '3. Compilar OpenSSL',
    script: './build-openssl.sh',
    summary: 'Compila OpenSSL 1.1.1 (o superior) como librería estática o compartida.',
    details:
      'Usa OpenSSL 1.1.1 por defecto por su menor huella binaria y mayor rendimiento. Pasa un 5to parámetro no vacío para generar librerías .so compartidas.',
  },
  {
    id: 'tdlib',
    title: '4. Compilar TDLib',
    script: './build-tdlib.sh',
    summary: 'Compila el núcleo C++ de TDLib con STL, interfaz, API mínima y ABIs.',
    details:
      'Soporta interfaces Java, JSON o JSONJava, STL c++_static vs c++_shared, API mínima de Android y lista de ABIs separada por espacios.',
  },
  {
    id: 'artifacts',
    title: '5. Artefactos finales',
    script: 'tdlib/tdlib.zip',
    summary: 'Empaqueta tdlib/libs, tdlib/java, tdlib/javadoc y zips de depuración.',
    details:
      'Genera librerías nativas en tdlib/libs, clases Java y documentación en tdlib/java y tdlib/javadoc, además de tdlib.zip y tdlib-debug.zip.',
  },
];

export interface TdlibBuildConfig {
  useDocker: boolean;
  commitHash: string;
  skipSdk: boolean;
  sdkRoot: string;
  ndkVersion: string;
  skipOpenSsl: boolean;
  prebuiltOpenSslPath: string;
  openSslVersion: OpenSslVersion;
  sharedOpenSsl: boolean;
  stl: AndroidStl;
  tdlibInterface: TdlibInterface;
  minApi: number;
  abis: Record<AbiName, boolean>;
}

export const DEFAULT_TDLIB_CONFIG: TdlibBuildConfig = {
  useDocker: false,
  commitHash: '',
  skipSdk: false,
  sdkRoot: '/opt/android-sdk',
  ndkVersion: '26.3.11579264',
  skipOpenSsl: false,
  prebuiltOpenSslPath: '/opt/openssl-android',
  openSslVersion: '1.1.1',
  sharedOpenSsl: true,
  stl: 'c++_shared',
  tdlibInterface: 'JSONJava',
  minApi: 24,
  abis: {
    'arm64-v8a': true,
    'armeabi-v7a': false,
    x86: false,
    x86_64: false,
  },
};

function trimTrailingEmptyArgs(args: string[]): string[] {
  const out = [...args];
  while (out.length > 0 && out[out.length - 1] === "''") {
    out.pop();
  }
  return out;
}

export function getSelectedAbis(config: TdlibBuildConfig): AbiName[] {
  return (Object.keys(config.abis) as AbiName[]).filter((abi) => config.abis[abi]);
}

export function generateBuildCommands(config: TdlibBuildConfig): string {
  const selectedAbis = getSelectedAbis(config);
  const sdkArg = config.skipSdk && config.sdkRoot.trim() ? `'${config.sdkRoot.trim()}'` : "''";
  const ndkArg = config.skipSdk && config.ndkVersion.trim() ? `'${config.ndkVersion.trim()}'` : "''";

  if (config.useDocker) {
    const args: string[] = [];
    if (config.commitHash.trim()) {
      args.push(`--build-arg COMMIT_HASH=${config.commitHash.trim()}`);
    }
    if (config.tdlibInterface !== 'Java') {
      args.push(`--build-arg TDLIB_INTERFACE=${config.tdlibInterface}`);
    }
    if (config.skipSdk && config.ndkVersion.trim()) {
      args.push(`--build-arg ANDROID_NDK_VERSION=${config.ndkVersion.trim()}`);
    }
    if (config.openSslVersion !== '1.1.1') {
      args.push(`--build-arg OPENSSL_VERSION=${config.openSslVersion}`);
    }
    if (config.sharedOpenSsl) {
      args.push(`--build-arg BUILD_SHARED_OPENSSL_LIBS=1`);
    }
    if (config.stl === 'c++_shared') {
      args.push(`--build-arg ANDROID_STL=c++_shared`);
    }
    const buildArgsStr = args.length > 0 ? ` ${args.join(' ')}` : '';
    return `docker build${buildArgsStr} --output tdlib .`;
  }

  const lines: string[] = ['./check-environment.sh'];

  if (!config.skipSdk) {
    lines.push('./fetch-sdk.sh');
  }

  if (!config.skipOpenSsl) {
    const sslVerArg =
      config.openSslVersion !== '1.1.1' || config.sharedOpenSsl
        ? `'${config.openSslVersion}'`
        : "''";
    const sharedArg = config.sharedOpenSsl ? "'shared'" : "''";
    const opensslArgs = trimTrailingEmptyArgs([sdkArg, ndkArg, "''", sslVerArg, sharedArg]);
    lines.push(`./build-openssl.sh${opensslArgs.length ? ' ' + opensslArgs.join(' ') : ''}`);
  }

  const prebuiltSslArg =
    config.skipOpenSsl && config.prebuiltOpenSslPath.trim()
      ? `'${config.prebuiltOpenSslPath.trim()}'`
      : "''";
  const stlArg = config.stl === 'c++_shared' ? "'c++_shared'" : "''";
  const ifaceArg = config.tdlibInterface !== 'Java' ? `'${config.tdlibInterface}'` : "''";
  const minApiArg = config.minApi !== 21 ? `'${config.minApi}'` : "''";
  const abiArg =
    selectedAbis.length > 0 && selectedAbis.length < 4 ? `'${selectedAbis.join(' ')}'` : "''";

  const tdlibArgs = trimTrailingEmptyArgs([
    sdkArg,
    ndkArg,
    prebuiltSslArg,
    stlArg,
    ifaceArg,
    minApiArg,
    abiArg,
  ]);
  lines.push(`./build-tdlib.sh${tdlibArgs.length ? ' ' + tdlibArgs.join(' ') : ''}`);

  return lines.join('\n');
}

export interface ArtifactSummary {
  hasJavaBindings: boolean;
  estimatedMb: number;
  outputs: string[];
  notes: string[];
}

export function getArtifactSummary(config: TdlibBuildConfig): ArtifactSummary {
  const abis = getSelectedAbis(config);
  const abiCount = Math.max(1, abis.length);
  const hasJavaBindings = config.tdlibInterface !== 'JSON';

  let perAbiMb = 14.5;
  if (config.openSslVersion !== '1.1.1') perAbiMb += 2.2;
  if (config.sharedOpenSsl) perAbiMb -= 1.1;
  if (config.stl === 'c++_shared') perAbiMb -= 0.8;
  if (config.minApi >= 24) perAbiMb -= 0.6;
  if (config.tdlibInterface === 'JSON') perAbiMb -= 1.4;

  const estimatedMb = Math.round(perAbiMb * abiCount * 10) / 10;

  const outputs = [
    `tdlib/libs/ (${abis.length ? abis.join(', ') : 'todas las ABIs'})`,
    ...(hasJavaBindings ? ['tdlib/java/', 'tdlib/javadoc/'] : []),
    'tdlib/tdlib.zip',
    'tdlib/tdlib-debug.zip',
  ];

  const notes: string[] = [];
  if (config.skipSdk) {
    notes.push('Requiere la plataforma android-34 y CMake 3.22.1 en el SDK.');
  }
  if (config.openSslVersion === '1.1.1') {
    notes.push('OpenSSL 1.1.1 activo: huella binaria y velocidad óptimas.');
  }
  if (config.tdlibInterface === 'JSONJava') {
    notes.push('JSONJava: protocolo JSON expuesto mediante JNI de Java.');
  } else if (config.tdlibInterface === 'JSON') {
    notes.push('Interfaz JSON pura: se omiten tdlib/java y javadoc.');
  }

  return {hasJavaBindings, estimatedMb, outputs, notes};
}
