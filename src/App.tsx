import {useEffect, useMemo, useState} from 'react';
import {onAuthStateChanged, type User} from 'firebase/auth';
import chaTldBrandLogo from '../media-generation-edita-este-logo-quita-las-letr-0-5670203f-4de2-47fd-84ca-8ffcfd873b07.webp';
import {ChannelSidebar} from './components/ChannelSidebar.tsx';
import {ChatFeed} from './components/ChatFeed.tsx';
import {HamburgerSettingsMenu} from './components/HamburgerSettingsMenu.tsx';
import {MatrixBackground} from './components/MatrixBackground.tsx';
import {MobileNavBar} from './components/MobileNavBar.tsx';
import {NodeMonitorView} from './components/NodeMonitorView.tsx';
import {
  SistemobileHubView,
  type SistemobileSubTab,
} from './components/SistemobileHubView.tsx';
import {StartPage} from './components/StartPage.tsx';
import {TdlibBuilderView} from './components/TdlibBuilderView.tsx';
import {TopBar, type WorkspaceTab} from './components/TopBar.tsx';
import {WwsmobileView} from './components/WwsmobileView.tsx';
import {XrStudioView} from './components/XrStudioView.tsx';
import {SEED_CHANNELS, SEED_MESSAGES} from './data/seedData.ts';
import {
  auth,
  ensureFirestoreNetwork,
  logOutUser,
  signInWithGoogle,
} from './firebase.ts';
import {
  fetchMsnMails,
  fetchWwsmobileThreads,
  loadActiveMsnSession,
  loadLocalMsnMails,
  loadLocalWwsmobileThreads,
  querySistemobileSearch,
  saveActiveMsnSession,
  sendMsnMail,
  sendWwsmobileMessage,
} from './services/ecosystemClient.ts';
import {callNodeMonitorApi} from './services/nodeMonitorClient.ts';
import {
  createChannelInFirestore,
  createMessageInFirestore,
  loadPublicChannelsFromFirestore,
  subscribeChannelMessages,
  syncUserProfileToFirestore,
  updateMessageStarInFirestore,
} from './services/socialFirestore.ts';
import {
  DEFAULT_TDLIB_CONFIG,
  type TdlibBuildConfig,
  generateBuildCommands,
  getSelectedAbis,
} from './tdlibConfig.ts';
import {
  type NeonBackgroundThemeId,
  loadSavedNeonTheme,
  saveNeonTheme,
} from './utils/backgroundThemes.ts';
import {
  type DigitalLibraryBook,
  type MsnAccount,
  type MsnMailMessage,
  type SistemobileSearchItem,
  type WwsmobileThread,
  getTimeBasedAiGreeting,
} from './utils/ecosystemLogic.ts';
import type {ClusterNode} from './utils/nodeMonitorLogic.ts';
import {
  type ChannelKind,
  type ChannelMessage,
  type SocialChannel,
  sanitizeHandle,
  toggleStarOnMessages,
} from './utils/socialLogic.ts';

const STORAGE_CHANNELS_KEY = 'chatldigital_channels_v1';
const STORAGE_MESSAGES_KEY = 'chatldigital_messages_v1';

function loadInitialChannels(): SocialChannel[] {
  try {
    const raw = localStorage.getItem(STORAGE_CHANNELS_KEY);
    if (!raw) return SEED_CHANNELS;
    const parsed = JSON.parse(raw) as SocialChannel[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_CHANNELS;
  } catch {
    return SEED_CHANNELS;
  }
}

function loadInitialMessages(): Record<string, ChannelMessage[]> {
  try {
    const raw = localStorage.getItem(STORAGE_MESSAGES_KEY);
    if (!raw) return SEED_MESSAGES;
    const parsed = JSON.parse(raw) as Record<string, ChannelMessage[]>;
    return parsed && typeof parsed === 'object' ? {...SEED_MESSAGES, ...parsed} : SEED_MESSAGES;
  } catch {
    return SEED_MESSAGES;
  }
}

function shouldSkipLanding(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  } catch {
    return false;
  }
}

