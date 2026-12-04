import { onAuthStateChanged, User } from 'firebase/auth';
import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AdPlacement } from './components/AdPlacement';
import { AdminPanelSection } from './components/AdminPanelSection';
import { ArticleComposerModal } from './components/ArticleComposerModal';
import { ArticleReaderModal } from './components/ArticleReaderModal';
import { EditorialImage } from './components/EditorialImage';
import { IplHubSection } from './components/IplHubSection';
import { NavSection, TopBar } from './components/TopBar';
import {
  ArticleInput,
  createArticle,
  quickUpdateArticleFlags,
  removeArticle,
  saveAdSlot,
  saveIplBriefing,
  subscribeToAdSlots,
  subscribeToAllArticlesAdmin,
  subscribeToIplBriefings,
  subscribeToPublishedArticles,
  updateArticle,
} from './lib/editorialService';
import {
  ADMIN_EMAIL,
  auth,
  signInWithGoogle,
  signOutAccount,
  testConnection,
} from './lib/firebase';
import {
  AD_SLOT_IDS,
  AdSlotId,
  AdSlotRecord,
  ARTICLE_CATEGORIES,
  ArticleCategory,
  ArticleRecord,
  DEFAULT_AD_SLOTS,
  FranchiseCode,
  IplBriefingRecord,
  IplTeamCode,
  STARTER_IPL_BRIEFINGS,
} from './types/editorial';

type FilterTab = 'All' | ArticleCategory;

