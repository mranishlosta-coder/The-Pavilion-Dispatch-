import { User } from 'firebase/auth';
import {
  BookOpen,
  ImagePlus,
  Lock,
  LogIn,
  LogOut,
  Megaphone,
  Pencil,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  AD_SLOT_IDS,
  AD_SLOT_LIMITS,
  AdSlotId,
  AdSlotRecord,
  ArticleRecord,
  FranchiseCode,
  IplBriefingRecord,
} from '../types/editorial';
import { ADMIN_EMAIL, signInWithGoogle, signOutAccount } from '../lib/firebase';
import { AdPlacement } from './AdPlacement';

interface AdminPanelSectionProps {
  user: User | null;
  isAdmin: boolean;
  allArticles: ArticleRecord[];
  briefings: IplBriefingRecord[];
  adSlots: Record<AdSlotId, AdSlotRecord>;
  persistedSlotIds: Set<AdSlotId>;
  onNewStory: () => void;
  onEditStory: (article: ArticleRecord) => void;
  onReadStory: (article: ArticleRecord) => void;
  onDeleteStory: (articleId: string) => Promise<void>;
  onQuickToggle: (
    articleId: string,
    patch: { status?: 'published' | 'draft'; featured?: boolean }
  ) => Promise<void>;
  onWriteIplStory: (teamCode: FranchiseCode) => void;
  onSaveAdSlot: (
    slot: Omit<AdSlotRecord, 'updatedAtMs'>,
    existsInDb: boolean
  ) => Promise<void>;
}

type AdminTab = 'articles' | 'ipl' | 'ads';
type StatusFilter = 'all' | 'published' | 'draft';

const SLOT_TITLES: Record<AdSlotId, string> = {
  'top-banner': 'Top Banner (Below Header)',
  'in-feed': 'In-Feed Placement (Between News & IPL Hub)',
  'article-footer': 'Article Reader Footer',
};

function formatDate(ms: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}

