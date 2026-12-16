import {useState} from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronsRight,
  ExternalLink,
  Globe,
  KeyRound,
  Mail,
  Menu,
  Phone,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import {BarVideoBackdrop} from './BarVideoBackdrop.tsx';
import {
  AiFlameStarLogo,
  AndroidEnvelopeLogo,
  ChaTldNeonBrand,
  StarSparkle,
} from './BrandLogos.tsx';
import type {WorkspaceTab} from './TopBar.tsx';
import {ECOSYSTEM_URLS} from '../data/ecosystemSeed.ts';
import {
  confirmMsnPhone,
  loginMsnAccount,
  registerMsnAccount,
  verifyMsnTwoFactorCode,
} from '../services/ecosystemClient.ts';
import {
  type NeonBackgroundThemeId,
  getNeonThemeMeta,
} from '../utils/backgroundThemes.ts';
import {
  type MsnAccount,
  type MsnMailMessage,
  type TwoFactorAiChallenge,
  type WwsmobileThread,
  getTimeBasedAiGreeting,
} from '../utils/ecosystemLogic.ts';

interface StartPageProps {
  activeAccount: MsnAccount | null;
  activeTheme?: NeonBackgroundThemeId;
  brandLogoUrl?: string;
  menuOpen?: boolean;
  onOpenMenu?: () => void;
  onAuthenticated: (payload: {
    account: MsnAccount;
    mails?: MsnMailMessage[];
    threads?: WwsmobileThread[];
    targetTab?: WorkspaceTab;
  }) => void;
  onSignOutMsn: () => void;
  onEnterPlatform: (targetTab?: WorkspaceTab) => void;
}

type AccessMode = 'register' | 'login';

