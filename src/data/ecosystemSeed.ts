import type {
  DigitalLibraryBook,
  EcosystemTopic,
  MsnAccount,
  MsnMailMessage,
  WwsmobileThread,
} from '../utils/ecosystemLogic.ts';

export const ECOSYSTEM_URLS = {
  msnDigital: 'https://msn-digital.ai.studio/',
  wwsmobile: 'https://wwsmobile.ai.studio/',
  sistemobile: 'https://sistemobile.ai.studio/',
} as const;

export const ECOSYSTEM_TOPICS: Array<{id: EcosystemTopic; label: string}> = [
  {id: 'telegram', label: 'telegram'},
  {id: 'libreria-digital', label: 'libreria-digital'},
  {id: 'superagente', label: 'superagente'},
  {id: 'sistemobile', label: 'sistemobile'},
  {id: 'msndigital', label: 'msndigital'},
  {id: 'sxcaner', label: 'sxcaner'},
];

export const SEED_MSN_ACCOUNTS: MsnAccount[] = [
  {
    id: 'acc-demo-henry',
    fullName: 'Henry Bojorquez',
    email: 'henry@msndigital.com',
    phone: '+52 55 4812 9034',
    phoneVerified: true,
    createdAtIso: '2026-12-10T10:00:00.000Z',
  },
];

export const SEED_MSN_MAILS: MsnMailMessage[] = [
  {
    id: 'mail-welcome-1',
    from: 'sxcaner@msndigital.com',
    to: 'henry@msndigital.com',
    subject: 'Bienvenido a MSNdigital · Acceso 2F/AI con tu IA compañera',
    body: 'Tu cuenta @msndigital.com está enlazada con ChaTLD SAI, el chat en línea wwsmobile, el buscador central Sistemobile y SXcore LaB. Cada vez que inicies sesión, tu IA compañera recibirá el código 2F/AI de 6 dígitos en lugar de SMS.',
    category: 'bienvenida',
    read: false,
    createdAtIso: '2026-12-11T08:00:00.000Z',
  },
  {
    id: 'mail-sxcore-2',
    from: 'laboratorio@sxcore-lab.ai',
    to: 'henry@msndigital.com',
    subject: 'SXcore LaB + Sistemobile sincronizados con TDLib Android',
    body: 'Los nodos de compilación NDK (JSONJava · OpenSSL 1.1.1 · API 24) y la Librería Digital ya responden desde el buscador IA Sistemobile en https://sistemobile.ai.studio/.',
    category: 'sxcore',
    read: true,
    createdAtIso: '2026-12-11T07:30:00.000Z',
  },
];

export const SEED_WWSMOBILE_THREADS: WwsmobileThread[] = [
  {
    id: 'wws-sxcaner',
    contactName: 'IA Compañera SXcaner',
    handle: '@sxcaner_ia',
    phone: '+1 800 792 2637',
    status: 'IA activa',
    topic: 'superagente',
    messages: [
      {
        id: 'wws-m-1',
        sender: 'contact',
        senderName: 'IA Compañera SXcaner',
        text: 'Hola, estoy conectada a tu cuenta MSNdigital y a wwsmobile. Aquí recibo tus códigos 2F/AI de 6 dígitos en vez de SMS.',
        timestampIso: '2026-12-11T08:05:00.000Z',
        readStatus: 'read',
      },
      {
        id: 'wws-m-2',
        sender: 'contact',
        senderName: 'IA Compañera SXcaner',
        text: 'Si no encuentras algún contacto o tema aquí, pulsa "Buscar con Sistemobile IA" para localizarlo al instante.',
        timestampIso: '2026-12-11T08:06:00.000Z',
        readStatus: 'read',
      },
    ],
  },
  {
    id: 'wws-sistemobile',
    contactName: 'Sistemobile Central',
    handle: '@sistemobile',
    phone: '+1 888 747 8360',
    status: 'En línea',
    topic: 'sistemobile',
    messages: [
      {
        id: 'wws-m-3',
        sender: 'contact',
        senderName: 'Sistemobile Central',
        text: 'Sistema central activo: indexación en milisegundos de wwsmobile, MSNdigital, Librería Digital y Monitor de Nodos.',
        timestampIso: '2026-12-11T07:45:00.000Z',
        readStatus: 'read',
      },
    ],
  },
  {
    id: 'wws-sxcore',
    contactName: 'SXcore LaB · Ingeniería',
    handle: '@sxcore_lab',
    phone: '+52 55 8800 3412',
    status: 'Conectado',
    topic: 'sxcaner',
    messages: [
      {
        id: 'wws-m-4',
        sender: 'contact',
        senderName: 'SXcore LaB · Ingeniería',
        text: 'Recordatorio de compilación: ./check-environment.sh && ./fetch-sdk.sh antes de generar JSONJava arm64-v8a.',
        timestampIso: '2026-12-11T06:55:00.000Z',
        readStatus: 'read',
      },
    ],
  },
];

