import {useState} from 'react';
import {ArrowLeft, Check, Code2, Copy, Send, Star, Terminal} from 'lucide-react';
import {BarVideoBackdrop} from './BarVideoBackdrop.tsx';
import {AiFlameStarLogo, AndroidEnvelopeLogo, StarSparkle} from './BrandLogos.tsx';
import {CHATLD_MATRIX_IMAGE_URL} from '../data/mediaAssets.ts';
import {AVATAR_PATHS} from '../data/seedData.ts';
import {
  type ChannelMessage,
  type SocialChannel,
  validateMessageInput,
} from '../utils/socialLogic.ts';

interface ChatFeedProps {
  channel: SocialChannel;
  messages: ChannelMessage[];
  onSendMessage: (text: string, codeSnippet?: string) => void;
  onToggleStar: (messageId: string) => void;
  onBackMobile?: () => void;
  onOpenBuilderWithScript: () => void;
}

function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Ahora';
  return date.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ChatFeed({
  channel,
  messages,
  onSendMessage,
  onToggleStar,
  onBackMobile,
  onOpenBuilderWithScript,
}: ChatFeedProps) {
  const [text, setText] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [showCodeField, setShowCodeField] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateMessageInput(text, showCodeField ? codeSnippet : undefined);
    if (!validation.ok) {
      setError(validation.error);
      return;
    }
    setError(null);
    onSendMessage(validation.text, validation.codeSnippet);
    setText('');
    setCodeSnippet('');
    setShowCodeField(false);
  };

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      // Clipboard denied gracefully ignored
    }
  };

  return (
    <section
      aria-label={`Conversación ${channel.title}`}
      className="flex-1 min-w-0 flex flex-col h-full min-h-0 bg-transparent"
    >
      {/* Channel Header Bar with Looping Video */}
      <div className="telemetry-bar px-4 lg:px-6 py-3 border-b border-cyan-400/30 flex items-center justify-between gap-4 shrink-0">
        <BarVideoBackdrop opacityClass="opacity-35" />

        <div className="relative z-10 flex items-center gap-3 min-w-0">
          {onBackMobile && (
            <button
              type="button"
              onClick={onBackMobile}
              aria-label="Volver a la lista de canales"
              className="telemetry-btn md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
          <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-800 border border-cyan-400/60 shadow-[0_0_12px_rgba(0,229,255,0.28)] shrink-0">
            <img
              src={AVATAR_PATHS[channel.avatarKey]}
              alt={channel.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-base font-semibold text-white truncate flex items-center gap-1.5">
              <span className="truncate">{channel.title}</span>
              <StarSparkle size={12} color="#67E8F9" className="shrink-0" />
            </h1>
            <p className="text-xs text-slate-300 truncate">
              @{channel.slug} · <span className="tabular-nums text-cyan-300">{channel.memberCount}</span> miembros · {channel.description}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenBuilderWithScript}
          className="telemetry-btn relative z-10 hidden sm:flex min-h-[38px] px-3.5 py-2 rounded-md text-xs font-mono font-medium items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Terminal className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
          <span>Configurar TDLib</span>
          <StarSparkle size={10} color="#39FF14" />
        </button>
      </div>

      {/* Pinned TDLib Script Bar with Looping Video */}
      {channel.pinnedScript && (
        <div className="telemetry-bar px-4 lg:px-6 py-2.5 border-b border-cyan-400/25 flex items-center justify-between gap-4 shrink-0">
          <BarVideoBackdrop opacityClass="opacity-28" />

          <div className="relative z-10 min-w-0 flex items-center gap-2.5 text-xs">
            <span className="text-cyan-300 font-mono font-semibold shrink-0 flex items-center gap-1">
              <StarSparkle size={11} color="#FDE047" />
              Fijado
            </span>
            <span aria-hidden="true" className="text-cyan-500/50">·</span>
            <code className="font-mono text-slate-200 truncate">
              {channel.pinnedScript.replace(/\n/g, ' && ')}
            </code>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy('pinned', channel.pinnedScript ?? '')}
            className="telemetry-btn relative z-10 min-h-[32px] px-3 py-1 rounded-md text-xs font-mono font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {copiedId === 'pinned' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                <span>Copiar script</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Main Message Stream (Largest Panel) */}
      <div
        data-testid="message-feed"
        className="flex-1 overflow-y-auto px-4 lg:px-6 py-5 space-y-4"
      >
        {/* Main Showcase Frame (Cuadro Principal con Imagen ChaTLD Neón + Destellos) */}
        <section
          data-testid="main-hero-frame"
          aria-label="Cuadro principal ChaTLDigital"
          className="telemetry-card max-w-4xl bg-[#071120]/88 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row items-center gap-5 overflow-hidden"
        >
          <div className="relative shrink-0 w-44 h-44 sm:w-52 sm:h-52 lg:w-56 lg:h-56 rounded-xl overflow-hidden border-2 border-cyan-400/75 shadow-[0_0_24px_rgba(0,229,255,0.28)] bg-[#040911]">
            <img
              src={CHATLD_MATRIX_IMAGE_URL}
              alt="ChaTLD SAI Matrix Android"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
            <StarSparkle
              size={14}
              color="#FDE047"
              className="absolute top-2 right-2 drop-shadow-[0_0_8px_rgba(253,224,71,0.9)]"
            />
            <StarSparkle
              size={12}
              color="#39FF14"
              className="absolute bottom-2 left-2 drop-shadow-[0_0_8px_rgba(57,255,20,0.9)]"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <AndroidEnvelopeLogo size={24} />
                <h2 className="font-display text-lg font-bold text-white flex items-center gap-1.5">
                  <span>ChaTLDigital ★ Core Matrix</span>
                  <AiFlameStarLogo size={20} />
                </h2>
              </div>
              <span className="font-mono text-xs text-emerald-300 flex items-center gap-1">
                <StarSparkle size={11} color="#39FF14" />
                SDK android-34 · CMake 3.22.1
              </span>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">
              Ejecutar <code className="font-mono text-cyan-300">./check-environment.sh</code> antes de iniciar{' '}
              <code className="font-mono text-cyan-300">./fetch-sdk.sh</code> con Android SDK instalado (android-34 y CMake 3.22.1). Usa{' '}
              <code className="font-mono text-emerald-300">JSONJava</code> como 5to argumento para llamar JSON directamente desde Java sin wrappers JNI manuales.
            </p>

            <div className="bg-[#040A14]/95 border border-cyan-500/35 rounded-lg p-3 font-mono text-xs text-cyan-300 space-y-1 overflow-x-auto">
              <div>./check-environment.sh && ./fetch-sdk.sh</div>
              <div>./build-openssl.sh &apos;&apos; &apos;&apos; &apos;&apos; &apos;1.1.1&apos; &apos;shared&apos;</div>
              <div>./build-tdlib.sh &apos;&apos; &apos;&apos; &apos;&apos; &apos;c++_shared&apos; &apos;JSONJava&apos; &apos;24&apos; &apos;arm64-v8a&apos;</div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenBuilderWithScript}
                className="telemetry-btn-primary min-h-[38px] px-4 py-2 rounded-md text-xs font-mono font-semibold flex items-center gap-2 whitespace-nowrap"
              >
                <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Abrir TDLib Builder</span>
                <StarSparkle size={11} color="#03101B" />
              </button>

              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    'hero-seq',
                    "./check-environment.sh\n./fetch-sdk.sh\n./build-openssl.sh '' '' '' '1.1.1' 'shared'\n./build-tdlib.sh '' '' '' 'c++_shared' 'JSONJava' '24' 'arm64-v8a'"
                  )
                }
                className="telemetry-btn min-h-[38px] px-3.5 py-2 rounded-md text-xs font-mono font-medium flex items-center gap-2 whitespace-nowrap"
              >
                {copiedId === 'hero-seq' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Secuencia copiada</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                    <span>Copiar secuencia completa</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {messages.length === 0 ? (
          <div className="telemetry-card max-w-md mx-auto my-12 text-center bg-[#0A1322]/86 rounded-xl p-6 space-y-2">
            <h2 className="text-sm font-semibold text-white">Sin mensajes todavía</h2>
            <p className="text-xs text-slate-300">
              Publica el primer reporte de compilación TDLib o comparte un comando en #{channel.slug}.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <article
              key={msg.id}
              className="telemetry-card max-w-4xl bg-[#0A1322]/86 rounded-xl p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs min-w-0">
                  <StarSparkle size={11} color="#67E8F9" className="shrink-0" />
                  <span className="font-semibold text-white truncate">{msg.authorName}</span>
                  <span className="text-cyan-300/80 truncate">@{msg.authorHandle}</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <time className="text-slate-400 font-mono tabular-nums shrink-0">
                    {formatMessageTime(msg.createdAtIso)}
                  </time>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleStar(msg.id)}
                  aria-label={`Destacar mensaje de ${msg.authorName} (${msg.starCount} estrellas)`}
                  aria-pressed={Boolean(msg.starredByMe)}
                  className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-mono tabular-nums flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                    msg.starredByMe
                      ? 'telemetry-btn-primary font-semibold'
                      : 'telemetry-btn'
                  }`}
                >
                  <Star
                    className={`w-3.5 h-3.5 ${msg.starredByMe ? 'fill-[#03101B]' : 'text-amber-300'}`}
                    aria-hidden="true"
                  />
                  <span>{msg.starCount}</span>
                </button>
              </div>

              <p className="text-sm text-slate-100 leading-relaxed whitespace-pre-wrap break-words">
                {msg.text}
              </p>

              {msg.codeSnippet && (
                <div className="bg-[#040A14]/95 border border-cyan-500/30 rounded-lg overflow-hidden">
                  <div className="px-3 py-1.5 border-b border-cyan-500/20 flex items-center justify-between text-xs text-cyan-200">
                    <span className="font-mono flex items-center gap-1.5">
                      <StarSparkle size={10} color="#39FF14" />
                      tdlib.sh
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(msg.id, msg.codeSnippet ?? '')}
                      className="telemetry-btn px-2.5 py-1 rounded text-xs font-mono flex items-center gap-1"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="p-3 text-xs font-mono text-cyan-300 overflow-x-auto leading-relaxed">
                    {msg.codeSnippet}
                  </pre>
                </div>
              )}
            </article>
          ))
        )}
      </div>

      {/* Composer Bar with Looping Video */}
      <form
        onSubmit={handleSubmit}
        className="telemetry-bar px-4 lg:px-6 py-3 border-t border-cyan-400/30 space-y-2.5 shrink-0"
      >
        <BarVideoBackdrop opacityClass="opacity-30" />

        {showCodeField && (
          <div className="relative z-10">
            <label htmlFor="composer-code-input" className="block text-xs font-medium text-cyan-200 mb-1">
              Script o comando TDLib (opcional)
            </label>
            <textarea
              id="composer-code-input"
              rows={2}
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
              placeholder="./build-tdlib.sh '' '' '' 'c++_shared' 'JSONJava' '24' 'arm64-v8a'"
              className="w-full px-3 py-2 rounded-lg bg-[#050C17]/95 border border-cyan-500/40 font-mono text-xs text-cyan-300 placeholder:text-slate-500 focus:outline-none focus:border-cyan-300"
            />
          </div>
        )}

        {error && (
          <p role="alert" className="relative z-10 text-xs text-rose-400">
            {error}
          </p>
        )}

        <div className="relative z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCodeField((v) => !v)}
            aria-label="Adjuntar script tdlib.sh"
            aria-pressed={showCodeField}
            className={`min-h-[44px] min-w-[44px] px-3 rounded-md flex items-center justify-center shrink-0 ${
              showCodeField ? 'telemetry-btn-primary' : 'telemetry-btn'
            }`}
          >
            <Code2 className="w-4 h-4" aria-hidden="true" />
          </button>

          <label htmlFor="message-composer-input" className="sr-only">
            Escribe un mensaje para {channel.title}
          </label>
          <input
            id="message-composer-input"
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            placeholder={`Escribe un mensaje en ${channel.title}...`}
            className="flex-1 min-w-0 h-11 px-3.5 rounded-lg bg-[#050C17]/92 border border-cyan-500/35 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-300"
          />

          <button
            type="submit"
            className="telemetry-btn-primary min-h-[44px] px-4 py-2 rounded-md text-sm font-mono font-semibold flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>Enviar</span>
            <StarSparkle size={11} color="#03101B" />
          </button>
        </div>
      </form>
    </section>
  );
}