export function AdminPanelSection({
  user,
  isAdmin,
  allArticles,
  briefings,
  adSlots,
  persistedSlotIds,
  onNewStory,
  onEditStory,
  onReadStory,
  onDeleteStory,
  onQuickToggle,
  onWriteIplStory,
  onSaveAdSlot,
}: AdminPanelSectionProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('articles');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  // Ad Editor State
  const [editingSlotId, setEditingSlotId] = useState<AdSlotId>('top-banner');
  const [adDraft, setAdDraft] = useState<AdSlotRecord>(adSlots['top-banner']);
  const [savingAd, setSavingAd] = useState(false);

  useEffect(() => {
    setAdDraft(adSlots[editingSlotId]);
    setActionError('');
    setActionSuccess('');
  }, [editingSlotId, adSlots]);

  const publishedCount = allArticles.filter((a) => a.status === 'published').length;
  const draftCount = allArticles.filter((a) => a.status === 'draft').length;
  const iplCount = allArticles.filter(
    (a) => a.category === 'IPL' || a.iplTeam !== 'None'
  ).length;
  const activeAdsCount = AD_SLOT_IDS.filter((id) => adSlots[id].enabled).length;

  const visibleArticles = allArticles.filter((a) =>
    statusFilter === 'all' ? true : a.status === statusFilter
  );

  const handleDelete = async (id: string) => {
    setActionError('');
    try {
      await onDeleteStory(id);
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to delete dispatch.'
      );
    }
  };

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      setActionError('Please upload a PNG, JPG, WebP, or GIF logo image.');
      return;
    }

    setActionError('');
    const reader = new FileReader();
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        setActionError('Unable to read the selected logo file.');
        return;
      }

      const img = new Image();
      img.onload = () => {
        const maxSize = 160;
        const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
        const targetW = Math.max(1, Math.round((img.width || 1) * scale));
        const targetH = Math.max(1, Math.round((img.height || 1) * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setActionError('Unable to process logo image in this browser.');
          return;
        }
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        let dataUrl = canvas.toDataURL('image/png');
        if (dataUrl.length > AD_SLOT_LIMITS.LOGO_URL_MAX) {
          dataUrl = canvas.toDataURL('image/webp', 0.85);
        }
        if (dataUrl.length > AD_SLOT_LIMITS.LOGO_URL_MAX) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        }
        if (dataUrl.length > AD_SLOT_LIMITS.LOGO_URL_MAX) {
          setActionError(
            'Logo image is too detailed to store. Please choose a simpler logo or paste an https:// logo URL.'
          );
          return;
        }

        setAdDraft((prev) => ({ ...prev, logoUrl: dataUrl }));
        setActionSuccess('Logo loaded into preview. Click "Save Sponsorship" to publish.');
      };
      img.onerror = () => {
        setActionError('Could not load the selected image file.');
      };
      img.src = src;
    };
    reader.onerror = () => {
      setActionError('Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAd = async (e: FormEvent) => {
    e.preventDefault();
    setSavingAd(true);
    setActionError('');
    setActionSuccess('');
    try {
      await onSaveAdSlot(
        {
          slotId: adDraft.slotId,
          enabled: adDraft.enabled,
          adType: adDraft.adType,
          sponsorLabel: adDraft.sponsorLabel,
          headline: adDraft.headline,
          description: adDraft.description,
          ctaText: adDraft.ctaText,
          targetUrl: adDraft.targetUrl,
          logoUrl: adDraft.logoUrl,
          adsenseClientId: adDraft.adsenseClientId,
          adsenseSlotId: adDraft.adsenseSlotId,
        },
        persistedSlotIds.has(adDraft.slotId)
      );
      setActionSuccess(`Saved settings for ${SLOT_TITLES[adDraft.slotId]}.`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to save sponsorship.'
      );
    } finally {
      setSavingAd(false);
    }
  };

  return (
    <section
      id="admin-panel"
      aria-labelledby="admin-panel-heading"
      className="py-12 border-t border-stone-300"
    >
      <div className="bg-[#f4f0e8] border border-stone-300 p-6 sm:p-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-stone-300">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#9a3412] font-semibold mb-1.5">
              Restricted Editorial Control
            </p>
            <h2
              id="admin-panel-heading"
              className="font-serif text-2xl sm:text-3xl font-bold text-[#1c1917]"
            >
              Admin Panel
            </h2>
          </div>

          {user ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-stone-700">
                {isAdmin ? (
                  <ShieldCheck className="w-4 h-4 text-[#1e3a8a]" aria-hidden="true" />
                ) : (
                  <Lock className="w-4 h-4 text-[#9a3412]" aria-hidden="true" />
                )}
                <span>
                  {isAdmin ? 'Admin' : 'Reader'}:{' '}
                  <strong className="text-[#1c1917]">{user.email}</strong>
                </span>
              </span>
              {isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={onNewStory}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1e3a8a] text-white text-xs font-medium hover:bg-[#172554] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Post News</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ads')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-stone-300 bg-white text-xs font-medium text-stone-800 hover:border-stone-500 transition-colors cursor-pointer"
                  >
                    <Megaphone className="w-3.5 h-3.5 text-[#9a3412]" aria-hidden="true" />
                    <span>Edit Sponsorship</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => signOutAccount()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:text-stone-950 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1e3a8a] text-white text-sm font-medium hover:bg-[#172554] transition-colors cursor-pointer self-start md:self-auto"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Admin Sign In</span>
            </button>
          )}
        </div>

        {!user ? (
          <div className="pt-6">
            <p className="text-sm text-stone-700 max-w-2xl leading-relaxed">
              Only the website administrator (<strong>{ADMIN_EMAIL}</strong>) can post
              cricket news, update IPL team dossiers, or configure ad placements.
              Visitors can read all published articles freely.
            </p>
          </div>
        ) : !isAdmin ? (
          <div className="mt-6 bg-white border border-stone-300 p-6">
            <h3 className="font-serif text-lg font-bold text-[#1c1917] mb-2">
              Admin Access Required
            </h3>
            <p className="text-sm text-stone-700 leading-relaxed mb-4">
              You are signed in as <strong>{user.email}</strong>. Posting and editing
              is strictly locked to the site administrator account (
              <strong>{ADMIN_EMAIL}</strong>).
            </p>
            <button
              type="button"
              onClick={() => signOutAccount().then(() => signInWithGoogle())}
              className="px-4 py-2 bg-[#1c1917] text-white text-xs font-medium hover:bg-stone-800 cursor-pointer"
            >
              Switch to Admin Google Account
            </button>
          </div>
        ) : (
          <div className="pt-6 space-y-6">
            {/* Admin Metrics Strip */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white border border-stone-200 p-4">
                <dt className="text-[11px] uppercase tracking-wider text-stone-500">
                  Published Stories
                </dt>
                <dd className="font-mono tabular-nums text-2xl font-medium text-[#1c1917] mt-1">
                  {publishedCount}
                </dd>
              </div>
              <div className="bg-white border border-stone-200 p-4">
                <dt className="text-[11px] uppercase tracking-wider text-stone-500">
                  Private Drafts
                </dt>
                <dd className="font-mono tabular-nums text-2xl font-medium text-[#9a3412] mt-1">
                  {draftCount}
                </dd>
              </div>
              <div className="bg-white border border-stone-200 p-4">
                <dt className="text-[11px] uppercase tracking-wider text-stone-500">
                  IPL Coverage
                </dt>
                <dd className="font-mono tabular-nums text-2xl font-medium text-[#1e3a8a] mt-1">
                  {iplCount}
                </dd>
              </div>
              <div className="bg-white border border-stone-200 p-4 flex items-center justify-between gap-2">
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-stone-500">
                    Active Sponsorships
                  </dt>
                  <dd className="font-mono tabular-nums text-2xl font-medium text-[#1c1917] mt-1">
                    {activeAdsCount}/3
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('ads')}
                  className="text-xs font-semibold text-[#1e3a8a] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Edit
                </button>
              </div>
            </dl>

            {/* Admin Sub-Navigation Tabs */}
            <div
              role="tablist"
              aria-label="Admin panel sections"
              className="flex flex-wrap gap-2 border-b border-stone-300 pb-4"
            >
              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'articles'}
                onClick={() => setActiveTab('articles')}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider cursor-pointer border transition-colors ${
                  activeTab === 'articles'
                    ? 'bg-[#1c1917] text-white border-[#1c1917]'
                    : 'bg-white text-stone-700 border-stone-300 hover:border-stone-500'
                }`}
              >
                Manage News ({allArticles.length})
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'ipl'}
                onClick={() => setActiveTab('ipl')}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider cursor-pointer border transition-colors ${
                  activeTab === 'ipl'
                    ? 'bg-[#1c1917] text-white border-[#1c1917]'
                    : 'bg-white text-stone-700 border-stone-300 hover:border-stone-500'
                }`}
              >
                IPL Teams ({briefings.length})
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'ads'}
                onClick={() => setActiveTab('ads')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wider cursor-pointer border transition-colors ${
                  activeTab === 'ads'
                    ? 'bg-[#1c1917] text-white border-[#1c1917]'
                    : 'bg-white text-stone-700 border-stone-300 hover:border-stone-500'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sponsorship & Ads</span>
              </button>
            </div>

            {actionError && (
              <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                {actionError}
              </div>
            )}
            {actionSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                {actionSuccess}
              </div>
            )}

            {/* TAB 1: Manage News */}
            {activeTab === 'articles' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    {(['all', 'published', 'draft'] as StatusFilter[]).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setStatusFilter(f)}
                        className={`px-3 py-1.5 text-xs font-medium capitalize border cursor-pointer ${
                          statusFilter === f
                            ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                            : 'bg-white text-stone-700 border-stone-300'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={onNewStory}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1e3a8a] text-white text-xs font-medium hover:bg-[#172554] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Write New Story</span>
                  </button>
                </div>

                {visibleArticles.length === 0 ? (
                  <div className="bg-white border border-stone-200 p-8 text-center text-sm text-stone-600">
                    No articles in this filter yet. Click “Write New Story” to publish
                    your first cricket or IPL report.
                  </div>
                ) : (
                  <div className="bg-white border border-stone-200 divide-y divide-stone-200">
                    {visibleArticles.map((article) => (
                      <div
                        key={article.id}
                        className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mb-1">
                            <span
                              className={
                                article.status === 'draft'
                                  ? 'text-[#9a3412] font-semibold'
                                  : 'text-[#1e3a8a] font-semibold'
                              }
                            >
                              {article.status === 'draft' ? 'Draft' : 'Published'}
                            </span>
                            {article.featured && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-stone-900">
                                  Lead Story
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>{article.category}</span>
                            {article.iplTeam !== 'None' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">{article.iplTeam}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>{formatDate(article.updatedAtMs)}</span>
                          </div>
                          <h3 className="font-serif text-lg font-bold text-[#1c1917] truncate">
                            {article.title}
                          </h3>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onQuickToggle(article.id, {
                                status:
                                  article.status === 'published'
                                    ? 'draft'
                                    : 'published',
                              })
                            }
                            className="px-2.5 py-1.5 text-xs font-medium border border-stone-300 text-stone-700 hover:text-stone-950 cursor-pointer"
                          >
                            {article.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onQuickToggle(article.id, {
                                featured: !article.featured,
                              })
                            }
                            title="Toggle Lead Story"
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border cursor-pointer ${
                              article.featured
                                ? 'bg-[#1c1917] text-white border-[#1c1917]'
                                : 'border-stone-300 text-stone-700 hover:text-stone-950'
                            }`}
                          >
                            <Star className="w-3 h-3" aria-hidden="true" />
                            <span>{article.featured ? 'Lead' : 'Set Lead'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onReadStory(article)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-stone-300 text-stone-700 hover:text-stone-950 cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Read</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onEditStory(article)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-stone-300 text-stone-700 hover:text-stone-950 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>

                          {confirmDeleteId === article.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDelete(article.id)}
                                className="px-3 py-1.5 text-xs font-medium bg-[#9a3412] text-white cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1.5 text-xs text-stone-600 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(article.id)}
                              aria-label={`Delete ${article.title}`}
                              className="p-1.5 text-stone-500 hover:text-[#9a3412] border border-stone-300 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: IPL Team Briefings */}
            {activeTab === 'ipl' && (
              <div className="bg-white border border-stone-200 divide-y divide-stone-200">
                {briefings.map((team) => (
                  <div
                    key={team.teamCode}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-stone-500 mb-1">
                        <span className="font-mono font-semibold text-[#1c1917]">
                          {team.teamCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Captain: {team.captain}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {team.titlesWon} titles
                        </span>
                      </div>
                      <h3 className="font-serif text-base font-bold text-[#1c1917]">
                        {team.teamName}
                      </h3>
                      <p className="text-xs text-stone-600 line-clamp-1 mt-0.5">
                        {team.seasonBrief}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onWriteIplStory(team.teamCode)}
                        className="px-3 py-1.5 bg-[#1e3a8a] text-white text-xs font-medium hover:bg-[#172554] cursor-pointer whitespace-nowrap"
                      >
                        Post {team.teamCode} News
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          document
                            .getElementById('ipl-hub')
                            ?.scrollIntoView({ behavior: 'smooth' })
                        }
                        className="px-3 py-1.5 border border-stone-300 text-xs font-medium text-stone-700 hover:text-stone-950 cursor-pointer whitespace-nowrap"
                      >
                        Edit Dossier
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 3: Sponsorship & Ads */}
            {activeTab === 'ads' && (
              <div className="space-y-6">
                <div className="bg-white border border-stone-200 p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <p className="text-[11px] uppercase tracking-widest text-stone-500 font-semibold">
                      Live Banner Preview · {SLOT_TITLES[editingSlotId]}
                    </p>
                    <span className="text-[11px] font-medium text-stone-600">
                      {adDraft.enabled ? 'Visible on site' : 'Currently hidden'}
                    </span>
                  </div>
                  <AdPlacement slot={adDraft} preview />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 bg-white border border-stone-200 p-6">
                    <div className="flex flex-wrap gap-2 pb-5 mb-5 border-b border-stone-200">
                      {AD_SLOT_IDS.map((slotId) => (
                        <button
                          key={slotId}
                          type="button"
                          onClick={() => setEditingSlotId(slotId)}
                          className={`px-3 py-1.5 text-xs font-medium border cursor-pointer ${
                            editingSlotId === slotId
                              ? 'bg-[#1c1917] text-white border-[#1c1917]'
                              : 'bg-[#fbf9f5] text-stone-700 border-stone-300'
                          }`}
                        >
                          {SLOT_TITLES[slotId]} ({adSlots[slotId].enabled ? 'On' : 'Off'})
                        </button>
                      ))}
                    </div>

                    <form onSubmit={handleSaveAd} className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <label className="inline-flex items-center gap-2 text-sm font-medium text-[#1c1917] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={adDraft.enabled}
                            onChange={(e) =>
                              setAdDraft((prev) => ({ ...prev, enabled: e.target.checked }))
                            }
                            className="w-4 h-4 accent-[#1e3a8a]"
                          />
                          <span>Enable this sponsorship on the site</span>
                        </label>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setAdDraft((prev) => ({ ...prev, adType: 'sponsor' }))
                            }
                            className={`px-3 py-1 text-xs font-medium border cursor-pointer ${
                              adDraft.adType === 'sponsor'
                                ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                : 'bg-white text-stone-700 border-stone-300'
                            }`}
                          >
                            Affiliate / Sponsor Banner
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setAdDraft((prev) => ({ ...prev, adType: 'adsense' }))
                            }
                            className={`px-3 py-1 text-xs font-medium border cursor-pointer ${
                              adDraft.adType === 'adsense'
                                ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                : 'bg-white text-stone-700 border-stone-300'
                            }`}
                          >
                            Google AdSense
                          </button>
                        </div>
                      </div>

                      {adDraft.adType === 'sponsor' ? (
                        <div className="space-y-4 pt-2">
                          {/* Affiliate Brand Logo Upload & URL */}
                          <div className="p-4 bg-[#fbf9f5] border border-stone-200 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold uppercase tracking-wider text-stone-700">
                                Affiliate Brand Logo
                              </span>
                              <div className="flex items-center gap-2">
                                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1c1917] text-white text-xs font-medium hover:bg-stone-800 cursor-pointer">
                                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Upload Logo</span>
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                    onChange={handleLogoUpload}
                                    className="sr-only"
                                  />
                                </label>
                                {adDraft.logoUrl && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAdDraft((prev) => ({ ...prev, logoUrl: '' }))
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-stone-300 bg-white text-xs text-stone-700 hover:text-[#9a3412] cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Remove</span>
                                  </button>
                                )}
                              </div>
                            </div>

                            {adDraft.logoUrl.startsWith('data:image/') ? (
                              <p className="text-xs text-stone-600">
                                Custom brand logo uploaded from device. Click{' '}
                                <strong>Remove</strong> to switch or paste a URL below.
                              </p>
                            ) : (
                              <div>
                                <label className="block text-[11px] font-medium text-stone-600 mb-1">
                                  Or paste Logo Image URL (https://...)
                                </label>
                                <input
                                  type="url"
                                  maxLength={AD_SLOT_LIMITS.TARGET_URL_MAX}
                                  value={adDraft.logoUrl}
                                  onChange={(e) =>
                                    setAdDraft((prev) => ({
                                      ...prev,
                                      logoUrl: e.target.value,
                                    }))
                                  }
                                  placeholder="https://example.com/brand-logo.png"
                                  className="w-full px-3 py-2 border border-stone-300 bg-white text-sm"
                                />
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1">
                                Brand / Sponsor Label
                              </label>
                              <input
                                type="text"
                                maxLength={AD_SLOT_LIMITS.SPONSOR_LABEL_MAX}
                                value={adDraft.sponsorLabel}
                                onChange={(e) =>
                                  setAdDraft((prev) => ({
                                    ...prev,
                                    sponsorLabel: e.target.value,
                                  }))
                                }
                                className="w-full px-3 py-2 border border-stone-300 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1">
                                Button Text
                              </label>
                              <input
                                type="text"
                                maxLength={AD_SLOT_LIMITS.CTA_MAX}
                                value={adDraft.ctaText}
                                onChange={(e) =>
                                  setAdDraft((prev) => ({
                                    ...prev,
                                    ctaText: e.target.value,
                                  }))
                                }
                                className="w-full px-3 py-2 border border-stone-300 text-sm"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1">
                              Sponsorship Headline
                            </label>
                            <input
                              type="text"
                              maxLength={AD_SLOT_LIMITS.HEADLINE_MAX}
                              value={adDraft.headline}
                              onChange={(e) =>
                                setAdDraft((prev) => ({ ...prev, headline: e.target.value }))
                              }
                              className="w-full px-3 py-2 border border-stone-300 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1">
                              Short Description & Affiliate Disclosure
                            </label>
                            <input
                              type="text"
                              maxLength={AD_SLOT_LIMITS.DESCRIPTION_MAX}
                              value={adDraft.description}
                              onChange={(e) =>
                                setAdDraft((prev) => ({
                                  ...prev,
                                  description: e.target.value,
                                }))
                              }
                              className="w-full px-3 py-2 border border-stone-300 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1">
                              Affiliate / Partner Link (https://...)
                            </label>
                            <input
                              type="url"
                              maxLength={AD_SLOT_LIMITS.TARGET_URL_MAX}
                              value={adDraft.targetUrl}
                              onChange={(e) =>
                                setAdDraft((prev) => ({ ...prev, targetUrl: e.target.value }))
                              }
                              placeholder="https://..."
                              className="w-full px-3 py-2 border border-stone-300 text-sm"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3 pt-2">
                          <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1">
                              AdSense Publisher ID
                            </label>
                            <input
                              type="text"
                              maxLength={AD_SLOT_LIMITS.ADSENSE_ID_MAX}
                              value={adDraft.adsenseClientId}
                              onChange={(e) =>
                                setAdDraft((prev) => ({
                                  ...prev,
                                  adsenseClientId: e.target.value,
                                }))
                              }
                              placeholder="ca-pub-XXXXXXXXXXXXXXXX"
                              className="w-full px-3 py-2 border border-stone-300 text-sm font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1">
                              Ad Unit Slot ID
                            </label>
                            <input
                              type="text"
                              maxLength={AD_SLOT_LIMITS.ADSENSE_ID_MAX}
                              value={adDraft.adsenseSlotId}
                              onChange={(e) =>
                                setAdDraft((prev) => ({
                                  ...prev,
                                  adsenseSlotId: e.target.value,
                                }))
                              }
                              placeholder="1234567890"
                              className="w-full px-3 py-2 border border-stone-300 text-sm font-mono"
                            />
                          </div>
                        </div>
                      )}

                      <div className="pt-2 flex justify-end">
                        <button
                          type="submit"
                          disabled={savingAd}
                          className="px-5 py-2.5 bg-[#1e3a8a] text-white text-xs font-medium hover:bg-[#172554] cursor-pointer disabled:opacity-50"
                        >
                          {savingAd ? 'Saving...' : 'Save Sponsorship'}
                        </button>
                      </div>
                    </form>
                  </div>

                  <div className="lg:col-span-5 bg-white border border-stone-200 p-6 space-y-4">
                    <h3 className="font-serif text-lg font-bold text-[#1c1917]">
                      How to Edit Sponsorships & Logos
                    </h3>
                    <ol className="text-xs text-stone-700 space-y-3 leading-relaxed list-decimal pl-4">
                      <li>
                        <strong>Choose Banner Position:</strong> Pick Top Banner,
                        In-Feed, or Article Footer at the top of the editor.
                      </li>
                      <li>
                        <strong>Upload Affiliate Brand Logo:</strong> Click{' '}
                        <em>Upload Logo</em> to pick a PNG/JPG logo from your phone or
                        computer, or paste an image URL.
                      </li>
                      <li>
                        <strong>Update EarnKaro / Sponsor Link:</strong> Edit the brand
                        label, button text (e.g. <em>Buy on Myntra</em>), headline, and
                        affiliate link, then click <strong>Save Sponsorship</strong>.
                      </li>
                      <li>
                        <strong>Google AdSense (Optional):</strong> Switch to Google
                        AdSense anytime once your domain is approved.
                      </li>
                    </ol>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