export function App() {
  const [showLanding, setShowLanding] = useState<boolean>(() => !shouldSkipLanding());
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('social');
  const [menuOpen, setMenuOpen] = useState(false);
  const [neonTheme, setNeonTheme] = useState<NeonBackgroundThemeId>(loadSavedNeonTheme);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // MSNdigital, wwsmobile & Sistemobile ecosystem state
  const [msnAccount, setMsnAccount] = useState<MsnAccount | null>(loadActiveMsnSession);
  const [msnMails, setMsnMails] = useState<MsnMailMessage[]>(loadLocalMsnMails);
  const [wwsThreads, setWwsThreads] = useState<WwsmobileThread[]>(loadLocalWwsmobileThreads);
  const [sistemobileSubTab, setSistemobileSubTab] = useState<SistemobileSubTab>('search');
  const [sistemobileQuery, setSistemobileQuery] = useState('');
  const [sistemobileResults, setSistemobileResults] = useState<SistemobileSearchItem[]>([]);
  const [sistemobileInsight, setSistemobileInsight] = useState(
    'Sistemobile conectado a wwsmobile, MSNdigital, Librería Digital, ChaTLD SAI y SXcore LaB.'
  );
  const [sistemobileBusy, setSistemobileBusy] = useState(false);
  const [cachedNodes, setCachedNodes] = useState<ClusterNode[]>([]);

  const [channels, setChannels] = useState<SocialChannel[]>(loadInitialChannels);
  const [messagesByChannel, setMessagesByChannel] = useState<Record<string, ChannelMessage[]>>(
    loadInitialMessages
  );
  const [activeChannelId, setActiveChannelId] = useState<string>('tdlib-android');
  const [mobileShowFeed, setMobileShowFeed] = useState(false);
  const [tdlibConfig, setTdlibConfig] = useState<TdlibBuildConfig>(DEFAULT_TDLIB_CONFIG);

  const timeGreeting = getTimeBasedAiGreeting(
    new Date().getHours(),
    msnAccount?.fullName || user?.displayName || undefined
  );

  // Sync Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void ensureFirestoreNetwork()
          .then(() => syncUserProfileToFirestore(nextUser))
          .then(() => loadPublicChannelsFromFirestore())
          .then((cloudChannels) => {
            if (cloudChannels.length > 0) {
              setChannels((prev) => {
                const map = new Map(prev.map((c) => [c.id, c]));
                for (const c of cloudChannels) {
                  map.set(c.id, c);
                }
                return Array.from(map.values());
              });
            }
          })
          .catch(() => {});
      }
    });
    return unsub;
  }, []);

  // Load initial MSNdigital mail, wwsmobile threads, and node snapshot when entering platform
  useEffect(() => {
    if (showLanding) return;
    void fetchMsnMails().then(setMsnMails).catch(() => {});
    void fetchWwsmobileThreads().then(setWwsThreads).catch(() => {});
    void callNodeMonitorApi({action: 'sync'})
      .then((res) => setCachedNodes(res.nodes))
      .catch(() => {});
  }, [showLanding]);

  // Run initial Sistemobile search when opening Sistemobile hub
  useEffect(() => {
    if (activeTab !== 'sistemobile' || sistemobileResults.length > 0) return;
    void handleRunSistemobileSearch(sistemobileQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Persist local cache for offline / guest continuity
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CHANNELS_KEY, JSON.stringify(channels));
    } catch {
      // Ignore storage quota errors
    }
  }, [channels]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(messagesByChannel));
    } catch {
      // Ignore storage quota errors
    }
  }, [messagesByChannel]);

  // Subscribe to Firestore messages when signed in
  useEffect(() => {
    if (!authReady || !user) return;
    const unsub = subscribeChannelMessages(activeChannelId, (cloudMsgs) => {
      if (cloudMsgs.length === 0) return;
      setMessagesByChannel((prev) => {
        const existing = prev[activeChannelId] ?? [];
        const mergedMap = new Map(existing.map((m) => [m.id, m]));
        for (const msg of cloudMsgs) {
          mergedMap.set(msg.id, msg);
        }
        return {
          ...prev,
          [activeChannelId]: Array.from(mergedMap.values()),
        };
      });
    });
    return unsub;
  }, [authReady, user, activeChannelId]);

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) ?? channels[0],
    [channels, activeChannelId]
  );

  const activeMessages = messagesByChannel[activeChannel.id] ?? [];
  const activeTdlibCommand = useMemo(() => generateBuildCommands(tdlibConfig), [tdlibConfig]);
  const activeAbiSummary = useMemo(
    () => getSelectedAbis(tdlibConfig).join(' · ') || 'todas las ABIs',
    [tdlibConfig]
  );

  const handleSelectChannel = (channelId: string) => {
    setActiveChannelId(channelId);
    setMobileShowFeed(true);
    setChannels((prev) =>
      prev.map((c) => (c.id === channelId ? {...c, unreadCount: 0} : c))
    );
  };

  const handleCreateChannel = (input: {
    title: string;
    kind: ChannelKind;
    description: string;
  }) => {
    const id = `${input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32)}-${Date.now().toString(36).slice(-4)}`;

    const created: SocialChannel = {
      id,
      slug: id,
      title: input.title,
      kind: input.kind,
      description: input.description || 'Canal de la comunidad ChaTLDigital ★',
      visibility: 'public',
      ownerId: user?.uid || msnAccount?.id || 'guest_local',
      memberCount: 1,
      avatarKey: 'core',
      unreadCount: 0,
    };

    setChannels((prev) => [created, ...prev]);
    setActiveChannelId(created.id);
    setMobileShowFeed(true);

    if (user) {
      void createChannelInFirestore(user, created).catch(() => {});
    }
  };

  const handleSendMessage = (text: string, codeSnippet?: string) => {
    const messageId = `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const authorName = msnAccount?.fullName || user?.displayName || 'Desarrollador Local';
    const authorHandle = sanitizeHandle(
      msnAccount?.email.split('@')[0] || user?.email?.split('@')[0] || 'dev_local'
    );

    const newMsg: ChannelMessage = {
      id: messageId,
      channelId: activeChannel.id,
      authorId: user?.uid || msnAccount?.id || 'guest_local',
      authorName,
      authorHandle,
      text,
      codeSnippet,
      visibility: 'public',
      starCount: 0,
      createdAtIso: new Date().toISOString(),
    };

    setMessagesByChannel((prev) => ({
      ...prev,
      [activeChannel.id]: [...(prev[activeChannel.id] ?? []), newMsg],
    }));

    if (user) {
      void createMessageInFirestore(user, activeChannel.id, messageId, text, codeSnippet).catch(
        () => {}
      );
    }
  };

  const handleToggleStar = (messageId: string) => {
    const currentList = messagesByChannel[activeChannel.id] ?? [];
    const {nextMessages, delta} = toggleStarOnMessages(currentList, messageId);
    if (delta === 0) return;

    setMessagesByChannel((prev) => ({
      ...prev,
      [activeChannel.id]: nextMessages,
    }));

    const updated = nextMessages.find((m) => m.id === messageId);
    if (
      user &&
      updated &&
      !messageId.startsWith('msg-td-') &&
      !messageId.startsWith('msg-ssl-') &&
      !messageId.startsWith('msg-cd-') &&
      !messageId.startsWith('msg-dm-')
    ) {
      void updateMessageStarInFirestore(
        activeChannel.id,
        messageId,
        updated.starCount
      ).catch(() => {});
    }
  };

  const handlePublishFromOutside = (summaryText: string, codeSnippet?: string) => {
    const targetId = activeChannel.id;
    const messageId = `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const authorName = msnAccount?.fullName || user?.displayName || 'Desarrollador Local';
    const authorHandle = sanitizeHandle(
      msnAccount?.email.split('@')[0] || user?.email?.split('@')[0] || 'dev_local'
    );
    const newMsg: ChannelMessage = {
      id: messageId,
      channelId: targetId,
      authorId: user?.uid || msnAccount?.id || 'guest_local',
      authorName,
      authorHandle,
      text: summaryText,
      codeSnippet,
      visibility: 'public',
      starCount: 0,
      createdAtIso: new Date().toISOString(),
    };

    setMessagesByChannel((prev) => ({
      ...prev,
      [targetId]: [...(prev[targetId] ?? []), newMsg],
    }));
    setActiveTab('social');
    setMobileShowFeed(true);

    if (user) {
      void createMessageInFirestore(user, targetId, messageId, summaryText, codeSnippet).catch(
        () => {}
      );
    }
  };

  const handleEnterPlatform = (targetTab: WorkspaceTab = 'social') => {
    setActiveTab(targetTab);
    setShowLanding(false);
  };

  const handleMsnAuthenticated = (payload: {
    account: MsnAccount;
    mails?: MsnMailMessage[];
    threads?: WwsmobileThread[];
    targetTab?: WorkspaceTab;
  }) => {
    setMsnAccount(payload.account);
    saveActiveMsnSession(payload.account);
    if (payload.mails) setMsnMails(payload.mails);
    if (payload.threads) setWwsThreads(payload.threads);
    setActiveTab(payload.targetTab || 'social');
    setShowLanding(false);
  };

  const handleSignOutMsn = () => {
    setMsnAccount(null);
    saveActiveMsnSession(null);
    setShowLanding(true);
  };

  const handleRunSistemobileSearch = async (queryText: string) => {
    setSistemobileBusy(true);
    try {
      const res = await querySistemobileSearch({
        query: queryText,
        threads: wwsThreads,
        mails: msnMails,
        channels,
        nodes: cachedNodes,
      });
      setSistemobileResults(res.results);
      setSistemobileInsight(res.aiInsight);
    } finally {
      setSistemobileBusy(false);
    }
  };

  const handleSearchFromWwsmobile = (queryText: string) => {
    setSistemobileQuery(queryText);
    setSistemobileSubTab('search');
    setActiveTab('sistemobile');
    void handleRunSistemobileSearch(queryText);
  };

  const handleSendWwsmobile = async (threadId: string, text: string) => {
    const res = await sendWwsmobileMessage({
      threadId,
      text,
      senderName: msnAccount?.fullName || 'Usuario MSNdigital',
    });
    if (res.ok) {
      setWwsThreads(res.threads);
    }
  };

  const handleSendMsnMail = async (input: {to: string; subject: string; body: string}) => {
    const res = await sendMsnMail({
      from: msnAccount?.email || 'henry@msndigital.com',
      ...input,
    });
    if (res.ok) {
      setMsnMails(res.mails);
      return {ok: true};
    }
    return {ok: false, error: res.error};
  };

  const handleShareBookToChat = (book: DigitalLibraryBook) => {
    handlePublishFromOutside(
      `[Librería Digital · ${book.topic}] ${book.title}\n${book.summary}`,
      book.scriptCommand
    );
  };

  const handleOpenBookInBuilder = (_book: DigitalLibraryBook) => {
    setActiveTab('builder');
  };

  const handleSelectNeonTheme = (nextTheme: NeonBackgroundThemeId) => {
    setNeonTheme(nextTheme);
    saveNeonTheme(nextTheme);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#040911] text-slate-100">
      <MatrixBackground theme={neonTheme} />

      <HamburgerSettingsMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        activeTheme={neonTheme}
        onSelectTheme={handleSelectNeonTheme}
        showLanding={showLanding}
        activeTab={activeTab}
        onGoHome={() => setShowLanding(true)}
        onNavigate={(tab, subTab) => {
          if (subTab) setSistemobileSubTab(subTab);
          setActiveTab(tab);
          setShowLanding(false);
        }}
      />

      {showLanding ? (
        <StartPage
          activeAccount={msnAccount}
          activeTheme={neonTheme}
          brandLogoUrl={chaTldBrandLogo}
          menuOpen={menuOpen}
          onOpenMenu={() => setMenuOpen(true)}
          onAuthenticated={handleMsnAuthenticated}
          onSignOutMsn={handleSignOutMsn}
          onEnterPlatform={handleEnterPlatform}
        />
      ) : (
        <div
          data-testid="app-shell"
          data-tab={activeTab}
          className="relative z-10 h-full w-full overflow-hidden flex flex-col bg-transparent"
        >
          <TopBar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onGoHome={() => setShowLanding(true)}
            onOpenMenu={() => setMenuOpen(true)}
            menuOpen={menuOpen}
            msnAccount={msnAccount}
            onSignOutMsn={handleSignOutMsn}
            user={user}
            authReady={authReady}
            onSignIn={() => void signInWithGoogle()}
            onSignOut={() => void logOutUser()}
          />

          {/* Aviso visible de Modo Local / Saludo Horario + Acceso rápido a Librería y MSNdigital */}
          <div
            role="status"
            className="w-full bg-[#051329]/95 border-b border-cyan-500/40 px-4 py-1.5 flex items-center justify-between gap-3 text-xs text-cyan-200"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider uppercase bg-emerald-500/25 text-emerald-300 border border-emerald-400/50 shrink-0">
                MODO DEMO LOCAL
              </span>
              <span className="truncate">
                {timeGreeting.salutation} · Telemetría <code className="font-mono text-cyan-300">POST /api</code>, <strong className="text-[#39FF14]">wwsmobile</strong> y <strong className="text-[#00E5FF]">Sistemobile</strong> conectados.
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-3 shrink-0 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setSistemobileSubTab('library');
                  setActiveTab('sistemobile');
                }}
                className="text-amber-300 hover:underline cursor-pointer"
              >
                Librería Digital
              </button>
              <button
                type="button"
                onClick={() => {
                  setSistemobileSubTab('msn');
                  setActiveTab('sistemobile');
                }}
                className="text-[#39FF14] hover:underline cursor-pointer"
              >
                MSNdigital ({msnMails.length})
              </button>
              <span className="text-slate-400">Firestore: Local / Cache</span>
            </div>
          </div>

          {activeTab === 'social' && (
            <div className="flex-1 min-h-0 flex overflow-hidden">
              <div className={`${mobileShowFeed ? 'hidden md:flex' : 'flex'} w-full md:w-auto h-full min-h-0`}>
                <ChannelSidebar
                  channels={channels}
                  activeChannelId={activeChannel.id}
                  onSelectChannel={handleSelectChannel}
                  onCreateChannel={handleCreateChannel}
                />
              </div>

              <div className={`${mobileShowFeed ? 'flex' : 'hidden md:flex'} flex-1 min-w-0 h-full min-h-0`}>
                <ChatFeed
                  channel={activeChannel}
                  messages={activeMessages}
                  onSendMessage={handleSendMessage}
                  onToggleStar={handleToggleStar}
                  onBackMobile={() => setMobileShowFeed(false)}
                  onOpenBuilderWithScript={() => setActiveTab('builder')}
                />
              </div>
            </div>
          )}

          {activeTab === 'wwsmobile' && (
            <WwsmobileView
              threads={wwsThreads}
              activeAccount={msnAccount}
              onSendMessage={handleSendWwsmobile}
              onSearchInSistemobile={handleSearchFromWwsmobile}
              onOpenMsnMail={() => {
                setSistemobileSubTab('msn');
                setActiveTab('sistemobile');
              }}
            />
          )}

          {activeTab === 'sistemobile' && (
            <SistemobileHubView
              subTab={sistemobileSubTab}
              onChangeSubTab={setSistemobileSubTab}
              activeAccount={msnAccount}
              searchQuery={sistemobileQuery}
              onChangeSearchQuery={setSistemobileQuery}
              searchResults={sistemobileResults}
              searchAiInsight={sistemobileInsight}
              searchBusy={sistemobileBusy}
              onRunSearch={handleRunSistemobileSearch}
              mails={msnMails}
              onSendMail={handleSendMsnMail}
              onNavigateTarget={(tab, subTab) => {
                if (subTab) setSistemobileSubTab(subTab);
                setActiveTab(tab);
              }}
              onShareBookToChat={handleShareBookToChat}
              onOpenBookInBuilder={handleOpenBookInBuilder}
            />
          )}

          {activeTab === 'nodes' && (
            <NodeMonitorView
              activeTdlibCommand={activeTdlibCommand}
              activeAbiSummary={activeAbiSummary}
              onShareNodeReport={(text) => handlePublishFromOutside(text)}
            />
          )}

          {activeTab === 'builder' && (
            <TdlibBuilderView
              config={tdlibConfig}
              onChangeConfig={setTdlibConfig}
              onPublishScriptToChannel={(summaryText, cmd) =>
                handlePublishFromOutside(summaryText, cmd)
              }
            />
          )}

          {activeTab === 'xr' && <XrStudioView config={tdlibConfig} />}

          <MobileNavBar activeTab={activeTab} onSelectTab={setActiveTab} />
        </div>
      )}
    </div>
  );
}
export default App;
