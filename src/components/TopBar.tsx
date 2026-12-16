import type {User} from 'firebase/auth';
import {LogIn, LogOut, Menu} from 'lucide-react';
import {BarVideoBackdrop} from './BarVideoBackdrop.tsx';
import {AiFlameStarLogo, AndroidEnvelopeLogo, StarSparkle} from './BrandLogos.tsx';
import type {MsnAccount} from '../utils/ecosystemLogic.ts';

export type WorkspaceTab =
  | 'social'
  | 'wwsmobile'
  | 'sistemobile'
  | 'nodes'
  | 'builder'
  | 'xr';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onGoHome?: () => void;
  onOpenMenu?: () => void;
  menuOpen?: boolean;
  msnAccount: MsnAccount | null;
  onSignOutMsn: () => void;
  user: User | null;
  authReady: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{id: WorkspaceTab; label: string}> = [
  {id: 'social', label: 'Mensajes'},
  {id: 'wwsmobile', label: 'wwsmobile'},
  {id: 'sistemobile', label: 'Sistemobile'},
  {id: 'nodes', label: 'Monitor de Nodos'},
  {id: 'builder', label: 'TDLib Builder'},
  {id: 'xr', label: 'Estudio XR 3D'},
];

export function TopBar({
  activeTab,
  onSelectTab,
  onGoHome,
  onOpenMenu,
  menuOpen = false,
  msnAccount,
  onSignOutMsn,
  user,
  authReady,
  onSignIn,
  onSignOut,
}: TopBarProps) {
  return (
    <header className="telemetry-bar h-14 shrink-0 border-b border-cyan-400/35 px-3 sm:px-4 lg:px-5 flex items-center justify-between gap-2 lg:gap-4">
      <BarVideoBackdrop opacityClass="opacity-40" />

      <a
        href="#inicio"
        onClick={(e) => {
          e.preventDefault();
          if (onGoHome) {
            onGoHome();
          } else {
            onSelectTab('social');
          }
        }}
        title="Volver a la página de inicio"
        className="relative z-10 font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 no-underline hover:no-underline flex items-center gap-1.5 sm:gap-2 drop-shadow-[0_0_10px_rgba(0,229,255,0.45)]"
      >
        <AndroidEnvelopeLogo size={24} />
        <span>ChaTLDigital</span>
        <AiFlameStarLogo size={18} />
        <StarSparkle size={11} color="#67E8F9" />
      </a>

      <nav
        aria-label="Navegación principal"
        className="relative z-10 hidden md:flex items-center gap-1.5 lg:gap-2 overflow-x-auto"
      >
        {onGoHome && (
          <button
            type="button"
            onClick={onGoHome}
            className="telemetry-btn text-[#39FF14] min-h-[34px] px-2.5 py-1 rounded-md text-xs font-mono tracking-wide whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer transition-all"
          >
            <span>Inicio</span>
          </button>
        )}
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-mono tracking-wide whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer transition-all ${
                active
                  ? 'telemetry-btn-primary font-semibold'
                  : 'telemetry-btn text-cyan-100'
              }`}
            >
              {active && <StarSparkle size={10} color="#03101B" />}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="relative z-10 flex items-center gap-2 shrink-0">
        {msnAccount ? (
          <button
            type="button"
            onClick={onSignOutMsn}
            aria-label={`Cerrar sesión MSNdigital de ${msnAccount.email}`}
            className="telemetry-btn min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-mono font-medium text-[#39FF14] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <StarSparkle size={10} color="#39FF14" />
            <span className="max-w-[130px] truncate">{msnAccount.email}</span>
            <LogOut className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
          </button>
        ) : user ? (
          <button
            type="button"
            onClick={onSignOut}
            aria-label={`Cerrar sesión de ${user.displayName || user.email || 'usuario'}`}
            className="telemetry-btn min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <StarSparkle size={10} color="#39FF14" />
            <span className="max-w-[110px] sm:max-w-[140px] truncate">
              {user.displayName || user.email || 'Conectado'}
            </span>
            <LogOut className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            disabled={!authReady}
            onClick={onSignIn}
            className="telemetry-btn-primary min-h-[36px] px-3 py-1.5 rounded-md disabled:opacity-60 text-xs font-mono font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Conectar Google</span>
            <StarSparkle size={10} color="#03101B" />
          </button>
        )}

        {onOpenMenu && (
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Abrir menú de tres líneas y Ajustes"
            aria-expanded={menuOpen}
            data-testid="topbar-menu-btn"
            title="Menú y Ajustes"
            className="telemetry-btn min-h-[38px] min-w-[38px] px-2.5 py-1.5 rounded-md flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Menu className="w-4 h-4 text-[#00E5FF]" aria-hidden="true" />
            <span className="hidden xl:inline text-xs font-mono text-cyan-100">Menú</span>
          </button>
        )}
      </div>
    </header>
  );
}
