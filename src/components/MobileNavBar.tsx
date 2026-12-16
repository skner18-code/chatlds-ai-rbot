import {Box, Cpu, MessageCircle, MessageSquare, Server, Terminal} from 'lucide-react';
import {BarVideoBackdrop} from './BarVideoBackdrop.tsx';
import {StarSparkle} from './BrandLogos.tsx';
import type {WorkspaceTab} from './TopBar.tsx';

interface MobileNavBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
}

const ITEMS: Array<{id: WorkspaceTab; label: string; Icon: typeof MessageSquare}> = [
  {id: 'social', label: 'Chats', Icon: MessageSquare},
  {id: 'wwsmobile', label: 'WWS', Icon: MessageCircle},
  {id: 'sistemobile', label: 'Sistema', Icon: Cpu},
  {id: 'nodes', label: 'Nodos', Icon: Server},
  {id: 'builder', label: 'TDLib', Icon: Terminal},
  {id: 'xr', label: 'XR 3D', Icon: Box},
];

export function MobileNavBar({activeTab, onSelectTab}: MobileNavBarProps) {
  return (
    <nav
      aria-label="Navegación móvil"
      className="telemetry-bar md:hidden h-14 shrink-0 border-t border-cyan-400/35 grid grid-cols-6 items-center px-1 gap-1"
    >
      <BarVideoBackdrop opacityClass="opacity-40" />
      {ITEMS.map(({id, label, Icon}) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTab(id)}
            aria-current={active ? 'page' : undefined}
            className={`relative z-10 h-11 rounded-md flex flex-col items-center justify-center gap-0.5 text-[10px] font-mono font-medium transition-all ${
              active
                ? 'telemetry-btn-primary font-semibold'
                : 'telemetry-btn text-cyan-100'
            }`}
          >
            <div className="flex items-center gap-0.5">
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              {active && <StarSparkle size={8} color="#03101B" />}
            </div>
            <span className="truncate max-w-full px-0.5">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
