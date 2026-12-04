import { User } from 'firebase/auth';
import { LogIn, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import {
  ALL_IPL_TEAM_OPTIONS,
  ARTICLE_CATEGORIES,
  ARTICLE_LIMITS,
  ArticleCategory,
  ArticleRecord,
  COVER_PRESETS,
  IplTeamCode,
} from '../types/editorial';
import { ArticleInput, computeReadMinutes } from '../lib/editorialService';
import { signInWithGoogle } from '../lib/firebase';
import { EditorialImage } from './EditorialImage';

interface ArticleComposerModalProps {
  open: boolean;
  user: User | null;
  isAdmin: boolean;
  editingArticle: ArticleRecord | null;
  initialCategory?: ArticleCategory;
  initialIplTeam?: IplTeamCode;
  onClose: () => void;
  onSubmit: (input: ArticleInput, existingId?: string) => Promise<void>;
}

export function ArticleComposerModal({
  open,
  user,
  isAdmin,
  editingArticle,
  initialCategory = 'IPL',
  initialIplTeam = 'None',
  onClose,
  onSubmit,
}: ArticleComposerModalProps) {
  const [title, setTitle] = useState('');
  const [deck, setDeck] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<ArticleCategory>(initialCategory);
  const [iplTeam, setIplTeam] = useState<IplTeamCode>(initialIplTeam);
  const [coverImage, setCoverImage] = useState(COVER_PRESETS[0].path);
  const [coverCaption, setCoverCaption] = useState(COVER_PRESETS[0].defaultCaption);
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [featured, setFeatured] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    if (editingArticle) {
      setTitle(editingArticle.title);
      setDeck(editingArticle.deck);
      setBody(editingArticle.body);
      setCategory(editingArticle.category);
      setIplTeam(editingArticle.iplTeam);
      setCoverImage(editingArticle.coverImage || COVER_PRESETS[0].path);
      setCoverCaption(editingArticle.coverCaption);
      setStatus(editingArticle.status);
      setFeatured(editingArticle.featured);
    } else {
      setTitle('');
      setDeck('');
      setBody('');
      setCategory(initialCategory);
      setIplTeam(initialIplTeam);
      setCoverImage(COVER_PRESETS[0].path);
      setCoverCaption(COVER_PRESETS[0].defaultCaption);
      setStatus('published');
      setFeatured(false);
    }
  }, [open, editingArticle, initialCategory, initialIplTeam]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSignIn = async () => {
    setSigningIn(true);
    setErrorMsg('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      await onSubmit(
        {
          title,
          deck,
          body,
          category,
          iplTeam,
          coverImage,
          coverCaption,
          status,
          featured,
        },
        editingArticle && !editingArticle.isStarterSeed ? editingArticle.id : undefined
      );
      onClose();
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Could not save article.';
      try {
        const parsed = JSON.parse(msg);
        if (parsed && typeof parsed.error === 'string') {
          msg = parsed.error;
        }
      } catch {
        // plain error message
      }
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const readMins = computeReadMinutes(body);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingArticle ? 'Edit cricket story' : 'Publish cricket story'}
      className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="min-h-full py-6 sm:py-10 px-4 flex justify-center items-start"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-full max-w-3xl bg-[#fbf9f5] border border-stone-300 shadow-xl">
          <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-4 bg-[#f4f0e8]">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#9a3412] font-medium">
                Admin Newsroom
              </p>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#1c1917]">
                {editingArticle ? 'Edit Dispatch' : 'Publish Cricket & IPL News'}
              </h2>
            </div>
            <button
              type="button"
              aria-label="Close studio"
              onClick={onClose}
              className="p-2 text-stone-600 hover:text-stone-950 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {!user ? (
            <div className="p-8 sm:p-12 text-center max-w-md mx-auto">
              <h3 className="font-serif text-2xl font-bold text-[#1c1917] mb-3">
                Administrator Sign-In Required
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed mb-6">
                Only the site administrator can publish or edit cricket news and IPL
                articles.
              </p>
              {errorMsg && (
                <p className="mb-4 text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">
                  {errorMsg}
                </p>
              )}
              <button
                type="button"
                disabled={signingIn}
                onClick={handleSignIn}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#1e3a8a] text-white text-sm font-medium hover:bg-[#172554] transition-colors cursor-pointer disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
            </div>
          ) : !isAdmin ? (
            <div className="p-8 sm:p-12 text-center max-w-md mx-auto">
              <h3 className="font-serif text-2xl font-bold text-[#1c1917] mb-3">
                Publishing Restricted to Admin
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed mb-6">
                Signed in as <strong>{user.email}</strong>. Only the website
                administrator can create or edit news posts.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 bg-[#1c1917] text-white text-sm font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleFormSubmit} className="p-6 sm:p-8 space-y-6">
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="article-category"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                  >
                    Section
                  </label>
                  <select
                    id="article-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ArticleCategory)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 text-sm text-[#1c1917] focus:outline-none focus:border-[#1e3a8a]"
                  >
                    {ARTICLE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="article-ipl-team"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                  >
                    IPL Franchise Focus
                  </label>
                  <select
                    id="article-ipl-team"
                    value={iplTeam}
                    onChange={(e) => setIplTeam(e.target.value as IplTeamCode)}
                    className="w-full px-3 py-2.5 bg-white border border-stone-300 text-sm text-[#1c1917] focus:outline-none focus:border-[#1e3a8a]"
                  >
                    {ALL_IPL_TEAM_OPTIONS.map((team) => (
                      <option key={team} value={team}>
                        {team === 'None' ? 'General Cricket (No IPL Tag)' : team}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="article-title"
                    className="text-xs font-semibold uppercase tracking-wider text-stone-700"
                  >
                    Headline
                  </label>
                  <span className="text-xs font-mono tabular-nums text-stone-500">
                    {title.length}/{ARTICLE_LIMITS.TITLE_MAX}
                  </span>
                </div>
                <input
                  id="article-title"
                  type="text"
                  required
                  minLength={ARTICLE_LIMITS.TITLE_MIN}
                  maxLength={ARTICLE_LIMITS.TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Bumrah and Boult Dismantle Top Order in Wankhede Thriller"
                  className="w-full px-3.5 py-2.5 bg-white border border-stone-300 font-serif text-lg text-[#1c1917] placeholder:text-stone-400 focus:outline-none focus:border-[#1e3a8a]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="article-deck"
                    className="text-xs font-semibold uppercase tracking-wider text-stone-700"
                  >
                    Summary / Deck
                  </label>
                  <span className="text-xs font-mono tabular-nums text-stone-500">
                    {deck.length}/{ARTICLE_LIMITS.DECK_MAX}
                  </span>
                </div>
                <textarea
                  id="article-deck"
                  rows={2}
                  required
                  minLength={ARTICLE_LIMITS.DECK_MIN}
                  maxLength={ARTICLE_LIMITS.DECK_MAX}
                  value={deck}
                  onChange={(e) => setDeck(e.target.value)}
                  placeholder="A crisp one-sentence lead explaining what happened or why this IPL story matters."
                  className="w-full px-3.5 py-2.5 bg-white border border-stone-300 text-sm text-[#1c1917] placeholder:text-stone-400 focus:outline-none focus:border-[#1e3a8a]"
                />
              </div>

              <div className="border border-stone-200 bg-[#f4f0e8]/60 p-4 space-y-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-stone-700">
                  Cover Photography
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {COVER_PRESETS.map((preset) => {
                    const selected = coverImage === preset.path;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setCoverImage(preset.path);
                          setCoverCaption(preset.defaultCaption);
                        }}
                        className={`text-left border transition-colors cursor-pointer overflow-hidden ${
                          selected
                            ? 'border-[#1e3a8a] ring-1 ring-[#1e3a8a]'
                            : 'border-stone-300 hover:border-stone-500'
                        }`}
                      >
                        <div className="aspect-[4/3] w-full bg-stone-200">
                          <EditorialImage
                            src={preset.path}
                            alt={preset.label}
                            fallbackTitle={preset.label}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="block px-2 py-1 text-[11px] font-medium text-stone-800 truncate bg-white">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label
                      htmlFor="article-cover-url"
                      className="block text-[11px] font-medium text-stone-600 mb-1"
                    >
                      Or custom image URL (optional)
                    </label>
                    <input
                      id="article-cover-url"
                      type="text"
                      maxLength={ARTICLE_LIMITS.COVER_IMAGE_MAX}
                      value={coverImage}
                      onChange={(e) => setCoverImage(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-stone-300 text-xs text-stone-800 focus:outline-none focus:border-[#1e3a8a]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="article-cover-caption"
                      className="block text-[11px] font-medium text-stone-600 mb-1"
                    >
                      Photo caption
                    </label>
                    <input
                      id="article-cover-caption"
                      type="text"
                      maxLength={ARTICLE_LIMITS.COVER_CAPTION_MAX}
                      value={coverCaption}
                      onChange={(e) => setCoverCaption(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-stone-300 text-xs text-stone-800 focus:outline-none focus:border-[#1e3a8a]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="article-body"
                    className="text-xs font-semibold uppercase tracking-wider text-stone-700"
                  >
                    Full Story Body
                  </label>
                  <span className="text-xs font-mono tabular-nums text-stone-500">
                    Est. {readMins} min read · {body.length}/{ARTICLE_LIMITS.BODY_MAX}
                  </span>
                </div>
                <textarea
                  id="article-body"
                  rows={10}
                  required
                  minLength={ARTICLE_LIMITS.BODY_MIN}
                  maxLength={ARTICLE_LIMITS.BODY_MAX}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={`Write your full match report, IPL analysis, or player feature here.\n\nSeparate paragraphs with a blank line. Start a line with > to highlight a pull quote.`}
                  className="w-full px-3.5 py-3 bg-white border border-stone-300 text-[15px] leading-relaxed text-[#1c1917] placeholder:text-stone-400 focus:outline-none focus:border-[#1e3a8a]"
                />
              </div>

              <div className="pt-2 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-5">
                  <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => setFeatured(e.target.checked)}
                      className="w-4 h-4 accent-[#1e3a8a]"
                    />
                    <span>Feature as Lead Story</span>
                  </label>

                  <div className="flex items-center gap-2 text-sm">
                    <button
                      type="button"
                      onClick={() => setStatus('published')}
                      className={`px-3 py-1 text-xs font-medium border cursor-pointer ${
                        status === 'published'
                          ? 'bg-[#1c1917] text-white border-[#1c1917]'
                          : 'bg-white text-stone-600 border-stone-300'
                      }`}
                    >
                      Publish Live
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus('draft')}
                      className={`px-3 py-1 text-xs font-medium border cursor-pointer ${
                        status === 'draft'
                          ? 'bg-[#9a3412] text-white border-[#9a3412]'
                          : 'bg-white text-stone-600 border-stone-300'
                      }`}
                    >
                      Save Draft
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-sm font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 bg-[#1e3a8a] text-white text-sm font-medium hover:bg-[#172554] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {submitting
                      ? 'Saving...'
                      : status === 'draft'
                        ? 'Save Draft'
                        : editingArticle
                          ? 'Update Story'
                          : 'Publish Story'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
