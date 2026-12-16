import {useEffect, useState} from 'react';
import {
  BookOpen,
  Bot,
  Cpu,
  ExternalLink,
  Inbox,
  Mail,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {BarVideoBackdrop} from './BarVideoBackdrop.tsx';
import {AiFlameStarLogo, AndroidEnvelopeLogo, StarSparkle} from './BrandLogos.tsx';
import type {WorkspaceTab} from './TopBar.tsx';
import {
  ECOSYSTEM_TOPICS,
  ECOSYSTEM_URLS,
  SEED_LIBRARY_BOOKS,
} from '../data/ecosystemSeed.ts';
import {askSxcanerSuperagent} from '../services/ecosystemClient.ts';
import {
  type DigitalLibraryBook,
  type EcosystemTopic,
  type MsnAccount,
  type MsnMailMessage,
  type SistemobileSearchItem,
  filterLibraryBooks,
  getTimeBasedAiGreeting,
} from '../utils/ecosystemLogic.ts';

export type SistemobileSubTab = 'search' | 'msn' | 'library' | 'sxcaner';

interface SistemobileHubViewProps {
  subTab: SistemobileSubTab;
  onChangeSubTab: (tab: SistemobileSubTab) => void;
  activeAccount: MsnAccount | null;
  searchQuery: string;
  onChangeSearchQuery: (q: string) => void;
  searchResults: SistemobileSearchItem[];
  searchAiInsight: string;
  searchBusy: boolean;
  onRunSearch: (q: string) => Promise<void>;
  mails: MsnMailMessage[];
  onSendMail: (input: {to: string; subject: string; body: string}) => Promise<{ok: boolean; error?: string}>;
  onNavigateTarget: (tab: WorkspaceTab, subTab?: SistemobileSubTab) => void;
  onShareBookToChat: (book: DigitalLibraryBook) => void;
  onOpenBookInBuilder: (book: DigitalLibraryBook) => void;
}

const SOURCE_LABELS: Record<SistemobileSearchItem['source'], string> = {
  wwsmobile: 'wwsmobile',
  msndigital: 'MSNdigital',
  libreria: 'Librería Digital',
  chatld: 'ChaTLD SAI',
  nodos: 'Monitor de Nodos',
  sxcore: 'SXcore LaB',
};

export function SistemobileHubView({
  subTab,
  onChangeSubTab,
  activeAccount,
  searchQuery,
  onChangeSearchQuery,
  searchResults,
  searchAiInsight,
  searchBusy,
  onRunSearch,
  mails,
  onSendMail,
  onNavigateTarget,
  onShareBookToChat,
  onOpenBookInBuilder,
}: SistemobileHubViewProps) {
  // MSNdigital Mail compose state
  const [selectedMailId, setSelectedMailId] = useState<string>(mails[0]?.id || '');
  const [composeOpen, setComposeOpen] = useState(false);
  const [mailTo, setMailTo] = useState('sxcaner@msndigital.com');
  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');
  const [mailFeedback, setMailFeedback] = useState<string | null>(null);

  // Digital Library state
  const [topicFilter, setTopicFilter] = useState<EcosystemTopic | 'all'>('all');
  const [libraryQuery, setLibraryQuery] = useState('');
  const [selectedBookId, setSelectedBookId] = useState<string>(SEED_LIBRARY_BOOKS[0].id);

  // SXcaner Superagent chat state
  const greeting = getTimeBasedAiGreeting(new Date().getHours(), activeAccount?.fullName);
  const [sxMessages, setSxMessages] = useState<Array<{id: string; role: 'user' | 'ai'; text: string; mode?: string}>>([
    {
      id: 'sx-welcome',
      role: 'ai',
      text: `${greeting.headline}. ${greeting.companionNote}`,
      mode: 'SXcore LaB',
    },
  ]);
  const [sxInput, setSxInput] = useState('');
  const [sxBusy, setSxBusy] = useState(false);

  useEffect(() => {
    if (!selectedMailId && mails[0]) {
      setSelectedMailId(mails[0].id);
    }
  }, [mails, selectedMailId]);

  const selectedMail = mails.find((m) => m.id === selectedMailId) ?? mails[0];
  const filteredBooks = filterLibraryBooks(SEED_LIBRARY_BOOKS, topicFilter, libraryQuery);
  const selectedBook =
    SEED_LIBRARY_BOOKS.find((b) => b.id === selectedBookId) ?? filteredBooks[0] ?? SEED_LIBRARY_BOOKS[0];

  const handleSearchForm = (e: React.FormEvent) => {
    e.preventDefault();
    void onRunSearch(searchQuery);
  };

  const handleComposeMail = async (e: React.FormEvent) => {
    e.preventDefault();
    setMailFeedback(null);
    const res = await onSendMail({
      to: mailTo,
      subject: mailSubject,
      body: mailBody,
    });
    if (!res.ok) {
      setMailFeedback(res.error || 'No se pudo enviar el correo.');
      return;
    }
    setMailSubject('');
    setMailBody('');
    setComposeOpen(false);
    setMailFeedback('Correo enviado mediante MSNdigital (@msndigital.com).');
  };

  const handleAskSxcaner = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || sxBusy) return;
    setSxMessages((prev) => [...prev, {id: `u-${Date.now()}`, role: 'user', text: clean}]);
    setSxInput('');
    setSxBusy(true);
    try {
      const res = await askSxcanerSuperagent({
        prompt: clean,
        userEmail: activeAccount?.email,
        userName: activeAccount?.fullName,
      });
      setSxMessages((prev) => [
        ...prev,
        {id: `ai-${Date.now()}`, role: 'ai', text: res.reply, mode: res.mode},
      ]);
    } finally {
      setSxBusy(false);
    }
  };

  return (
    <div
      data-testid="sistemobile-hub-view"
      className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5"
    >
      {/* Top Ecosystem Master Header */}
      <section className="telemetry-bar rounded-xl border border-[#00E5FF]/40 bg-[#061221]/90 p-4 sm:p-5 space-y-4">
        <BarVideoBackdrop opacityClass="opacity-30" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <AndroidEnvelopeLogo size={26} />
              <h1 className="font-display text-lg sm:text-xl font-bold neon-text-cyan">
                Sistemobile · Núcleo Central SXcore LaB
              </h1>
              <AiFlameStarLogo size={20} />
            </div>
            <p className="text-xs sm:text-sm text-slate-200">
              Sistema central que coordina buscador IA rápido, correo <span className="font-mono text-[#39FF14]">MSNdigital</span>, <span className="font-mono text-[#39FF14]">wwsmobile</span>, <span className="font-mono text-amber-300">Librería Digital</span> y al superagente <span className="font-mono text-[#00E5FF]">SXcaner</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={ECOSYSTEM_URLS.sistemobile}
              target="_blank"
              rel="noopener noreferrer"
              className="telemetry-btn min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono text-[#00E5FF] flex items-center gap-1.5"
            >
              <span>sistemobile.ai.studio</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            <a
              href={ECOSYSTEM_URLS.msnDigital}
              target="_blank"
              rel="noopener noreferrer"
              className="telemetry-btn min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono text-[#39FF14] flex items-center gap-1.5"
            >
              <span>msn-digital.ai.studio</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            <a
              href={ECOSYSTEM_URLS.wwsmobile}
              target="_blank"
              rel="noopener noreferrer"
              className="telemetry-btn min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono text-amber-300 flex items-center gap-1.5"
            >
              <span>wwsmobile.ai.studio</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Módulos de Sistemobile"
          className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2"
        >
          {(
            [
              {id: 'search', label: 'Buscador IA Sistemobile', Icon: Search},
              {id: 'msn', label: `MSNdigital (${mails.length})`, Icon: Mail},
              {id: 'library', label: 'Librería Digital', Icon: BookOpen},
              {id: 'sxcaner', label: 'Superagente SXcaner', Icon: Bot},
            ] as const
          ).map(({id, label, Icon}) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`sistemobile-tab-${id}`}
                onClick={() => onChangeSubTab(id)}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-mono flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  active
                    ? 'telemetry-btn-primary font-bold'
                    : 'telemetry-btn text-cyan-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* SUB-TAB 1: SISTEMOBILE CENTRAL AI SEARCH */}
      {subTab === 'search' && (
        <section aria-label="Buscador central Sistemobile" className="space-y-4">
          <form
            onSubmit={handleSearchForm}
            className="telemetry-card rounded-xl bg-[#071322]/90 p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#00E5FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <label htmlFor="sistemobile-search-input" className="sr-only">
                  Buscar en todo el ecosistema Sistemobile
                </label>
                <input
                  id="sistemobile-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onChangeSearchQuery(e.target.value)}
                  placeholder="Busca contactos wwsmobile, correos @msndigital.com, libros TDLib, SXcore LaB o nodos..."
                  className="w-full h-11 pl-10 pr-4 rounded-lg bg-[#040A14] border border-[#00E5FF]/45 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#39FF14]"
                />
              </div>
              <button
                type="submit"
                disabled={searchBusy}
                data-testid="sistemobile-search-submit"
                className="telemetry-btn-primary min-h-[44px] px-5 py-2 rounded-lg text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Cpu className="w-4 h-4" aria-hidden="true" />
                <span>{searchBusy ? 'Buscando...' : 'Buscar con Sistemobile'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="text-slate-400">Temas rápidos:</span>
              {ECOSYSTEM_TOPICS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    onChangeSearchQuery(t.label);
                    void onRunSearch(t.label);
                  }}
                  className="telemetry-btn px-2.5 py-1 rounded text-[11px] text-cyan-200 cursor-pointer"
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="rounded-lg border border-[#39FF14]/35 bg-[#04141B]/90 px-3.5 py-2.5 text-xs text-emerald-200 flex items-start gap-2">
              <Bot className="w-4 h-4 text-[#39FF14] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{searchAiInsight}</span>
            </div>
          </form>

          <div
            data-testid="sistemobile-search-results"
            className="grid grid-cols-1 md:grid-cols-2 gap-3.5"
          >
            {searchResults.map((item) => (
              <article
                key={item.id}
                className="telemetry-card rounded-xl bg-[#071220]/90 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-[#39FF14] font-semibold">
                      {SOURCE_LABELS[item.source]}
                    </span>
                    {item.topic && <span className="text-cyan-300">{item.topic}</span>}
                  </div>
                  <h2 className="font-display text-base font-bold text-white">{item.title}</h2>
                  <p className="text-xs font-mono text-cyan-200/90">{item.subtitle}</p>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.snippet}</p>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (item.targetTab === 'sistemobile' && item.targetSubTab === 'library' && item.targetId) {
                        setSelectedBookId(item.targetId);
                      }
                      if (item.targetTab === 'sistemobile' && item.targetSubTab === 'msn' && item.targetId) {
                        setSelectedMailId(item.targetId);
                      }
                      onNavigateTarget(item.targetTab, item.targetSubTab);
                    }}
                    className="telemetry-btn min-h-[34px] px-3 py-1 rounded-md text-xs font-mono text-[#00E5FF] cursor-pointer"
                  >
                    Abrir en {SOURCE_LABELS[item.source]}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* SUB-TAB 2: MSNDIGITAL INBOX & 2F/AI LOG */}
      {subTab === 'msn' && (
        <section
          aria-label="Buzón MSNdigital @msndigital.com"
          className="grid grid-cols-1 lg:grid-cols-12 gap-4"
        >
          <div className="lg:col-span-5 telemetry-card rounded-xl bg-[#071220]/90 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <Inbox className="w-4 h-4 text-[#00E5FF]" aria-hidden="true" />
                  <span>Bandeja MSNdigital</span>
                </h2>
                <p className="text-xs font-mono text-[#39FF14] truncate">
                  {activeAccount?.email || 'henry@msndigital.com'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposeOpen((v) => !v)}
                className="telemetry-btn-primary min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono font-bold cursor-pointer"
              >
                {composeOpen ? 'Cerrar' : 'Redactar'}
              </button>
            </div>

            {mailFeedback && (
              <p className="text-xs font-mono text-[#39FF14]">{mailFeedback}</p>
            )}

            <div className="divide-y divide-cyan-500/20 max-h-[420px] overflow-y-auto">
              {mails.map((mail) => {
                const active = selectedMail?.id === mail.id;
                return (
                  <button
                    key={mail.id}
                    type="button"
                    onClick={() => {
                      setSelectedMailId(mail.id);
                      setComposeOpen(false);
                    }}
                    className={`w-full text-left py-3 px-2.5 rounded-lg transition-colors cursor-pointer ${
                      active ? 'bg-[#0C223B]/90' : 'hover:bg-[#09182B]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-cyan-300 truncate">{mail.from}</span>
                      <span className="text-[#FACC15] shrink-0">
                        {mail.category === '2f-ai' ? '2F/AI' : mail.category}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-white truncate mt-0.5">
                      {mail.subject}
                    </div>
                    <p className="text-xs text-slate-300 truncate mt-0.5">{mail.body}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 telemetry-card rounded-xl bg-[#071220]/90 p-5 space-y-4">
            {composeOpen ? (
              <form onSubmit={handleComposeMail} className="space-y-3">
                <h3 className="font-display text-base font-bold text-[#00E5FF]">
                  Nuevo correo digital (@msndigital.com)
                </h3>
                <div>
                  <label htmlFor="msn-compose-to" className="block text-xs font-mono text-cyan-200 mb-1">
                    Para (@msndigital.com)
                  </label>
                  <input
                    id="msn-compose-to"
                    type="text"
                    value={mailTo}
                    onChange={(e) => setMailTo(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#040A14] border border-cyan-500/40 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label htmlFor="msn-compose-subject" className="block text-xs font-mono text-cyan-200 mb-1">
                    Asunto
                  </label>
                  <input
                    id="msn-compose-subject"
                    type="text"
                    value={mailSubject}
                    onChange={(e) => setMailSubject(e.target.value)}
                    placeholder="Ej. Sincronización SXcore LaB"
                    className="w-full h-10 px-3 rounded-lg bg-[#040A14] border border-cyan-500/40 text-sm text-white"
                  />
                </div>
                <div>
                  <label htmlFor="msn-compose-body" className="block text-xs font-mono text-cyan-200 mb-1">
                    Mensaje
                  </label>
                  <textarea
                    id="msn-compose-body"
                    rows={5}
                    value={mailBody}
                    onChange={(e) => setMailBody(e.target.value)}
                    placeholder="Escribe el contenido para la red MSNdigital..."
                    className="w-full p-3 rounded-lg bg-[#040A14] border border-cyan-500/40 text-sm text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="telemetry-btn-primary min-h-[40px] px-4 py-2 rounded-lg text-xs font-mono font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Enviar por MSNdigital</span>
                </button>
              </form>
            ) : selectedMail ? (
              <div className="space-y-4">
                <div className="border-b border-cyan-500/25 pb-3 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-cyan-300">
                    <span>De: {selectedMail.from}</span>
                    {selectedMail.category === '2f-ai' && (
                      <span className="text-[#39FF14] flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        Verificación 2F/AI
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">
                    {selectedMail.subject}
                  </h3>
                  <div className="text-xs font-mono text-slate-400">
                    Para: {selectedMail.to}
                  </div>
                </div>
                <p className="text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">
                  {selectedMail.body}
                </p>
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateTarget('wwsmobile')}
                    className="telemetry-btn min-h-[38px] px-3.5 py-2 rounded-md text-xs font-mono text-[#39FF14] flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Continuar en wwsmobile</span>
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-300">Selecciona un correo de MSNdigital para leerlo.</p>
            )}
          </div>
        </section>
      )}

      {/* SUB-TAB 3: LIBRERÍA DIGITAL */}
      {subTab === 'library' && (
        <section
          aria-label="Librería Digital ChaTLD SAI"
          className="space-y-4"
        >
          <div className="telemetry-card rounded-xl bg-[#071220]/90 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTopicFilter('all')}
                className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-mono cursor-pointer ${
                  topicFilter === 'all' ? 'telemetry-btn-primary font-bold' : 'telemetry-btn text-cyan-100'
                }`}
              >
                Todos
              </button>
              {ECOSYSTEM_TOPICS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTopicFilter(t.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-mono cursor-pointer ${
                    topicFilter === t.id ? 'telemetry-btn-primary font-bold' : 'telemetry-btn text-cyan-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search
                className="w-4 h-4 text-cyan-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="library-filter-input" className="sr-only">
                Filtrar libros de la Librería Digital
              </label>
              <input
                id="library-filter-input"
                type="search"
                value={libraryQuery}
                onChange={(e) => setLibraryQuery(e.target.value)}
                placeholder="Buscar libro o guía técnica..."
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#040A14] border border-cyan-500/40 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#39FF14]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 space-y-2.5">
              {filteredBooks.map((book) => {
                const active = selectedBook?.id === book.id;
                return (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => setSelectedBookId(book.id)}
                    className={`w-full text-left telemetry-card rounded-xl p-4 space-y-1.5 transition-all cursor-pointer ${
                      active ? 'bg-[#0C2138]/95 border-[#39FF14]/70' : 'bg-[#071220]/88 hover:bg-[#0A1A2E]/90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-[#39FF14]">{book.topic}</span>
                      <span className="text-slate-400 tabular-nums">{book.pages} págs.</span>
                    </div>
                    <h3 className="font-display text-sm font-bold text-white">{book.title}</h3>
                    <p className="text-xs text-slate-300 line-clamp-2">{book.summary}</p>
                  </button>
                );
              })}
            </div>

            {selectedBook && (
              <article className="lg:col-span-7 telemetry-card rounded-xl bg-[#071220]/92 p-5 space-y-4">
                <div className="space-y-1 border-b border-cyan-500/25 pb-3">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-cyan-300">
                    <span>Tema: {selectedBook.topic}</span>
                    <span>{selectedBook.author} · {selectedBook.pages} págs.</span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-white">
                    {selectedBook.title}
                  </h2>
                </div>

                <p className="text-sm text-slate-100 leading-relaxed">{selectedBook.content}</p>

                {selectedBook.scriptCommand && (
                  <pre className="p-3.5 rounded-lg bg-[#040A14] border border-cyan-500/35 font-mono text-xs text-cyan-300 overflow-x-auto">
                    {selectedBook.scriptCommand}
                  </pre>
                )}

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => onShareBookToChat(selectedBook)}
                    className="telemetry-btn-primary min-h-[38px] px-4 py-2 rounded-md text-xs font-mono font-bold cursor-pointer"
                  >
                    Compartir en ChaTLD SAI
                  </button>
                  {selectedBook.scriptCommand && (
                    <button
                      type="button"
                      onClick={() => onOpenBookInBuilder(selectedBook)}
                      className="telemetry-btn min-h-[38px] px-4 py-2 rounded-md text-xs font-mono text-[#39FF14] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Abrir en TDLib Builder</span>
                    </button>
                  )}
                </div>
              </article>
            )}
          </div>
        </section>
      )}

      {/* SUB-TAB 4: SUPERAGENTE SXCANER · SXCORE LAB */}
      {subTab === 'sxcaner' && (
        <section
          aria-label="Superagente AI SXcaner de SXcore LaB"
          className="telemetry-card rounded-xl bg-[#071220]/92 p-5 space-y-4 max-w-4xl"
        >
          <div className="flex items-center justify-between gap-3 flex-wrap border-b border-cyan-500/25 pb-3">
            <div className="flex items-center gap-2.5">
              <AiFlameStarLogo size={26} />
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  Superagente SXcaner · SXcore LaB
                </h2>
                <p className="text-xs font-mono text-[#39FF14]">
                  {greeting.salutation} · Modelo gratuito gemini-4-hydrogen / respaldo local
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                '¿Cuál es mi código 2F/AI?',
                'Estado de nodos y TDLib JSONJava',
                'Resumen de wwsmobile y Sistemobile',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => void handleAskSxcaner(preset)}
                  className="telemetry-btn px-2.5 py-1.5 rounded-md text-xs font-mono text-cyan-200 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
            {sxMessages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl p-3.5 border ${
                  m.role === 'user'
                    ? 'bg-[#08221D]/85 border-[#39FF14]/45 ml-8'
                    : 'bg-[#05101F]/90 border-[#00E5FF]/35 mr-8'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono mb-1">
                  <span className={m.role === 'user' ? 'text-[#39FF14]' : 'text-[#00E5FF]'}>
                    {m.role === 'user' ? activeAccount?.email || 'Usuario' : 'Superagente SXcaner'}
                  </span>
                  {m.mode && <span className="text-slate-400">{m.mode}</span>}
                </div>
                <p className="text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">{m.text}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAskSxcaner(sxInput);
            }}
            className="flex items-center gap-2"
          >
            <label htmlFor="sxcaner-chat-input" className="sr-only">
              Pregunta al superagente SXcaner
            </label>
            <input
              id="sxcaner-chat-input"
              type="text"
              value={sxInput}
              onChange={(e) => setSxInput(e.target.value)}
              placeholder="Consulta a SXcaner sobre 2F/AI, wwsmobile, Sistemobile o TDLib..."
              className="flex-1 h-11 px-3.5 rounded-lg bg-[#040A14] border border-[#00E5FF]/45 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#39FF14]"
            />
            <button
              type="submit"
              disabled={sxBusy || !sxInput.trim()}
              className="telemetry-btn-primary min-h-[44px] px-4 py-2 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{sxBusy ? 'Pensando...' : 'Consultar'}</span>
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
