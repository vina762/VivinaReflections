import { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Download,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { Article, NavigateOptions, PageId } from '../types';
import { ARTICLES } from '../data/content';
import { COMPANION_WORKSHEETS } from '../data/worksheets';
import { useReader } from '../context/ReaderContext';
import type { BookmarkItem, BookmarkKind } from '../utils/quietShelf';
import { downloadCompanionWorksheet } from '../utils/worksheets';

interface QuietShelfPageProps {
  articles?: Article[];
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
  onOpenPrivacy: () => void;
}

const KIND_LABELS: Record<BookmarkKind, string> = {
  article: 'Articles',
  audio: 'Audio',
  video: 'Videos',
  exercise: 'Exercises',
  worksheet: 'Worksheets',
  resource: 'Resources',
};

export function QuietShelfPage({
  articles,
  onNavigate,
  onOpenPrivacy,
}: QuietShelfPageProps) {
  const { bookmarks, prefs, copy, removeBookmark } = useReader();
  const [filterKind, setFilterKind] = useState<'all' | BookmarkKind>('all');

  const articleSuggestions = (articles && articles.length > 0 ? articles : ARTICLES).slice(0, 3);

  const filtered =
    filterKind === 'all' ? bookmarks : bookmarks.filter((b) => b.kind === filterKind);

  const openItem = (item: BookmarkItem) => {
    if (item.kind === 'article') {
      onNavigate('blog', { articleId: item.id, slug: item.slug });
    } else if (item.kind === 'audio') {
      onNavigate('listen', { filter: item.filter });
    } else if (item.kind === 'video') {
      onNavigate('watch', { filter: item.filter });
    } else if (item.kind === 'worksheet') {
      const ws = COMPANION_WORKSHEETS.find((w) => w.id === item.id);
      if (ws) downloadCompanionWorksheet(ws);
      else onNavigate('journey');
    } else if (item.kind === 'exercise') {
      onNavigate('journey');
    } else {
      onNavigate('resources');
    }
  };

  const presentKinds = Array.from(new Set(bookmarks.map((b) => b.kind)));

  return (
    <div className="max-w-5xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <header className="pb-10 border-b border-[#C9AF7A]/45 space-y-4">
        <p className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold">
          <Bookmark className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
          <span>{copy.shelf.title}</span>
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#1F4020]">
          {copy.shelf.title}
        </h1>
        <p className="text-[16px] leading-[1.75] text-[#4A423A] max-w-2xl">
          {copy.shelf.subtitle}
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-1">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#566B50]">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{copy.shelf.localNotice}</span>
          </span>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="text-xs text-[#1F4020] underline hover:text-[#566B50] cursor-pointer"
          >
            {copy.nav.privacy}
          </button>
        </div>
      </header>

      {!prefs.allowLocalStorage && (
        <div className="mt-8 rounded-xl bg-[#FCF5E5] border border-[#C59B42]/50 p-5 text-sm text-[#4A423A] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p>
            Local saving is currently paused in your privacy settings. Turn it on to keep bookmarks
            between visits on this device.
          </p>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="h-9 px-4 rounded-full bg-[#1F4020] text-white text-xs font-medium shrink-0 cursor-pointer"
          >
            Open Privacy Controls
          </button>
        </div>
      )}

      {bookmarks.length === 0 ? (
        <section className="py-14 space-y-10">
          <div className="bg-white rounded-2xl border border-[#C9AF7A]/60 p-8 sm:p-10 max-w-2xl">
            <h2 className="font-serif text-3xl text-[#1F4020]">{copy.shelf.emptyTitle}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#4A423A]">
              {copy.shelf.emptyBody}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('blog')}
                className="h-10 px-5 rounded-full bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium cursor-pointer"
              >
                Browse The Blog
              </button>
              <button
                type="button"
                onClick={() => onNavigate('seven-days')}
                className="h-10 px-5 rounded-full border border-[#C9AF7A]/70 text-[#2B2621] hover:bg-[#F7F2E7] text-xs font-medium cursor-pointer"
              >
                Start Seven Days of Reflection
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E6DDC9]">
            <p className="text-xs uppercase tracking-[0.16em] text-[#7D5D1E] font-bold mb-4">
              A quiet place to begin
            </p>
            <div className="grid md:grid-cols-3 gap-6">
              {articleSuggestions.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => onNavigate('blog', { articleId: art.id, slug: art.slug })}
                  className="text-left bg-[#FAF6EE] hover:bg-white rounded-xl border border-[#C9AF7A]/55 p-5 transition-colors cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs text-[#7D5D1E]">
                      {art.category} · {art.readingTimeMinutes} min read
                    </p>
                    <h3 className="mt-2 font-serif text-2xl text-[#1F4020] leading-snug">
                      {art.title}
                    </h3>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#566B50] font-medium">
                    <span>Read reflection</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <section className="py-8 space-y-6">
          {presentKinds.length > 1 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter saved items">
              <button
                type="button"
                onClick={() => setFilterKind('all')}
                aria-pressed={filterKind === 'all'}
                className={`h-8 px-3.5 rounded-full text-xs font-medium border cursor-pointer ${
                  filterKind === 'all'
                    ? 'bg-[#1F4020] text-white border-[#1F4020]'
                    : 'bg-[#FAF6EE] text-[#2B2621] border-[#C9AF7A]/60 hover:bg-white'
                }`}
              >
                All ({bookmarks.length})
              </button>
              {presentKinds.map((kind) => {
                const count = bookmarks.filter((b) => b.kind === kind).length;
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setFilterKind(kind)}
                    aria-pressed={filterKind === kind}
                    className={`h-8 px-3.5 rounded-full text-xs font-medium border cursor-pointer ${
                      filterKind === kind
                        ? 'bg-[#1F4020] text-white border-[#1F4020]'
                        : 'bg-[#FAF6EE] text-[#2B2621] border-[#C9AF7A]/60 hover:bg-white'
                    }`}
                  >
                    {KIND_LABELS[kind]} ({count})
                  </button>
                );
              })}
            </div>
          )}

          <div className="divide-y divide-[#E6DDC9] bg-white rounded-2xl border border-[#C9AF7A]/60">
            {filtered.map((item) => (
              <article
                key={`${item.kind}:${item.id}`}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-[#7D5D1E]">
                    {KIND_LABELS[item.kind]} · {item.subtitle}
                  </p>
                  <h2 className="mt-1 font-serif text-2xl text-[#1F4020] leading-snug">
                    {item.title}
                  </h2>
                  {item.summary && (
                    <p className="mt-1.5 text-sm text-[#4A423A] line-clamp-2 max-w-2xl">
                      {item.summary}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openItem(item)}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium cursor-pointer"
                  >
                    {item.kind === 'worksheet' ? (
                      <>
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download</span>
                      </>
                    ) : (
                      <>
                        <span>Open</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBookmark(item.kind, item.id)}
                    aria-label={`Remove ${item.title} from My Quiet Shelf`}
                    className="h-9 w-9 rounded-full border border-[#C9AF7A]/70 flex items-center justify-center text-[#8B3A2B] hover:bg-[#FDF2F0] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
