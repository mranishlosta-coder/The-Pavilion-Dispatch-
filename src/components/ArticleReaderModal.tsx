import { Pencil, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AdSlotRecord, ArticleRecord } from '../types/editorial';
import { AdPlacement } from './AdPlacement';
import { EditorialImage } from './EditorialImage';

interface ArticleReaderModalProps {
  article: ArticleRecord | null;
  canEdit: boolean;
  footerAd?: AdSlotRecord;
  onClose: () => void;
  onEdit: (article: ArticleRecord) => void;
  onDelete: (articleId: string) => Promise<void>;
}

function formatEditorialDate(ms: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}

export function ArticleReaderModal({
  article,
  canEdit,
  footerAd,
  onClose,
  onEdit,
  onDelete,
}: ArticleReaderModalProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    setConfirmingDelete(false);
    setDeleting(false);
    setDeleteError('');
  }, [article?.id]);

  useEffect(() => {
    if (!article) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [article, onClose]);

  if (!article) return null;

  const paragraphs = article.body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await onDelete(article.id);
      onClose();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete article.');
      setDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
      className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="min-h-full py-6 sm:py-10 px-4 flex justify-center items-start"
        onClick={(e) => e.stopPropagation()}
      >
        <article className="w-full max-w-3xl bg-[#fbf9f5] border border-stone-300 shadow-xl">
          <div className="sticky top-0 z-10 bg-[#fbf9f5]/95 backdrop-blur-xs border-b border-stone-200 px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-stone-500 min-w-0 truncate">
              <span className="text-[#9a3412] font-semibold">{article.category}</span>
              {article.iplTeam !== 'None' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{article.iplTeam}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{article.readMinutes} min read</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {canEdit && !article.isStarterSeed && (
                <>
                  <button
                    type="button"
                    onClick={() => onEdit(article)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-stone-300 text-stone-700 hover:text-stone-900 hover:border-stone-500 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  {!confirmingDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-stone-300 text-[#9a3412] hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={handleConfirmDelete}
                        className="px-3 py-1.5 text-xs font-medium bg-[#9a3412] text-white hover:bg-[#7c2d12] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {deleting ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => setConfirmingDelete(false)}
                        className="px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </>
              )}
              <button
                type="button"
                aria-label="Close reader"
                onClick={onClose}
                className="p-2 text-stone-600 hover:text-stone-950 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {deleteError && (
            <div className="px-6 py-3 bg-red-50 border-b border-red-200 text-xs text-red-800">
              {deleteError}
            </div>
          )}

          <div className="px-6 sm:px-12 py-8 sm:py-10">
            <header className="mb-8 pb-6 border-b border-stone-200">
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mb-4">
                <span>By {article.authorName}</span>
                <span aria-hidden="true">·</span>
                <span>{formatEditorialDate(article.createdAtMs)}</span>
                {article.status === 'draft' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#9a3412] font-medium">Draft Preview</span>
                  </>
                )}
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-bold leading-tight text-[#1c1917] mb-4">
                {article.title}
              </h1>

              <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-2xl">
                {article.deck}
              </p>
            </header>

            {article.coverImage && (
              <figure className="mb-8">
                <div className="aspect-[16/9] w-full overflow-hidden bg-[#ede7db] border border-stone-200">
                  <EditorialImage
                    src={article.coverImage}
                    alt={article.title}
                    fallbackTitle={article.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                {article.coverCaption && (
                  <figcaption className="text-xs font-serif italic text-stone-500 mt-2.5">
                    {article.coverCaption}
                  </figcaption>
                )}
              </figure>
            )}

            <div className="max-w-2xl mx-auto space-y-5 text-[16px] leading-[1.8] text-stone-800">
              {paragraphs.map((para, idx) => {
                if (para.startsWith('>')) {
                  const quoteText = para.replace(/^>\s*/, '');
                  return (
                    <blockquote
                      key={idx}
                      className="my-8 py-6 border-y border-stone-300 font-serif italic text-xl sm:text-2xl leading-snug text-[#1c1917] text-center"
                    >
                      {quoteText}
                    </blockquote>
                  );
                }

                return (
                  <p
                    key={idx}
                    className={
                      idx === 0
                        ? 'first-letter:text-5xl first-letter:font-serif first-letter:font-bold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none first-letter:text-[#1c1917]'
                        : ''
                    }
                  >
                    {para}
                  </p>
                );
              })}
            </div>
            {footerAd && (
              <div className="max-w-2xl mx-auto pt-4">
                <AdPlacement slot={footerAd} compact />
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
