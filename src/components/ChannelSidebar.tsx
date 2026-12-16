import {useState} from 'react';
import {Plus, Search, X} from 'lucide-react';
import {BarVideoBackdrop} from './BarVideoBackdrop.tsx';
import {AndroidEnvelopeLogo, StarSparkle} from './BrandLogos.tsx';
import {AVATAR_PATHS} from '../data/seedData.ts';
import {
  type ChannelKind,
  type SocialChannel,
  filterChannels,
  validateChannelInput,
} from '../utils/socialLogic.ts';

interface ChannelSidebarProps {
  channels: SocialChannel[];
  activeChannelId: string;
  onSelectChannel: (channelId: string) => void;
  onCreateChannel: (input: {title: string; kind: ChannelKind; description: string}) => void;
}

const KIND_FILTERS: Array<{id: ChannelKind | 'all'; label: string}> = [
  {id: 'all', label: 'Todos'},
  {id: 'channel', label: 'Canales'},
  {id: 'group', label: 'Grupos'},
  {id: 'direct', label: 'Directos'},
];

const KIND_LABELS: Record<ChannelKind, string> = {
  channel: 'Canal',
  group: 'Grupo',
  direct: 'Directo',
};

export function ChannelSidebar({
  channels,
  activeChannelId,
  onSelectChannel,
  onCreateChannel,
}: ChannelSidebarProps) {
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<ChannelKind | 'all'>('all');
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<ChannelKind>('channel');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const visibleChannels = filterChannels(channels, kindFilter, search);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateChannelInput({title, kind, description});
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setFormError(null);
    onCreateChannel({
      title: res.title,
      kind: res.kind,
      description: res.description,
    });
    setTitle('');
    setDescription('');
    setCreating(false);
  };

  return (
    <aside
      aria-label="Lista de canales y chats"
      className="w-full md:w-[300px] lg:w-[320px] shrink-0 bg-[#0A1322]/84 border-r border-cyan-400/25 flex flex-col h-full min-h-0"
    >
      <div className="telemetry-bar p-4 border-b border-cyan-400/25 space-y-3">
        <BarVideoBackdrop opacityClass="opacity-35" />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
            <AndroidEnvelopeLogo size={22} />
            <span>Conversaciones</span>
            <StarSparkle size={12} color="#39FF14" />
          </h2>
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            aria-expanded={creating}
            aria-label={creating ? 'Cerrar formulario de nuevo canal' : 'Crear nuevo canal'}
            className="telemetry-btn min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {creating ? <X className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" /> : <Plus className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />}
            <span>{creating ? 'Cancelar' : 'Nuevo canal'}</span>
          </button>
        </div>

        <div className="relative z-10">
          <Search
            className="w-4 h-4 text-cyan-300/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="channel-search-input" className="sr-only">
            Buscar canales o grupos
          </label>
          <input
            id="channel-search-input"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar canal, grupo o script..."
            className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#050C17]/90 border border-cyan-500/35 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-300"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filtrar conversaciones"
          className="relative z-10 grid grid-cols-4 gap-1 p-1 bg-[#050C17]/85 rounded-lg border border-cyan-500/30"
        >
          {KIND_FILTERS.map((tab) => {
            const active = kindFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setKindFilter(tab.id)}
                className={`min-h-[32px] px-1.5 py-1 text-xs font-mono rounded-md whitespace-nowrap transition-all ${
                  active
                    ? 'telemetry-btn-primary font-semibold'
                    : 'text-cyan-100/80 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {creating && (
        <form
          onSubmit={handleCreateSubmit}
          className="p-4 border-b border-cyan-500/25 bg-[#081222]/92 space-y-3"
        >
          <div>
            <label htmlFor="new-channel-title" className="block text-xs font-medium text-cyan-200 mb-1">
              Nombre del canal
            </label>
            <input
              id="new-channel-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. TDLib Kotlin Coroutines"
              className="w-full h-10 px-3 rounded-lg bg-[#040911] border border-cyan-500/40 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-300"
            />
          </div>
          <div>
            <label htmlFor="new-channel-kind" className="block text-xs font-medium text-cyan-200 mb-1">
              Tipo
            </label>
            <select
              id="new-channel-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as ChannelKind)}
              className="w-full h-10 px-3 rounded-lg bg-[#040911] border border-cyan-500/40 text-sm text-white focus:outline-none focus:border-cyan-300"
            >
              <option value="channel">Canal de difusión</option>
              <option value="group">Grupo de desarrollo</option>
              <option value="direct">Hilo directo</option>
            </select>
          </div>
          <div>
            <label htmlFor="new-channel-desc" className="block text-xs font-medium text-cyan-200 mb-1">
              Descripción
            </label>
            <input
              id="new-channel-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tema del canal..."
              className="w-full h-10 px-3 rounded-lg bg-[#040911] border border-cyan-500/40 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-300"
            />
          </div>
          {formError && (
            <p role="alert" className="text-xs text-rose-400">
              {formError}
            </p>
          )}
          <button
            type="submit"
            className="telemetry-btn-primary w-full min-h-[40px] px-4 py-2 rounded-md text-sm font-mono font-semibold"
          >
            Crear canal
          </button>
        </form>
      )}

      <div className="flex-1 overflow-y-auto divide-y divide-cyan-500/15">
        {visibleChannels.length === 0 ? (
          <div className="p-6 text-center space-y-2">
            <p className="text-sm text-slate-300">No hay canales con ese filtro.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setKindFilter('all');
              }}
              className="telemetry-btn px-3 py-1.5 rounded-md text-xs font-mono"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          visibleChannels.map((ch) => {
            const active = ch.id === activeChannelId;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChannel(ch.id)}
                className={`w-full text-left px-4 py-3.5 flex items-center gap-3 transition-colors ${
                  active
                    ? 'bg-[#0F233A]/90 border-l-2 border-l-cyan-300 shadow-[inset_0_0_16px_rgba(0,229,255,0.14)]'
                    : 'hover:bg-[#0D1A2D]/80'
                }`}
              >
                <div className="w-11 h-11 rounded-full overflow-hidden bg-slate-800 shrink-0 border border-cyan-400/50 shadow-[0_0_10px_rgba(0,229,255,0.2)]">
                  <img
                    src={AVATAR_PATHS[ch.avatarKey]}
                    alt={ch.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white truncate">
                      {ch.title}
                    </span>
                    {ch.unreadCount > 0 && (
                      <span className="text-xs font-mono tabular-nums text-cyan-300 shrink-0 flex items-center gap-1">
                        <StarSparkle size={10} color="#39FF14" />
                        {ch.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-300 flex items-center gap-1.5 truncate mt-0.5">
                    <span>{KIND_LABELS[ch.kind]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{ch.memberCount} miembros</span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