export function StartPage({
  activeAccount,
  activeTheme = 'matrix',
  brandLogoUrl,
  menuOpen = false,
  onOpenMenu,
  onAuthenticated,
  onSignOutMsn,
  onEnterPlatform,
}: StartPageProps) {
  const [mode, setMode] = useState<AccessMode>('register');
  const [brandImgFailed, setBrandImgFailed] = useState(false);

  // Login + 2F/AI state (empty password by default - no prefilled secrets)
  const [loginEmail, setLoginEmail] = useState(activeAccount?.email || '');
  const [loginPassword, setLoginPassword] = useState('');
  const [challenge, setChallenge] = useState<TwoFactorAiChallenge | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  // Registration + Phone Confirmation state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [pendingRegAccount, setPendingRegAccount] = useState<MsnAccount | null>(null);
  const [phoneCodeHint, setPhoneCodeHint] = useState<string | null>(null);
  const [phoneConfirmInput, setPhoneConfirmInput] = useState('');
  const [regError, setRegError] = useState<string | null>(null);
  const [regBusy, setRegBusy] = useState(false);

  const greeting = getTimeBasedAiGreeting(new Date().getHours(), activeAccount?.fullName);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginBusy(true);
    try {
      const res = await loginMsnAccount(loginEmail, loginPassword);
      if (!res.ok) {
        setLoginError(res.error);
        return;
      }
      setChallenge(res.challenge);
      setTwoFactorCode('');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleVerifyTwoFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setLoginError(null);
    setLoginBusy(true);
    try {
      const res = await verifyMsnTwoFactorCode(challenge.challengeId, twoFactorCode);
      if (!res.ok) {
        setLoginError(res.error);
        return;
      }
      onAuthenticated({
        account: res.account,
        targetTab: 'social',
      });
    } finally {
      setLoginBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    setRegBusy(true);
    try {
      const res = await registerMsnAccount({
        fullName: regName,
        emailInput: regEmail,
        phone: regPhone,
        password: regPassword,
      });
      if (!res.ok) {
        setRegError(res.error);
        return;
      }
      setPendingRegAccount(res.account);
      setPhoneCodeHint(res.phoneCodeHint);
      setPhoneConfirmInput('');
    } finally {
      setRegBusy(false);
    }
  };

  const handleConfirmPhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingRegAccount) return;
    setRegError(null);
    setRegBusy(true);
    try {
      const res = await confirmMsnPhone(pendingRegAccount.email, phoneConfirmInput);
      if (!res.ok) {
        setRegError(res.error);
        return;
      }
      onAuthenticated({
        account: res.account,
        threads: res.threads,
        targetTab: 'wwsmobile',
      });
    } finally {
      setRegBusy(false);
    }
  };

  return (
    <div
      data-testid="start-page"
      className="relative z-10 h-full w-full overflow-y-auto flex flex-col justify-between bg-[#02070F]/85"
    >
      {/* Browser Address Bar Widget with SXcaner Hypertext and Private Navigation */}
      <div className="shrink-0 bg-[#030914] border-b border-[#00E5FF]/40 px-4 py-2 flex items-center justify-between gap-3 text-xs font-mono">
        <div className="flex items-center gap-2 min-w-0">
          <Globe className="w-4 h-4 text-[#00E5FF] shrink-0" aria-hidden="true" />
          <span className="text-slate-400 shrink-0">https://</span>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            <a
              href="https://chatld-sai.ai.studio"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#39FF14] hover:underline whitespace-nowrap flex items-center gap-1"
            >
              <span>chatld-sai.ai.studio</span>
              <ExternalLink className="w-3 h-3 opacity-75" aria-hidden="true" />
            </a>
            <span className="text-slate-600">/</span>
            <a
              href={ECOSYSTEM_URLS.msnDigital}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#00E5FF] hover:underline whitespace-nowrap flex items-center gap-1"
            >
              <span>msn-digital.ai.studio</span>
              <ExternalLink className="w-3 h-3 opacity-75" aria-hidden="true" />
            </a>
            <span className="text-slate-600">/</span>
            <a
              href={ECOSYSTEM_URLS.wwsmobile}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#39FF14] hover:underline whitespace-nowrap flex items-center gap-1"
            >
              <span>wwsmobile.ai.studio</span>
              <ExternalLink className="w-3 h-3 opacity-75" aria-hidden="true" />
            </a>
            <span className="text-slate-600">/</span>
            <a
              href={ECOSYSTEM_URLS.sistemobile}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#FACC15] hover:underline whitespace-nowrap flex items-center gap-1"
            >
              <span>sistemobile.ai.studio</span>
              <ExternalLink className="w-3 h-3 opacity-75" aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2 text-[11px] text-cyan-300 shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-[#39FF14]" aria-hidden="true" />
            <span>Navegación Privada · Modo Demo Local · scaner@muse.ai</span>
          </div>
          {onOpenMenu && (
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Abrir menú de tres líneas y Ajustes"
              aria-expanded={menuOpen}
              data-testid="startpage-menu-btn"
              title="Menú y Ajustes"
              className="telemetry-btn min-h-[36px] min-w-[36px] px-2.5 py-1 rounded-md flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4 text-[#00E5FF]" aria-hidden="true" />
              <span className="hidden md:inline text-xs font-mono text-cyan-100">Menú</span>
            </button>
          )}
        </div>
      </div>

      {/* Primary Landing Screen: AI Entry Only, no internal app panels before auth */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-10 py-5 lg:py-8">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 items-stretch gap-6 lg:gap-8">
          {/* Left Focal Frame: Uploaded Neon Brand chaTLD 💻💬 */}
          <div className="lg:col-span-5 flex flex-col justify-center gap-4">
            <div className="neon-panel-frame relative w-full max-w-[380px] lg:max-w-none mx-auto rounded-2xl overflow-hidden bg-[#030A14]/90 p-2.5 sm:p-3">
              {brandLogoUrl && !brandImgFailed ? (
                <div
                  data-testid="chatld-brand-panel"
                  className="relative w-full rounded-xl bg-gradient-to-b from-[#041320] via-[#051828] to-[#030A14] border border-[#00E5FF]/40 overflow-hidden flex flex-col items-center text-center"
                >
                  <div className="relative w-full bg-[#020812] overflow-hidden">
                    <img
                      src={brandLogoUrl}
                      alt="Logo chaTLD 💻💬"
                      referrerPolicy="no-referrer"
                      onError={() => setBrandImgFailed(true)}
                      className="w-full h-auto block object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#030D19] to-transparent"
                    />
                  </div>

                  <div className="relative z-10 w-full px-4 py-3.5 space-y-1 bg-[#030D19]/95 border-t border-[#00E5FF]/25">
                    <div className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center justify-center gap-2">
                      <span className="neon-text-cyan">cha</span>
                      <span className="neon-text-green -ml-2">TLD</span>
                      <span
                        aria-hidden="true"
                        className="text-xl sm:text-2xl drop-shadow-[0_0_10px_rgba(0,229,255,0.65)]"
                      >
                        💻💬
                      </span>
                    </div>
                    <p className="font-mono text-xs text-cyan-200 tracking-wide">
                      ChaTLDS AI rBot ★ · Scaner★ · Biblioteca
                    </p>
                    <p className="font-mono text-[11px] text-[#39FF14]/90">
                      scaner@muse.ai · @msndigital.com
                    </p>
                  </div>
                </div>
              ) : (
                <ChaTldNeonBrand />
              )}

              <StarSparkle
                size={16}
                color="#39FF14"
                className="absolute top-4 left-4 z-20 drop-shadow-[0_0_8px_rgba(57,255,20,0.9)]"
              />
              <StarSparkle
                size={16}
                color="#00E5FF"
                className="absolute top-4 right-4 z-20 drop-shadow-[0_0_8px_rgba(0,229,255,0.9)]"
              />
            </div>
          </div>

          {/* Right Panel: AI Greeting + MSNdigital Registration First & Exact Login Button */}
          <section
            aria-label="Entrada MSNdigital y ChaTLD SAI"
            className="lg:col-span-7 neon-panel-frame rounded-2xl bg-[#040D1A]/95 p-5 sm:p-8 flex flex-col justify-center gap-6"
          >
            <div className="space-y-5">
              {/* Time-based AI Greeting Banner with scaner@muse.ai companion */}
              <div
                data-testid="ai-greeting-banner"
                className="rounded-xl border border-[#39FF14]/45 bg-[#061824]/90 p-3.5 flex items-start gap-3"
              >
                <div className="shrink-0 w-10 h-10 rounded-lg bg-[#03101B] border border-[#00E5FF]/50 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-[#39FF14]" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-display text-sm sm:text-base font-bold neon-text-green">
                      {greeting.headline}
                    </span>
                    <span className="font-mono text-[11px] text-cyan-300">scaner@muse.ai</span>
                  </div>
                  <p className="text-xs text-cyan-100/90 leading-relaxed">
                    {greeting.companionNote}
                  </p>
                </div>
              </div>

              {/* Compact Logo without large text & name chatld sai */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <AndroidEnvelopeLogo size={26} />
                  <span className="font-display text-base sm:text-lg font-bold tracking-tight neon-text-cyan uppercase">
                    chatld sai
                  </span>
                  <AiFlameStarLogo size={20} />
                </div>
                <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight neon-title-flame">
                  Ecosistema SXcaner · Acceso MSNdigital
                </h1>
                <p className="text-xs sm:text-sm text-[#E0FFE8]">
                  Inicia tu registro en MSNdigital o accede con tu correo <span className="font-mono text-[#39FF14]">@msndigital.com</span>.
                </p>
              </div>

              {/* Active Session vs MSNdigital Registration First & Login Flow */}
              {activeAccount ? (
                <div className="rounded-xl border border-[#39FF14]/60 bg-[#051B18]/85 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#39FF14]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Sesión activa: {activeAccount.email}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setChallenge(null);
                        setTwoFactorCode('');
                        setLoginError(null);
                        setLoginEmail('');
                        setLoginPassword('');
                        onSignOutMsn();
                      }}
                      className="text-xs font-mono text-cyan-300 hover:text-white underline cursor-pointer"
                    >
                      Cerrar sesión
                    </button>
                  </div>
                  <p className="text-xs text-slate-200 font-mono">
                    Titular: {activeAccount.fullName} · Teléfono: {activeAccount.phone} · 2F/AI con ga-meta@muse.ai activo
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => onEnterPlatform('social')}
                      className="telemetry-btn-primary w-full min-h-[48px] px-6 py-3 rounded-xl font-display text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Entrar a ChaTLD SAI y Plataforma</span>
                      <ChevronsRight className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[#00E5FF]/40 bg-[#051020]/90 p-4 sm:p-5 space-y-4">
                  {/* Registration First with button to msn-digital.ai.studio AND exact button for login */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <a
                      href={ECOSYSTEM_URLS.msnDigital}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="telemetry-btn-primary min-h-[48px] px-4 py-3 rounded-xl font-mono text-xs font-bold flex items-center justify-center gap-2 text-center cursor-pointer"
                    >
                      <Mail className="w-4 h-4 text-[#39FF14] shrink-0" aria-hidden="true" />
                      <span>Registrarse en MSNdigital</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'login'}
                      onClick={() => {
                        setMode('login');
                        setLoginError(null);
                      }}
                      className={`telemetry-btn min-h-[48px] px-4 py-3 rounded-xl font-mono text-xs font-bold flex items-center justify-center gap-2 text-center cursor-pointer transition-all ${
                        mode === 'login'
                          ? 'border-[#39FF14] text-[#39FF14] bg-[#031B18]/90'
                          : 'text-cyan-200 hover:text-white'
                      }`}
                    >
                      <KeyRound className="w-4 h-4 text-[#00E5FF] shrink-0" aria-hidden="true" />
                      <span>Ya estoy registrado y tengo mi correo msndigital</span>
                    </button>
                  </div>

                  {mode === 'register' ? (
                    !pendingRegAccount ? (
                      <form onSubmit={handleRegisterSubmit} className="space-y-3 pt-2 border-t border-cyan-500/25">
                        <div className="rounded-lg border border-[#00E5FF]/40 bg-[#030E1A]/80 p-3 space-y-1">
                          <p className="text-xs font-mono text-[#39FF14]">
                            Registro de nueva cuenta <span className="text-[#00E5FF]">@msndigital.com</span> (sin CURP, RFC opcional).
                          </p>
                          <p className="text-[11px] text-slate-300">
                            Respaldo de seguridad 2F/AI con la IA compañera <span className="font-mono text-amber-300">ga-meta@muse.ai</span>.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="msn-reg-name" className="block text-xs font-mono text-cyan-200 mb-1">
                              Nombre completo
                            </label>
                            <input
                              id="msn-reg-name"
                              type="text"
                              value={regName}
                              onChange={(e) => setRegName(e.target.value)}
                              placeholder="Ej. Henry Bojorquez"
                              className="w-full h-11 px-3 rounded-xl bg-[#030914] border border-[#00E5FF]/40 text-sm text-white focus:outline-none focus:border-[#39FF14]"
                            />
                          </div>
                          <div>
                            <label htmlFor="msn-reg-email" className="block text-xs font-mono text-cyan-200 mb-1">
                              Correo @msndigital.com
                            </label>
                            <input
                              id="msn-reg-email"
                              type="text"
                              value={regEmail}
                              onChange={(e) => setRegEmail(e.target.value)}
                              placeholder="tu.nombre@msndigital.com"
                              className="w-full h-11 px-3 rounded-xl bg-[#030914] border border-[#00E5FF]/40 text-sm font-mono text-white focus:outline-none focus:border-[#39FF14]"
                            />
                          </div>
                          <div>
                            <label htmlFor="msn-reg-phone" className="block text-xs font-mono text-cyan-200 mb-1">
                              Teléfono (wwsmobile)
                            </label>
                            <input
                              id="msn-reg-phone"
                              type="tel"
                              value={regPhone}
                              onChange={(e) => setRegPhone(e.target.value)}
                              placeholder="+52 55 1234 5678"
                              className="w-full h-11 px-3 rounded-xl bg-[#030914] border border-[#00E5FF]/40 text-sm font-mono text-white focus:outline-none focus:border-[#39FF14]"
                            />
                          </div>
                          <div>
                            <label htmlFor="msn-reg-password" className="block text-xs font-mono text-cyan-200 mb-1">
                              Contraseña
                            </label>
                            <input
                              id="msn-reg-password"
                              type="password"
                              value={regPassword}
                              onChange={(e) => setRegPassword(e.target.value)}
                              placeholder="••••••••"
                              className="w-full h-11 px-3 rounded-xl bg-[#030914] border border-[#00E5FF]/40 text-sm font-mono text-white focus:outline-none focus:border-[#39FF14]"
                            />
                          </div>
                        </div>

                        {regError && (
                          <p role="alert" className="text-xs text-rose-400 font-mono">
                            {regError}
                          </p>
                        )}

                        <div className="flex items-center justify-end pt-2">
                          <button
                            type="submit"
                            disabled={regBusy}
                            data-testid="msn-register-submit"
                            className="telemetry-btn-primary w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                          >
                            <UserPlus className="w-4 h-4" aria-hidden="true" />
                            <span>{regBusy ? 'Registrando...' : 'Crear cuenta MSNdigital'}</span>
                          </button>
                        </div>
                      </form>
                    ) : (
                      <form onSubmit={handleConfirmPhoneSubmit} className="space-y-3 pt-2 border-t border-cyan-500/25">
                        <div className="rounded-lg border border-[#00E5FF]/55 bg-[#041826]/90 p-3 space-y-1">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-xs font-mono font-bold text-[#00E5FF] flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5 text-[#39FF14]" aria-hidden="true" />
                              Confirma teléfono {pendingRegAccount.phone} con tu IA
                            </span>
                            {phoneCodeHint && (
                              <button
                                type="button"
                                onClick={() => setPhoneConfirmInput(phoneCodeHint)}
                                className="telemetry-btn px-2.5 py-1 rounded text-xs font-mono text-[#FACC15] cursor-pointer"
                              >
                                Código IA: {phoneCodeHint} (Aplicar)
                              </button>
                            )}
                          </div>
                          <p className="text-xs text-slate-200">
                            La IA compañera <span className="font-mono text-[#39FF14]">ga-meta@muse.ai</span> avisa el código de confirmación.
                          </p>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                          <div className="flex-1">
                            <label htmlFor="msn-phone-code" className="block text-xs font-mono text-cyan-200 mb-1">
                              Código de confirmación (6 dígitos)
                            </label>
                            <input
                              id="msn-phone-code"
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              value={phoneConfirmInput}
                              onChange={(e) => setPhoneConfirmInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                              placeholder="000000"
                              className="w-full h-11 px-3 rounded-xl bg-[#030914] border border-[#39FF14]/50 text-base font-mono tracking-[0.25em] text-[#39FF14] focus:outline-none focus:border-[#00E5FF]"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={regBusy}
                            data-testid="confirm-phone-btn"
                            className="telemetry-btn-primary min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                          >
                            <span>Confirmar e Iniciar wwsmobile</span>
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>

                        {regError && (
                          <p role="alert" className="text-xs text-rose-400 font-mono">
                            {regError}
                          </p>
                        )}
                      </form>
                    )
                  ) : !challenge ? (
                    <form onSubmit={handleLoginSubmit} className="space-y-3 pt-2 border-t border-cyan-500/25">
                      <div className="rounded-lg border border-[#39FF14]/40 bg-[#031410]/80 p-3 space-y-1">
                        <p className="text-xs font-mono text-[#39FF14]">
                          Inicio de sesión con correo <span className="text-[#00E5FF]">@msndigital.com</span> y 2F/AI vía <span className="text-amber-300">ga-meta@muse.ai</span>.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="msn-login-email" className="block text-xs font-mono text-cyan-200 mb-1">
                            Correo MSNdigital
                          </label>
                          <input
                            id="msn-login-email"
                            type="text"
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            placeholder="usuario@msndigital.com"
                            className="w-full h-11 px-3 rounded-xl bg-[#030914] border border-[#00E5FF]/40 text-sm font-mono text-white focus:outline-none focus:border-[#39FF14]"
                          />
                        </div>
                        <div>
                          <label htmlFor="msn-login-password" className="block text-xs font-mono text-cyan-200 mb-1">
                            Contraseña
                          </label>
                          <input
                            id="msn-login-password"
                            type="password"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full h-11 px-3 rounded-xl bg-[#030914] border border-[#00E5FF]/40 text-sm font-mono text-white focus:outline-none focus:border-[#39FF14]"
                          />
                        </div>
                      </div>

                      {loginError && (
                        <p role="alert" className="text-xs text-rose-400 font-mono">
                          {loginError}
                        </p>
                      )}

                      <div className="flex items-center justify-end pt-2">
                        <button
                          type="submit"
                          disabled={loginBusy}
                          data-testid="msn-login-submit"
                          className="telemetry-btn-primary w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                        >
                          <KeyRound className="w-4 h-4" aria-hidden="true" />
                          <span>{loginBusy ? 'Generando 2F/AI...' : 'Solicitar código 2F/AI (ga-meta@muse.ai)'}</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyTwoFactor} className="space-y-3 pt-2 border-t border-cyan-500/25">
                      {/* 2F/AI Auth Card announcing code via AI companion email ga-meta@muse.ai */}
                      <div
                        data-testid="ai-2fa-card"
                        className="rounded-xl border border-[#39FF14]/65 bg-[#041C16]/90 p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#39FF14]">
                          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>2F/AI · IA compañera ga-meta@muse.ai reporta código</span>
                        </div>
                        <p className="text-xs text-cyan-100 leading-relaxed">
                          Código de 6 dígitos enviado por ga-meta@muse.ai para <span className="font-mono text-white">{challenge.email}</span>. Código actual:{' '}
                          <strong data-testid="ai-2fa-code-value" className="font-mono text-base tracking-widest text-[#FACC15]">
                            {challenge.code}
                          </strong>
                        </p>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                        <div className="flex-1">
                          <label htmlFor="msn-2fa-code-input" className="block text-xs font-mono text-cyan-200 mb-1">
                            Código 2F/AI de 6 dígitos
                          </label>
                          <input
                            id="msn-2fa-code-input"
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={twoFactorCode}
                            onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="000000"
                            className="w-full h-11 px-3 rounded-xl bg-[#030914] border border-[#39FF14]/50 text-base font-mono tracking-[0.25em] text-[#39FF14] focus:outline-none focus:border-[#00E5FF]"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={loginBusy}
                          data-testid="verify-2fa-btn"
                          className="telemetry-btn-primary min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                        >
                          <span>Verificar y Entrar</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      {loginError && (
                        <p role="alert" className="text-xs text-rose-400 font-mono">
                          {loginError}
                        </p>
                      )}
                    </form>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Bottom Neon Footer Strip */}
      <footer className="telemetry-bar shrink-0 border-t border-[#39FF14]/35 px-4 sm:px-6 lg:px-10 py-3 flex items-center justify-between gap-4">
        <BarVideoBackdrop opacityClass="opacity-30" />

        <div className="relative z-10 flex items-center gap-3">
          <AndroidEnvelopeLogo size={20} />
          <AndroidEnvelopeLogo size={20} />
          <AndroidEnvelopeLogo size={20} />
          <span className="hidden sm:inline font-mono text-xs text-cyan-200">
            ChaTLD SAI ★ scaner@muse.ai · sistemobile.ai.studio · wwsmobile.ai.studio
          </span>
        </div>

        <span className="relative z-10 font-mono text-xs neon-text-green">
          {getNeonThemeMeta(activeTheme).name}
        </span>
      </footer>
    </div>
  );
}