function formatDateShort(ms: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [cloudArticles, setCloudArticles] = useState<ArticleRecord[]>([]);
  const [adminArticles, setAdminArticles] = useState<ArticleRecord[]>([]);
  const [cloudBriefings, setCloudBriefings] = useState<IplBriefingRecord[]>([]);
  const [adSlots, setAdSlots] = useState<Record<AdSlotId, AdSlotRecord>>({
    'top-banner': { ...DEFAULT_AD_SLOTS['top-banner'] },
    'in-feed': { ...DEFAULT_AD_SLOTS['in-feed'] },
    'article-footer': { ...DEFAULT_AD_SLOTS['article-footer'] },
  });
  const [persistedSlotIds, setPersistedSlotIds] = useState<Set<AdSlotId>>(new Set());

  const [loadingFeed, setLoadingFeed] = useState(true);
  const [feedError, setFeedError] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeNav, setActiveNav] = useState<NavSection>('top');
  const [activeFilter, setActiveFilter] = useState<FilterTab>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [readingArticle, setReadingArticle] = useState<ArticleRecord | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<ArticleRecord | null>(null);
  const [composerInitialCat, setComposerInitialCat] =
    useState<ArticleCategory>('IPL');
  const [composerInitialTeam, setComposerInitialTeam] =
    useState<IplTeamCode>('None');

  const isAdmin = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL
  );

  useEffect(() => {
    testConnection();
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    const baseTitle = 'The Pavilion Dispatch – Cricket News & IPL Journal';
    document.title = readingArticle
      ? `${readingArticle.title} – The Pavilion Dispatch`
      : baseTitle;

    const currentUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = currentUrl;

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = currentUrl;
  }, [readingArticle]);

  useEffect(() => {
    const unsubArticles = subscribeToPublishedArticles(
      (items) => {
        setCloudArticles(items);
        setLoadingFeed(false);
      },
      (err) => {
        setFeedError(err.message);
        setLoadingFeed(false);
      }
    );

    const unsubBriefings = subscribeToIplBriefings(
      (items) => {
        setCloudBriefings(items);
      },
      () => {
        // Starter briefings remain available
      }
    );

    const unsubAds = subscribeToAdSlots(
      (slots) => {
        setAdSlots(slots);
        const persisted = new Set<AdSlotId>();
        for (const id of AD_SLOT_IDS) {
          if (slots[id].updatedAtMs > 0) {
            persisted.add(id);
          }
        }
        setPersistedSlotIds(persisted);
      },
      () => {
        // Default disabled slots remain
      }
    );

    return () => {
      unsubArticles();
      unsubBriefings();
      unsubAds();
    };
  }, []);

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setAdminArticles([]);
      return;
    }
    const unsubAdmin = subscribeToAllArticlesAdmin((items) => {
      setAdminArticles(items);
    });
    return () => unsubAdmin();
  }, [authReady, isAdmin]);

  const publicArticles = cloudArticles;

  const mergedBriefings = useMemo(() => {
    const map = new Map<FranchiseCode, IplBriefingRecord>();
    for (const starter of STARTER_IPL_BRIEFINGS) {
      map.set(starter.teamCode, starter);
    }
    for (const live of cloudBriefings) {
      map.set(live.teamCode, live);
    }
    return Array.from(map.values());
  }, [cloudBriefings]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publicArticles.filter((article) => {
      const matchesCat =
        activeFilter === 'All' || article.category === activeFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.deck.toLowerCase().includes(q) ||
        article.iplTeam.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q)
      );
    });
  }, [publicArticles, activeFilter, searchQuery]);

  const leadArticle = useMemo(() => {
    if (filteredArticles.length === 0) return null;
    return (
      filteredArticles.find((a) => a.featured) || filteredArticles[0]
    );
  }, [filteredArticles]);

  const secondaryArticles = useMemo(() => {
    if (!leadArticle) return [];
    return filteredArticles
      .filter((a) => a.id !== leadArticle.id)
      .slice(0, 3);
  }, [filteredArticles, leadArticle]);

  const archiveArticles = useMemo(() => {
    if (!leadArticle) return [];
    const shownIds = new Set([
      leadArticle.id,
      ...secondaryArticles.map((a) => a.id),
    ]);
    return filteredArticles.filter((a) => !shownIds.has(a.id));
  }, [filteredArticles, leadArticle, secondaryArticles]);

  const handleNavigate = (section: NavSection) => {
    setActiveNav(section);
    if (section === 'top') {
      setActiveFilter('All');
      document.getElementById('top-stories')?.scrollIntoView({ behavior: 'smooth' });
    } else if (section === 'ipl') {
      document.getElementById('ipl-hub')?.scrollIntoView({ behavior: 'smooth' });
    } else if (section === 'reports') {
      setActiveFilter('Match Report');
      document.getElementById('top-stories')?.scrollIntoView({ behavior: 'smooth' });
    } else if (section === 'tactics') {
      setActiveFilter('Tactics');
      document.getElementById('top-stories')?.scrollIntoView({ behavior: 'smooth' });
    } else if (section === 'admin') {
      document.getElementById('admin-panel')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const openNewStoryComposer = (
    category: ArticleCategory = 'IPL',
    iplTeam: IplTeamCode = 'None'
  ) => {
    if (!isAdmin) {
      handleNavigate('admin');
      return;
    }
    setEditingArticle(null);
    setComposerInitialCat(category);
    setComposerInitialTeam(iplTeam);
    setComposerOpen(true);
  };

  const triggerGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg || 'Sign-in could not be completed. Please allow popups and try again.');
      }
    }
  };

  const handlePrimaryHeaderAction = () => {
    if (isAdmin) {
      openNewStoryComposer('IPL', 'None');
    } else if (!user) {
      void triggerGoogleSignIn();
    } else {
      signOutAccount().catch(() => {
        // Ignore sign out error
      });
    }
  };

  const handleOpenEdit = (article: ArticleRecord) => {
    if (!isAdmin) return;
    setReadingArticle(null);
    setEditingArticle(article);
    setComposerOpen(true);
  };

  const handleSubmitArticle = async (input: ArticleInput, existingId?: string) => {
    if (!user || !isAdmin) return;
    if (existingId) {
      await updateArticle(existingId, input);
    } else {
      await createArticle(user, input);
    }
  };

  const handleDeleteArticle = async (articleId: string) => {
    if (!isAdmin) return;
    await removeArticle(articleId);
  };

  const handleSaveBriefing = async (
    briefing: Omit<IplBriefingRecord, 'authorId' | 'updatedAtMs' | 'isStarterSeed'>,
    existsInDb: boolean
  ) => {
    if (!user || !isAdmin) return;
    await saveIplBriefing(user, briefing, existsInDb);
  };

  const todayFormatted = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="min-h-screen flex flex-col bg-[#fbf9f5] text-[#1c1917]">
      <TopBar
        activeSection={activeNav}
        isSignedIn={Boolean(user)}
        isAdmin={isAdmin}
        onNavigate={handleNavigate}
        onPrimaryAction={handlePrimaryHeaderAction}
      />

      {/* Operational Utility Ribbon */}
      <div className="border-b border-stone-200 bg-[#f4f0e8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-stone-800">{todayFormatted}</span>
            <span aria-hidden="true">·</span>
            <span>Cricket & IPL Editorial Broadsheet</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {publicArticles.length}{' '}
              {publicArticles.length === 1 ? 'dispatch' : 'dispatches'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => handleNavigate('admin')}
                className="text-[#1e3a8a] font-medium hover:underline cursor-pointer whitespace-nowrap"
              >
                Admin Panel · {user?.displayName || user?.email}
              </button>
            ) : user ? (
              <span className="text-stone-700 whitespace-nowrap">
                Signed in as{' '}
                <strong className="text-[#1c1917]">
                  {user.displayName || user.email}
                </strong>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void triggerGoogleSignIn()}
                className="text-[#1e3a8a] font-medium hover:underline cursor-pointer whitespace-nowrap"
              >
                Reader Sign In
              </button>
            )}
          </div>
        </div>
      </div>

      {authError && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2 text-xs text-red-800 text-center">
          {authError}
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8">
        <AdPlacement slot={adSlots['top-banner']} compact />

        {/* Masthead & Filter Toolbar */}
        <section id="top-stories" className="pt-8 pb-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-stone-300 mb-8">
            <div className="max-w-2xl">
              <p className="text-xs uppercase tracking-widest text-[#9a3412] font-semibold mb-2">
                Cricket Journalism & IPL Coverage
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-[#1c1917] leading-[1.1]">
                Dispatches from the Crease & the IPL Dugout
              </h1>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search cricket news and IPL teams"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search news or IPL team..."
                  className="pl-9 pr-8 py-2 bg-white border border-stone-300 text-sm text-[#1c1917] placeholder:text-stone-400 w-full sm:w-64 focus:outline-none focus:border-[#1e3a8a]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Category Filter Bar */}
          <div
            role="tablist"
            aria-label="Filter dispatches by category"
            className="flex flex-wrap items-center gap-1.5 pb-8"
          >
            {(['All', ...ARTICLE_CATEGORIES] as FilterTab[]).map((tab) => {
              const active = activeFilter === tab;
              return (
                <button
                  key={tab}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveFilter(tab)}
                  className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    active
                      ? 'bg-[#1c1917] text-white border-[#1c1917]'
                      : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {feedError && (
            <div className="mb-8 p-4 bg-red-50 border border-red-200 text-xs text-red-800">
              Unable to sync live feed: {feedError}
            </div>
          )}

          {loadingFeed && cloudArticles.length === 0 ? (
            <div className="py-16 text-center text-sm text-stone-500">
              Loading dispatches...
            </div>
          ) : !leadArticle ? (
            <div className="py-16 border border-stone-200 bg-white text-center px-6">
              <h2 className="font-serif text-2xl font-bold text-[#1c1917] mb-2">
                {publicArticles.length === 0
                  ? 'No cricket or IPL news posted yet'
                  : 'No matching dispatches found'}
              </h2>
              <p className="text-sm text-stone-600 mb-6 max-w-md mx-auto">
                {publicArticles.length === 0
                  ? isAdmin
                    ? 'Click Post News to write and publish your first cricket or IPL story.'
                    : 'Fresh cricket news and IPL stories will appear here as soon as they are published.'
                  : 'Try clearing your search filter to view all cricket and IPL stories.'}
              </p>
              <div className="flex items-center justify-center gap-3">
                {publicArticles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFilter('All');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 border border-stone-300 text-xs font-medium text-stone-700 hover:text-stone-950 cursor-pointer"
                  >
                    Show All Stories
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openNewStoryComposer('IPL', 'None')}
                    className="px-5 py-2.5 bg-[#1e3a8a] text-white text-xs font-medium hover:bg-[#172554] cursor-pointer"
                  >
                    Post News
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-12">
              {/* Tier 1: Lead Story (Asymmetric 12-col Split) */}
              <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pb-10 border-b border-stone-200">
                <div
                  onClick={() => setReadingArticle(leadArticle)}
                  className="lg:col-span-7 aspect-[16/9] lg:aspect-auto lg:min-h-[380px] overflow-hidden bg-[#ede7db] border border-stone-200 cursor-pointer group"
                >
                  <EditorialImage
                    src={leadArticle.coverImage}
                    alt={leadArticle.title}
                    fallbackTitle={leadArticle.title}
                    className="w-full h-full object-cover group-hover:scale-[1.015] transition-transform duration-300"
                  />
                </div>

                <div className="lg:col-span-5 flex flex-col justify-between py-1">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mb-3">
                      <span className="uppercase tracking-widest text-[#9a3412] font-semibold">
                        {leadArticle.category}
                      </span>
                      {leadArticle.iplTeam !== 'None' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-stone-700">
                            {leadArticle.iplTeam}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{leadArticle.readMinutes} min read</span>
                    </div>

                    <h2
                      onClick={() => setReadingArticle(leadArticle)}
                      className="font-serif text-3xl sm:text-[2.25rem] font-bold leading-[1.18] text-[#1c1917] mb-4 cursor-pointer hover:text-[#1e3a8a] transition-colors"
                    >
                      {leadArticle.title}
                    </h2>

                    <p className="text-base text-stone-600 leading-relaxed mb-6">
                      {leadArticle.deck}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-stone-200 flex items-center justify-between gap-4">
                    <div className="text-xs text-stone-500">
                      <span>By {leadArticle.authorName}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{formatDateShort(leadArticle.createdAtMs)}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setReadingArticle(leadArticle)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1e3a8a] hover:text-[#172554] cursor-pointer whitespace-nowrap"
                    >
                      <span>Read Dispatch</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>

              {/* Tier 2: Secondary Feature Grid */}
              {secondaryArticles.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-10 border-b border-stone-200">
                  {secondaryArticles.map((article) => (
                    <article
                      key={article.id}
                      onClick={() => setReadingArticle(article)}
                      className="flex flex-col cursor-pointer group"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[#ede7db] border border-stone-200 mb-4">
                        <EditorialImage
                          src={article.coverImage}
                          alt={article.title}
                          fallbackTitle={article.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mb-2">
                        <span className="uppercase tracking-wider text-[#9a3412] font-semibold">
                          {article.category}
                        </span>
                        {article.iplTeam !== 'None' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-stone-700">
                              {article.iplTeam}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{article.readMinutes} min read</span>
                      </div>

                      <h3 className="font-serif text-xl font-bold leading-snug text-[#1c1917] group-hover:text-[#1e3a8a] transition-colors mb-2">
                        {article.title}
                      </h3>

                      <p className="text-sm text-stone-600 leading-relaxed line-clamp-3 mb-3 flex-1">
                        {article.deck}
                      </p>

                      <p className="text-xs text-stone-500 pt-2 border-t border-stone-200">
                        {article.authorName} · {formatDateShort(article.createdAtMs)}
                      </p>
                    </article>
                  ))}
                </div>
              )}

              {/* Tier 3: Additional Dispatches List */}
              {archiveArticles.length > 0 && (
                <div>
                  <h2 className="text-xs uppercase tracking-widest text-stone-500 font-semibold mb-4">
                    More Cricket & IPL Dispatches
                  </h2>
                  <div className="divide-y divide-stone-200 border-t border-b border-stone-200">
                    {archiveArticles.map((article) => (
                      <article
                        key={article.id}
                        onClick={() => setReadingArticle(article)}
                        className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer group"
                      >
                        <div className="max-w-3xl">
                          <div className="flex items-center gap-2 text-xs text-stone-500 mb-1.5">
                            <span className="text-[#9a3412] font-semibold uppercase tracking-wider">
                              {article.category}
                            </span>
                            {article.iplTeam !== 'None' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">{article.iplTeam}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>{formatDateShort(article.createdAtMs)}</span>
                          </div>
                          <h3 className="font-serif text-xl font-bold text-[#1c1917] group-hover:text-[#1e3a8a] transition-colors mb-1">
                            {article.title}
                          </h3>
                          <p className="text-sm text-stone-600 line-clamp-2">
                            {article.deck}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0 text-xs font-mono tabular-nums text-stone-500">
                          <span>{article.readMinutes} min</span>
                          <ArrowRight
                            className="w-4 h-4 text-stone-400 group-hover:text-[#1e3a8a] transition-colors"
                            aria-hidden="true"
                          />
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <AdPlacement slot={adSlots['in-feed']} />

        {/* Dedicated IPL Hub Section */}
        <IplHubSection
          briefings={mergedBriefings}
          articles={publicArticles}
          user={user}
          isAdmin={isAdmin}
          onSelectArticle={(article) => setReadingArticle(article)}
          onWriteIplStory={(teamCode) => openNewStoryComposer('IPL', teamCode)}
          onSaveBriefing={handleSaveBriefing}
        />

        {/* Restricted Admin Panel: Visible ONLY when Admin is signed in */}
        {isAdmin && (
          <AdminPanelSection
            user={user}
            isAdmin={isAdmin}
            allArticles={adminArticles}
            briefings={mergedBriefings}
            adSlots={adSlots}
            persistedSlotIds={persistedSlotIds}
            onNewStory={() => openNewStoryComposer('IPL', 'None')}
            onEditStory={handleOpenEdit}
            onReadStory={(article) => setReadingArticle(article)}
            onDeleteStory={handleDeleteArticle}
            onQuickToggle={quickUpdateArticleFlags}
            onWriteIplStory={(teamCode) => openNewStoryComposer('IPL', teamCode)}
            onSaveAdSlot={saveAdSlot}
          />
        )}
      </main>

      <footer className="border-t border-stone-300 bg-[#f4f0e8] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-600">
          <div>
            <span className="font-serif font-bold text-base text-[#1c1917]">
              The Pavilion Dispatch
            </span>
            <span className="mx-2 text-stone-400">·</span>
            <span>Independent Cricket News & IPL Journal</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('top')}
              className="hover:text-[#1c1917] cursor-pointer"
            >
              Top Stories
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('ipl')}
              className="hover:text-[#1c1917] cursor-pointer"
            >
              IPL
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('reports')}
              className="hover:text-[#1c1917] cursor-pointer"
            >
              Match Reports
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleNavigate('admin')}
                className="font-semibold text-[#1e3a8a] hover:underline cursor-pointer"
              >
                Admin Panel
              </button>
            )}
          </div>
        </div>
      </footer>

      <ArticleReaderModal
        article={readingArticle}
        canEdit={Boolean(readingArticle && isAdmin)}
        footerAd={adSlots['article-footer']}
        onClose={() => setReadingArticle(null)}
        onEdit={handleOpenEdit}
        onDelete={handleDeleteArticle}
      />

      <ArticleComposerModal
        open={composerOpen}
        user={user}
        isAdmin={isAdmin}
        editingArticle={editingArticle}
        initialCategory={composerInitialCat}
        initialIplTeam={composerInitialTeam}
        onClose={() => setComposerOpen(false)}
        onSubmit={handleSubmitArticle}
      />
    </div>
  );
}
