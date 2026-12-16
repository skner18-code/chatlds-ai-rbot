import {useEffect, useState} from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bot,
  Box,
  Check,
  Cpu,
  Home,
  MessageCircle,
  MessageSquare,
  Palette,
  Server,
  Settings,
  Terminal,
  X,
} from 'lucide-react';
import {
  NEON_BACKGROUND_THEMES,
  type NeonBackgroundThemeId,
  getNeonThemeMeta,
} from '../utils/backgroundThemes.ts';
import type {SistemobileSubTab} from './SistemobileHubView.tsx';
import type {WorkspaceTab} from './TopBar.tsx';
import {StarSparkle} from './BrandLogos.tsx';

interface HamburgerSettingsMenuProps {
  open: boolean;
  onClose: () => void;
  activeTheme: NeonBackgroundThemeId;
  onSelectTheme: (theme: NeonBackgroundThemeId) => void;
  showLanding: boolean;
  activeTab: WorkspaceTab;
  onGoHome: () => void;
  onNavigate: (tab: WorkspaceTab, subTab?: SistemobileSubTab) => void;
}

export function HamburgerSettingsMenu({
  open,
  onClose,
  activeTheme,
  onSelectTheme,
  showLanding,
  activeTab,
  onGoHome,
  onNavigate,
}: HamburgerSettingsMenuProps) {
  const [panelView, setPanelView] = useState<'menu' | 'settings'>('menu');

  useEffect(() => {
    if (!open) {
      setPanelView('menu');
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeMeta = getNeonThemeMeta(activeTheme);

  const navShortcuts: Array<{
    id: string;
    label: string;
    tab: WorkspaceTab;
    subTab?: SistemobileSubTab;
    Icon: typeof MessageSquare;
  }> = [
    {id: 'social', label: 'ChaTLD · Mensajes', tab: 'social', Icon: MessageSquare},
    {id: 'wwsmobile', label: 'wwsmobile Chat', tab: 'wwsmobile', Icon: MessageCircle},
    {id: 'sistemobile', label: 'Sistemobile Central', tab: 'sistemobile', subTab: 'search', Icon: Cpu},
    {id: 'library', label: 'Biblioteca Digital', tab: 'sistemobile', subTab: 'library', Icon: BookOpen},
    {id: 'sxcaner', label: 'Scaner★ · Superagente', tab: 'sistemobile', subTab: 'sxcaner', Icon: Bot},
    {id: 'nodes', label: 'Monitor de Nodos', tab: 'nodes', Icon: Server},
    {id: 'builder', label: 'TDLib Builder', tab: 'builder', Icon: Terminal},
    {id: 'xr', label: 'Estudio XR 3D', tab: 'xr', Icon: Box},
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Menú principal y Ajustes"
      data-testid="hamburger-menu-drawer"
    >
      {/* Translucent backdrop so user can preview neon background changes live */}
      <div
        className="fixed inset-0 bg-[#02070F]/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-sm h-full bg-[#050E1B]/95 border-l border-[#00E5FF]/45 shadow-[-12px_0_40px_rgba(0,229,255,0.22)] flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-cyan-500/30 flex items-center justify-between gap-3 bg-[#040B16]">
          <div className="min-w-0">
            <div className="font-display text-base font-bold text-white flex items-center gap-2">
              {panelView === 'settings' ? (
                <>
                  <Settings className="w-4 h-4 text-[#39FF14]" aria-hidden="true" />
                  <span>Ajustes</span>
                </>
              ) : (
                <>
                  <span className="neon-text-cyan">chaTLD</span>
                  <span aria-hidden="true">💻💬</span>
                  <StarSparkle size={11} color="#39FF14" />
                </>
              )}
            </div>
            <p className="text-[11px] font-mono text-cyan-300/85 truncate">
              {panelView === 'settings'
                ? 'Fondos neón animados · localStorage'
                : 'ChaTLDS AI rBot ★ · Menú'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="telemetry-btn min-h-[38px] min-w-[38px] rounded-md flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-cyan-200" aria-hidden="true" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {panelView === 'menu' ? (
            <>
              {/* Ajustes Entry Button inside the Three-Line Menu */}
              <div className="space-y-2">
                <button
                  type="button"
                  data-testid="menu-settings-btn"
                  onClick={() => setPanelView('settings')}
                  className="telemetry-btn-primary w-full min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-mono font-bold flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Settings className="w-4 h-4" aria-hidden="true" />
                    <span>Ajustes</span>
                  </span>
                  <span className="text-[11px] font-normal opacity-90 truncate max-w-[140px]">
                    {activeMeta.name}
                  </span>
                </button>
              </div>

              {/* Navigation Links */}
              <div className="space-y-2 pt-2 border-t border-cyan-500/20">
                <div className="text-xs font-mono text-cyan-300/90 px-1">
                  Navegación del ecosistema
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onGoHome();
                    onClose();
                  }}
                  className={`w-full min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-mono flex items-center gap-2.5 cursor-pointer transition-all ${
                    showLanding
                      ? 'telemetry-btn-primary font-bold'
                      : 'telemetry-btn text-cyan-100'
                  }`}
                >
                  <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Inicio · Acceso MSNdigital</span>
                </button>

                <div className="space-y-1.5">
                  {navShortcuts.map(({id, label, tab, subTab, Icon}) => {
                    const isCurrent = !showLanding && activeTab === tab && !subTab;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          onNavigate(tab, subTab);
                          onClose();
                        }}
                        className={`w-full min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-mono flex items-center gap-2.5 cursor-pointer transition-all ${
                          isCurrent
                            ? 'telemetry-btn-primary font-bold'
                            : 'telemetry-btn text-slate-100'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0 text-[#00E5FF]" aria-hidden="true" />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4" data-testid="settings-panel">
              <button
                type="button"
                onClick={() => setPanelView('menu')}
                className="telemetry-btn min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-mono flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                <span>Volver al menú</span>
              </button>

              <div className="space-y-1">
                <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#00E5FF]" aria-hidden="true" />
                  <span>Fondos Neón Animados</span>
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Elige el fondo animado de ChaTLD. Se guarda automáticamente en este navegador.
                </p>
              </div>

              <div className="space-y-2.5">
                {NEON_BACKGROUND_THEMES.map((theme) => {
                  const selected = activeTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      data-testid={`bg-theme-${theme.id}`}
                      aria-pressed={selected}
                      onClick={() => onSelectTheme(theme.id)}
                      className={`w-full text-left rounded-xl p-3 border transition-all cursor-pointer flex items-center gap-3 ${
                        selected
                          ? 'bg-[#092136]/95 border-[#39FF14] shadow-[0_0_16px_rgba(57,255,20,0.28)]'
                          : 'bg-[#071322]/85 border-cyan-500/30 hover:border-cyan-300/70'
                      }`}
                    >
                      <div
                        className="w-12 h-12 rounded-lg shrink-0 border border-white/20 flex items-center justify-center shadow-inner"
                        style={{background: theme.previewGradient}}
                      >
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{
                            backgroundColor: theme.accentHex,
                            boxShadow: `0 0 10px ${theme.accentHex}`,
                          }}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-white truncate">
                            {theme.name}
                          </span>
                          {selected && (
                            <Check className="w-4 h-4 text-[#39FF14] shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                          {theme.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-lg border border-cyan-500/30 bg-[#040C17]/90 p-3 text-[11px] font-mono text-cyan-200">
                Tema activo: <strong className="text-[#39FF14]">{activeMeta.name}</strong> (guardado en localStorage)
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