export const SEED_LIBRARY_BOOKS: DigitalLibraryBook[] = [
  {
    id: 'lib-tdlib-jsonjava',
    title: 'TDLib Android con interfaz JSONJava sin JNI manual',
    author: 'ChaTLDigital · Equipo NDK',
    topic: 'telegram',
    pages: 64,
    summary:
      'Manual completo para compilar TDLib Android con OpenSSL 1.1.1 shared, c++_shared, API 24 y empaquetado tdlib.zip.',
    content:
      'Ejecuta ./check-environment.sh antes de ./fetch-sdk.sh confirmando android-34 y CMake 3.22.1. Pasa JSONJava como quinto argumento de ./build-tdlib.sh para usar la interfaz JSON directamente desde Java sin escribir wrappers JNI manuales.',
    scriptCommand:
      "./check-environment.sh\n./fetch-sdk.sh\n./build-openssl.sh '' '' '' '1.1.1' 'shared'\n./build-tdlib.sh '' '' '' 'c++_shared' 'JSONJava' '24' 'arm64-v8a'",
  },
  {
    id: 'lib-sistemobile-core',
    title: 'Arquitectura Sistemobile: Sistema central de búsqueda IA',
    author: 'SXcore LaB · Sistemobile',
    topic: 'sistemobile',
    pages: 42,
    summary:
      'Cómo Sistemobile coordina contactos de wwsmobile, correo @msndigital.com, libros digitales y nodos en tiempo real.',
    content:
      'Cuando wwsmobile o un canal no reconocen un contacto o recurso en el momento, Sistemobile ejecuta una búsqueda unificada sobre toda la arquitectura (mensajes, correos, libros y nodos POST /api) manteniendo la velocidad de respuesta.',
  },
  {
    id: 'lib-msndigital-2fai',
    title: 'MSNdigital Correo + Confirmación telefónica y 2F/AI',
    author: 'Seguridad SXcaner',
    topic: 'msndigital',
    pages: 38,
    summary:
      'Protocolo de registro tipo Gmail con cuentas @msndigital.com y segundo factor 2F/AI recibido por tu IA compañera.',
    content:
      'El usuario registra su nombre, usuario @msndigital.com y número de teléfono de respaldo. En cada inicio de sesión, en lugar de esperar un SMS, la IA compañera SXcaner recibe el código de 6 dígitos en vivo y lo respalda en la bandeja MSNdigital.',
  },
  {
    id: 'lib-wwsmobile-bridge',
    title: 'wwsmobile: Mensajería instantánea tras el registro',
    author: 'Conectividad Móvil ChaTLD',
    topic: 'libreria-digital',
    pages: 29,
    summary:
      'Activación automática del chat en línea estilo WhatsApp vinculado al número confirmado en MSNdigital.',
    content:
      'Apenas se confirma el número de teléfono en MSNdigital, wwsmobile habilita los hilos en línea con la IA compañera, Sistemobile Central y SXcore LaB con confirmaciones de lectura y puente directo a ChaTLD SAI.',
  },
  {
    id: 'lib-sxcaner-superagent',
    title: 'Superagente SXcaner en el ecosistema SXcore LaB',
    author: 'SXcore LaB AI',
    topic: 'superagente',
    pages: 56,
    summary:
      'Diseño de saludos horarios adaptativos, asistencia contextual con Gemini y supervisión de arquitectura.',
    content:
      'SXcaner detecta la franja horaria del usuario (Buenos días, Buenas tardes, Buenas noches), actúa como agente de confianza para 2F/AI y consulta la Librería Digital y el Monitor de Nodos usando el modelo gratuito gemini-4-hydrogen.',
  },
  {
    id: 'lib-sxcaner-nodes',
    title: 'Telemetría de nodos POST /api y enlaces SXcore LaB',
    author: 'Infraestructura SXcaner',
    topic: 'sxcaner',
    pages: 34,
    summary:
      'Referencia operativa del Monitor de Nodos en español para depurar compilaciones OpenSSL y Docker.',
    content:
      'Cada nodo reporta latencia, CPU, región y comandos activos vía POST /api. Desde SXcore LaB y Sistemobile puedes inspeccionar y despachar compilaciones TDLib Android directamente a cualquier nodo disponible.',
  },
];
