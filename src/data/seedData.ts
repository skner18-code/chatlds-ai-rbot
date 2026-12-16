import avatarCore from '../assets/images/avatar_chatldigital_core_1796913799070.jpg';
import avatarNdk from '../assets/images/avatar_android_ndk_1796913799218.jpg';
import avatarOpenssl from '../assets/images/avatar_openssl_vault_1796913800392.jpg';
import avatarLead from '../assets/images/avatar_dev_lead_1796913800369.jpg';
import type {ChannelMessage, SocialChannel} from '../utils/socialLogic.ts';

export const AVATAR_PATHS: Record<SocialChannel['avatarKey'], string> = {
  core: avatarCore,
  ndk: avatarNdk,
  openssl: avatarOpenssl,
  lead: avatarLead,
};

export const SEED_CHANNELS: SocialChannel[] = [
  {
    id: 'tdlib-android',
    slug: 'tdlib-android',
    title: 'TDLib Android Core',
    kind: 'channel',
    description:
      'Canal principal de compilación TDLib para Android: SDK android-34, CMake 3.22.1, JNI y empaquetado tdlib.zip.',
    visibility: 'public',
    ownerId: 'system_seed',
    memberCount: 1420,
    avatarKey: 'ndk',
    unreadCount: 3,
    pinnedScript:
      "./check-environment.sh\n./fetch-sdk.sh\n./build-openssl.sh '' '' '' '1.1.1' 'shared'\n./build-tdlib.sh '' '' '' 'c++_shared' 'JSONJava' '24' 'arm64-v8a'",
  },
  {
    id: 'openssl-builds',
    slug: 'openssl-builds',
    title: 'OpenSSL & C++ STL Lab',
    kind: 'group',
    description:
      'Comparativas entre OpenSSL 1.1.1 vs 3.0, librerías compartidas .so y c++_shared para reducir el tamaño del APK.',
    visibility: 'public',
    ownerId: 'system_seed',
    memberCount: 684,
    avatarKey: 'openssl',
    unreadCount: 0,
    pinnedScript: "./build-openssl.sh '' '' '' '1.1.1' 'shared'",
  },
  {
    id: 'chatldigital-anuncios',
    slug: 'chatldigital-anuncios',
    title: 'ChaTLDigital ★ Oficial',
    kind: 'channel',
    description:
      'Novedades de la red social ChaTLDigital ★, clúster de nodos conectados vía POST /api y lanzamientos XR.',
    visibility: 'public',
    ownerId: 'system_seed',
    memberCount: 3890,
    avatarKey: 'core',
    unreadCount: 1,
    pinnedScript: 'docker build --build-arg TDLIB_INTERFACE=JSONJava --output tdlib .',
  },
  {
    id: 'elena-vargas-dm',
    slug: 'elena-vargas-dm',
    title: 'Elena Vargas · Build Lead',
    kind: 'direct',
    description:
      'Hilo directo sobre optimización ABI (arm64-v8a / armeabi-v7a) y depuración de símbolos en tdlib-debug.zip.',
    visibility: 'public',
    ownerId: 'system_seed',
    memberCount: 2,
    avatarKey: 'lead',
    unreadCount: 0,
  },
];

export const SEED_MESSAGES: Record<string, ChannelMessage[]> = {
  'tdlib-android': [
    {
      id: 'msg-td-1',
      channelId: 'tdlib-android',
      authorId: 'seed_elena',
      authorName: 'Elena Vargas',
      authorHandle: 'elenavargas',
      text: 'Ejecutar ./check-environment.sh antes de iniciar ./fetch-sdk.sh. Con Android SDK instalado, confirmando que incluya android-34 y CMake 3.22.1.',
      codeSnippet: "./check-environment.sh\n./fetch-sdk.sh",
      visibility: 'public',
      starCount: 24,
      createdAtIso: '2026-12-10T05:10:00.000Z',
    },
    {
      id: 'msg-td-2',
      channelId: 'tdlib-android',
      authorId: 'seed_mateo',
      authorName: 'Mateo Ríos',
      authorHandle: 'mrios_ndk',
      text: 'Para utilizar la interfaz JSON directamente desde Java sin escribir wrappers JNI manuales, pasen JSONJava como quinto argumento a build-tdlib.sh.',
      codeSnippet: "./build-tdlib.sh '' '' '' 'c++_shared' 'JSONJava' '24' 'arm64-v8a'",
      visibility: 'public',
      starCount: 19,
      createdAtIso: '2026-12-10T06:05:00.000Z',
    },
    {
      id: 'msg-td-3',
      channelId: 'tdlib-android',
      authorId: 'seed_elena',
      authorName: 'Elena Vargas',
      authorHandle: 'elenavargas',
      text: 'Compila OpenSSL 1.1.1 en librerías compartidas (.so) pasando shared como quinto parámetro a build-openssl.sh.',
      codeSnippet: "./build-openssl.sh '' '' '' '1.1.1' 'shared'",
      visibility: 'public',
      starCount: 16,
      createdAtIso: '2026-12-10T06:35:00.000Z',
    },
  ],
  'openssl-builds': [
    {
      id: 'msg-ssl-1',
      channelId: 'openssl-builds',
      authorId: 'seed_mateo',
      authorName: 'Mateo Ríos',
      authorHandle: 'mrios_ndk',
      text: 'Por defecto usamos OpenSSL 1.1.1 porque mantiene un binario mucho más ligero y rápido que versiones más recientes. Si tu app ya enlaza OpenSSL en otro módulo, compila librerías compartidas pasando un 5to parámetro no vacío.',
      codeSnippet: "./build-openssl.sh '' '' '' '1.1.1' 'shared'",
      visibility: 'public',
      starCount: 14,
      createdAtIso: '2026-12-10T04:45:00.000Z',
    },
  ],
  'chatldigital-anuncios': [
    {
      id: 'msg-cd-1',
      channelId: 'chatldigital-anuncios',
      authorId: 'seed_core',
      authorName: 'ChaTLDigital Core',
      authorHandle: 'chatldigital',
      text: 'Bienvenidos a ChaTLDigital ★. El Monitor de Nodos ya está enlazado en tiempo real con POST /api para sincronizar latencia, CPU y despachar compilaciones de TDLib en Docker o NDK.',
      codeSnippet: 'docker build --build-arg COMMIT_HASH=latest --output tdlib .',
      visibility: 'public',
      starCount: 41,
      createdAtIso: '2026-12-10T06:20:00.000Z',
    },
  ],
  'elena-vargas-dm': [
    {
      id: 'msg-dm-1',
      channelId: 'elena-vargas-dm',
      authorId: 'seed_elena',
      authorName: 'Elena Vargas',
      authorHandle: 'elenavargas',
      text: 'Cuando necesites inspeccionar símbolos nativos tras compilar, descarga tdlib/tdlib-debug.zip junto a tdlib/libs y tdlib/javadoc.',
      visibility: 'public',
      starCount: 5,
      createdAtIso: '2026-12-10T05:50:00.000Z',
    },
  ],
};
