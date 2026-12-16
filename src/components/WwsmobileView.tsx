import {useState} from 'react';
import {
  ArrowLeft,
  CheckCheck,
  ExternalLink,
  MessageCircle,
  Phone,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import {BarVideoBackdrop} from './BarVideoBackdrop.tsx';
import {AiFlameStarLogo, StarSparkle} from './BrandLogos.tsx';
import {ECOSYSTEM_URLS} from '../data/ecosystemSeed.ts';
import {
  type MsnAccount,
  type WwsmobileThread,
  filterWwsmobileThreads,
} from '../utils/ecosystemLogic.ts';

interface WwsmobileViewProps {
  threads: WwsmobileThread[];
  activeAccount: MsnAccount | null;
  onSendMessage: (threadId: string, text: string) => Promise<void>;
  onSearchInSistemobile: (query: string) => void;
  onOpenMsnMail: () => void;
}

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Ahora';
  return date.toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit'});
}

export function WwsmobileView({
  threads,
  activeAccount,
  onSendMessage,
  onSearchInSistemobile,
  onOpenMsnMail,
}: WwsmobileViewProps) {
  const [selectedThreadId, setSelectedThreadId] = useState<string>(threads[0]?.id || 'wws-sxcaner');
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [mobileShowChat, setMobileShowChat] = useState(false);

  const visibleThreads = filterWwsmobileThreads(threads, searchQuery);
  const activeThread =
    threads.find((t) => t.id === selectedThreadId) ?? visibleThreads[0] ?? threads[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim() || sending) return;
    setSending(true);
    try {
      await onSendMessage(activeThread.id, draft.trim());
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      data-testid="wwsmobile-view"
      className="flex-1 min-h-0 flex overflow-hidden bg-transparent"
    >
      {/* Left Thread Sidebar (WhatsApp-style wwsmobile) */}
      <aside
        aria-label="Contactos y chats de wwsmobile"
        className={`${
          mobileShowChat ? 'hidden md:flex' : 'flex'
        } w-full md:w-[320px] lg:w-[340px] shrink-0 bg-[#07131D]/88 border-r border-[#39FF14]/30 flex-col h-full min-h-0`}
      >
        <div className="telemetry-bar p-4 border-b border-[#39FF14]/30 space-y-3">
          <BarVideoBackdrop opacityClass="opacity-35" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h1 className="font-display text-base font-bold text-[#39FF14] flex items-center gap-2">
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>wwsmobile</span>
                <StarSparkle size={11} color="#00E5FF" />
              </h1>
              <p className="text-[11px] font-mono text-cyan-200 truncate">
                {activeAccount
                  ? `${activeAccount.phone} · ${activeAccount.email}`
                  : 'Chat en línea · Regístrate en MSNdigital para vincular tu número'}
              </p>
            </div>
            <a
              href={ECOSYSTEM_URLS.wwsmobile}
              target="_blank"
              rel="noopener noreferrer"
              title="Abrir wwsmobile.ai.studio"
              className="telemetry-btn min-h-[34px] px-2.5 py-1 rounded-md text-[11px] font-mono text-[#39FF14] flex items-center gap-1 shrink-0"
            >
              <span>Portal</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>

          <div className="relative z-10">
            <Search
              className="w-4 h-4 text-[#39FF14]/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="wws-search-input" className="sr-only">
              Buscar contacto o mensaje en wwsmobile
            </label>
            <input
              id="wws-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar contacto, teléfono o chat..."
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#040B14]/95 border border-[#39FF14]/35 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#39FF14]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#39FF14]/15">
          {visibleThreads.length === 0 ? (
            <div className="p-5 text-center space-y-3">
              <p className="text-sm font-medium text-slate-200">
                wwsmobile no reconoció "{searchQuery}" al instante.
              </p>
              <p className="text-xs text-cyan-200/85">
                El sistema central <strong className="text-[#00E5FF]">Sistemobile</strong> puede localizar contactos, correos MSNdigital, libros o nodos en toda la arquitectura.
              </p>
              <button
                type="button"
                data-testid="wws-fallback-sistemobile-btn"
                onClick={() => onSearchInSistemobile(searchQuery)}
                className="telemetry-btn-primary w-full min-h-[40px] px-3 py-2 rounded-lg text-xs font-mono font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Buscar en Sistemobile IA</span>
              </button>
            </div>
          ) : (
            visibleThreads.map((thread) => {
              const active = activeThread?.id === thread.id;
              const lastMsg = thread.messages[thread.messages.length - 1];
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => {
                    setSelectedThreadId(thread.id);
                    setMobileShowChat(true);
                  }}
                  className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0C262B]/90 shadow-[inset_0_0_16px_rgba(57,255,20,0.14)]'
                      : 'hover:bg-[#091A26]/80'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#04121B] border border-[#39FF14]/60 flex items-center justify-center shrink-0 text-[#39FF14] font-display font-bold text-sm">
                    {thread.contactName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white truncate">
                        {thread.contactName}
                      </span>
                      <span className="text-[11px] font-mono text-[#39FF14] shrink-0">
                        {lastMsg ? formatShortTime(lastMsg.timestampIso) : 'Ahora'}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-cyan-300 truncate">
                      {thread.status} · {thread.phone}
                    </div>
                    <p className="text-xs text-slate-300 truncate mt-0.5">
                      {lastMsg?.text || 'Conversación lista en wwsmobile'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Active Conversation Panel */}
      <section
        aria-label={`Chat wwsmobile con ${activeThread?.contactName || 'contacto'}`}
        className={`${
          mobileShowChat ? 'flex' : 'hidden md:flex'
        } flex-1 min-w-0 flex-col h-full min-h-0 bg-transparent`}
      >
        {/* Chat Header */}
        <div className="telemetry-bar px-4 lg:px-6 py-3 border-b border-[#39FF14]/30 flex items-center justify-between gap-3 shrink-0">
          <BarVideoBackdrop opacityClass="opacity-30" />

          <div className="relative z-10 flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileShowChat(false)}
              aria-label="Volver a contactos de wwsmobile"
              className="telemetry-btn md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="w-10 h-10 rounded-full bg-[#04121B] border border-[#39FF14]/70 flex items-center justify-center shrink-0 text-[#39FF14] font-display font-bold text-sm">
              {(activeThread?.contactName || 'WW').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-white flex items-center gap-1.5 truncate">
                <span className="truncate">{activeThread?.contactName}</span>
                <AiFlameStarLogo size={18} />
              </h2>
              <div className="text-xs font-mono text-[#39FF14] flex items-center gap-2 truncate">
                <span>{activeThread?.status}</span>
                <span aria-hidden="true">·</span>
                <span className="text-cyan-200 flex items-center gap-1">
                  <Phone className="w-3 h-3" aria-hidden="true" />
                  {activeThread?.phone}
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenMsnMail}
              className="telemetry-btn hidden sm:flex min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono text-cyan-200 items-center gap-1.5 cursor-pointer"
            >
              <span>MSNdigital</span>
            </button>
            <button
              type="button"
              onClick={() => onSearchInSistemobile(activeThread?.contactName || '')}
              className="telemetry-btn min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono text-[#00E5FF] flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sistemobile IA</span>
            </button>
          </div>
        </div>

        {/* Messages Stream */}
        <div
          data-testid="wws-message-stream"
          className="flex-1 overflow-y-auto px-4 lg:px-6 py-4 space-y-3"
        >
          {activeThread?.messages.map((msg) => {
            const isMe = msg.sender === 'me';
            return (
              <div
                key={msg.id}
                className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xl rounded-2xl px-4 py-2.5 border space-y-1 ${
                    isMe
                      ? 'bg-[#07291F]/92 border-[#39FF14]/55 text-[#E8FFF2]'
                      : 'bg-[#081526]/90 border-[#00E5FF]/35 text-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 text-[11px] font-mono">
                    <span className={isMe ? 'text-[#39FF14]' : 'text-[#00E5FF]'}>
                      {msg.senderName}
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {formatShortTime(msg.timestampIso)}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                    {msg.text}
                  </p>
                  {isMe && (
                    <div className="flex justify-end text-[#39FF14]">
                      <CheckCheck className="w-3.5 h-3.5" aria-label="Leído" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Message Composer */}
        <form
          onSubmit={handleSubmit}
          className="telemetry-bar px-4 lg:px-6 py-3 border-t border-[#39FF14]/30 flex items-center gap-2 shrink-0"
        >
          <BarVideoBackdrop opacityClass="opacity-30" />

          <label htmlFor="wws-message-input" className="sr-only">
            Escribe un mensaje en wwsmobile
          </label>
          <input
            id="wws-message-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Mensaje rápido en wwsmobile para ${activeThread?.contactName || 'contacto'}...`}
            className="relative z-10 flex-1 min-w-0 h-11 px-3.5 rounded-lg bg-[#040B14]/95 border border-[#39FF14]/40 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#39FF14]"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            data-testid="wws-send-btn"
            className="telemetry-btn-primary relative z-10 min-h-[44px] px-4 py-2 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>Enviar</span>
          </button>
        </form>
      </section>
    </div>
  );
}
