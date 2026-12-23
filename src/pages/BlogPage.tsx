import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Printer, Search, Video } from 'lucide-react';
import type { Article, AudioEpisode, NavigateOptions, PageId, VideoEntry } from '../types';
import { ARTICLES, AUDIO_EPISODES, BLOG_CATEGORIES, VIDEO_ENTRIES } from '../data/content';
import { ResilientImage } from '../components/ResilientImage';
import { FilterBar } from '../components/FilterBar';
import { BookmarkButton } from '../components/BookmarkButton';
import { ClosingReflectionSection } from '../components/ClosingReflectionSection';
import { getArticleClosing } from '../data/closingReflections';

interface BlogPageProps {
  articles?: Article[];
  audioEpisodes?: AudioEpisode[];
  videos?: VideoEntry[];
  initialCategory?: string;
  initialArticleId?: string;
  onArticleChange?: (articleId: string | null) => void;
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

export function BlogPage({
  articles,
  audioEpisodes,
  videos,
  initialCategory,
  initialArticleId,
  onArticleChange,
  onNavigate,
}: BlogPageProps) {
  const articleList = articles && articles.length > 0 ? articles : ARTICLES;
  const audioList = audioEpisodes && audioEpisodes.length > 0 ? audioEpisodes : AUDIO_EPISODES;
  const videoList = videos && videos.length > 0 ? videos : VIDEO_ENTRIES;
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeArticleId, setActiveArticleId] = useState<string | null>(initialArticleId || null);

  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
      setActiveArticleId(null);
    }
  }, [initialCategory]);

  useEffect(() => {
    setActiveArticleId(initialArticleId || null);
  }, [initialArticleId]);

  const selectArticle = (articleId: string | null) => {
    setActiveArticleId(articleId);
    onArticleChange?.(articleId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeArticle = useMemo(
    () => articleList.find((a) => a.id === activeArticleId) || null,
    [articleList, activeArticleId]
  );

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articleList.filter((article) => {
      const matchesCat = selectedCategory === 'All' || article.category === selectedCategory;
      const matchesQuery =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q) ||
        article.body.some((p) => p.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [articleList, selectedCategory, searchQuery]);

  // Article Reader View
  if (activeArticle) {
    const relatedArticles = articleList.filter(
      (a) =>
        a.id !== activeArticle.id &&
        (a.category === activeArticle.category ||
          a.pathwayIds.some((pid) => activeArticle.pathwayIds.includes(pid)))
    ).slice(0, 3);

    const relatedAudio = audioList.filter((ep) =>
      ep.pathwayIds.some((pid) => activeArticle.pathwayIds.includes(pid))
    ).slice(0, 2);

    const relatedVideo = videoList.find(
      (v) =>
        v.category === activeArticle.category ||
        v.pathwayIds.some((pid) => activeArticle.pathwayIds.includes(pid))
    );

    return (
      <article className="max-w-4xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
        <button
          type="button"
          onClick={() => selectArticle(null)}
          className="no-print inline-flex items-center gap-2 text-sm text-[#566B50] hover:text-[#1F4020] mb-10 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to The Blog</span>
        </button>

        <header className="pb-8 border-b border-[#554B43]/15">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#876E44] tracking-wide">
              <span>{activeArticle.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeArticle.readingTimeMinutes} min read</span>
              <span aria-hidden="true">·</span>
              <span>{activeArticle.publishedLabel}</span>
            </div>
            <div className="no-print flex flex-wrap items-center gap-2">
              <BookmarkButton
                item={{
                  id: activeArticle.id,
                  kind: 'article',
                  title: activeArticle.title,
                  subtitle: `${activeArticle.category} · ${activeArticle.readingTimeMinutes} min read`,
                  summary: activeArticle.excerpt,
                  slug: activeArticle.slug,
                }}
              />
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#C9AF7A]/70 bg-[#FAF6EE] hover:bg-white text-xs font-medium text-[#2B2621] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print reflection</span>
              </button>
            </div>
          </div>
          <h1 className="mt-4 font-serif text-4xl sm:text-5xl leading-[1.12] text-[#362F2A]">
            {activeArticle.title}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-[#554B43] max-w-2xl">
            {activeArticle.excerpt}
          </p>
        </header>

        {activeArticle.imageUrl && (
          <figure className="my-10">
            <div className="aspect-[16/10] overflow-hidden bg-[#E8E0D2]">
              <ResilientImage
                src={activeArticle.imageUrl}
                alt={activeArticle.title}
                fallbackTitle={activeArticle.title}
              />
            </div>
            <figcaption className="mt-2.5 text-xs italic font-serif text-[#554B43]/80">
              Illustrated editorial plate · Editable via the administrator dashboard.
            </figcaption>
          </figure>
        )}

        <div className="max-w-2xl mx-auto space-y-6 text-[17px] leading-[1.85] text-[#362F2A]">
          {activeArticle.body.map((paragraph, index) => (
            <div key={index}>
              <p className={index === 0 ? 'drop-cap' : ''}>{paragraph}</p>
              {index === 1 && activeArticle.pullQuote && (
                <blockquote className="my-10 py-7 border-y border-[#A68A5B]/35 text-center font-serif italic text-2xl sm:text-[27px] leading-snug text-[#596B55]">
                  &ldquo;{activeArticle.pullQuote}&rdquo;
                </blockquote>
              )}
            </div>
          ))}
        </div>

        {/* Practical Closing Section (Experiencing, Insight, Questions, Next Steps, Related Content) */}
        <ClosingReflectionSection
          data={getArticleClosing(activeArticle)}
          heading="Before you leave this reflection"
          relatedArticles={relatedArticles}
          relatedAudio={relatedAudio}
          onOpenArticle={(item) => selectArticle(item.id)}
          onNavigate={onNavigate}
        />

        {relatedVideo && (
          <div className="no-print mt-8 bg-[#FAF6EE] border border-[#C9AF7A]/60 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold">
                <Video className="w-3.5 h-3.5 text-[#566B50]" aria-hidden="true" />
                <span>Prefer to watch?</span>
              </p>
              <p className="mt-1 font-serif text-2xl text-[#1F4020] leading-snug">
                {relatedVideo.title}
              </p>
              <p className="mt-1 text-xs text-[#4A423A]">
                {relatedVideo.series} · {relatedVideo.durationLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('watch', { filter: relatedVideo.series })}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium shrink-0 cursor-pointer"
            >
              <span>Open in Watch</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </article>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <header className="max-w-3xl pb-10 border-b border-[#554B43]/15">
        <p className="text-xs tracking-[0.18em] uppercase text-[#876E44] mb-3">The Blog</p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#362F2A]">
          Reflections for life&apos;s quieter and heavier seasons.
        </h1>
        <p className="mt-4 text-[16px] leading-[1.75] text-[#554B43]">
          Sample editorial articles arranged across all eight Vivina Reflections categories.
          Replace, edit, or publish new reflections directly from the administrator dashboard.
        </p>
      </header>

      {/* Search & Category Controls */}
      <div className="py-8 border-b border-[#554B43]/12 space-y-6">
        <div className="max-w-md relative">
          <Search
            className="w-4 h-4 text-[#554B43]/60 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="blog-search" className="sr-only">
            Search articles
          </label>
          <input
            id="blog-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reflections by topic or keyword..."
            className="w-full h-11 pl-10 pr-4 bg-white border border-[#554B43]/20 text-sm text-[#362F2A] placeholder:text-[#554B43]/55 focus:outline-none focus:border-[#596B55]"
          />
        </div>

        <FilterBar
          ariaLabel="Filter articles by category"
          options={['All', ...BLOG_CATEGORIES]}
          selected={selectedCategory}
          onSelect={setSelectedCategory}
        />
      </div>

      {/* Results */}
      {filteredArticles.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-serif text-2xl text-[#362F2A]">No sample reflections match that filter yet.</p>
          <p className="mt-2 text-sm text-[#554B43]">
            Try another keyword or clear the category filter to read all available entries.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="mt-6 h-10 px-5 bg-[#596B55] text-white text-xs tracking-wide cursor-pointer"
          >
            Show all reflections
          </button>
        </div>
      ) : (
        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {filteredArticles.map((article) => (
            <article key={article.id} className="group flex flex-col border-b border-[#554B43]/15 pb-8">
              <button
                type="button"
                onClick={() => selectArticle(article.id)}
                className="text-left flex flex-col flex-1 cursor-pointer"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#E8E0D2] mb-5">
                  <ResilientImage
                    src={article.imageUrl}
                    alt={article.title}
                    fallbackTitle={article.category}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#876E44]">
                  <span>{article.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.readingTimeMinutes} min read</span>
                </div>
                <h2 className="mt-2.5 font-serif text-2xl leading-snug text-[#362F2A] group-hover:text-[#596B55] transition-colors">
                  {article.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#554B43] flex-1">
                  {article.excerpt}
                </p>
              </button>
              <div className="mt-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => selectArticle(article.id)}
                  className="inline-flex items-center gap-1.5 text-xs tracking-wide text-[#596B55] hover:text-[#1F4020] cursor-pointer"
                >
                  <span>Read reflection</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <BookmarkButton
                  compact
                  item={{
                    id: article.id,
                    kind: 'article',
                    title: article.title,
                    subtitle: `${article.category} · ${article.readingTimeMinutes} min read`,
                    summary: article.excerpt,
                    slug: article.slug,
                  }}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
