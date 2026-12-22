import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import type { NavigateOptions, PageId } from '../types';
import { ARTICLES, AUDIO_EPISODES, BLOG_CATEGORIES } from '../data/content';
import { ResilientImage } from '../components/ResilientImage';

interface BlogPageProps {
  initialCategory?: string;
  initialArticleId?: string;
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

export function BlogPage({ initialCategory, initialArticleId, onNavigate }: BlogPageProps) {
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
    if (initialArticleId) {
      setActiveArticleId(initialArticleId);
    }
  }, [initialArticleId]);

  const activeArticle = useMemo(
    () => ARTICLES.find((a) => a.id === activeArticleId) || null,
    [activeArticleId]
  );

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ARTICLES.filter((article) => {
      const matchesCat = selectedCategory === 'All' || article.category === selectedCategory;
      const matchesQuery =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q) ||
        article.body.some((p) => p.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [selectedCategory, searchQuery]);

  // Article Reader View
  if (activeArticle) {
    const relatedArticles = ARTICLES.filter(
      (a) =>
        a.id !== activeArticle.id &&
        (a.category === activeArticle.category ||
          a.pathwayIds.some((pid) => activeArticle.pathwayIds.includes(pid)))
    ).slice(0, 3);

    const relatedAudio = AUDIO_EPISODES.filter((ep) =>
      ep.pathwayIds.some((pid) => activeArticle.pathwayIds.includes(pid))
    ).slice(0, 2);

    return (
      <article className="max-w-4xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
        <button
          type="button"
          onClick={() => setActiveArticleId(null)}
          className="inline-flex items-center gap-2 text-sm text-[#596B55] hover:text-[#362F2A] mb-10 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to The Blog</span>
        </button>

        <header className="pb-8 border-b border-[#554B43]/15">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#876E44] tracking-wide">
            <span>{activeArticle.category}</span>
            <span aria-hidden="true">·</span>
            <span>{activeArticle.readingTimeMinutes} min read</span>
            <span aria-hidden="true">·</span>
            <span>{activeArticle.publishedLabel}</span>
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
              Illustrated editorial plate · Sample content editable via Admin once connected.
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

        {/* Related Content */}
        <section className="mt-20 pt-12 border-t border-[#554B43]/15">
          <h2 className="font-serif text-3xl text-[#362F2A] mb-8">Continue reflecting</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {relatedArticles.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveArticleId(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-left group cursor-pointer border-t border-[#554B43]/15 pt-5"
              >
                <p className="text-xs text-[#876E44]">{item.category}</p>
                <h3 className="mt-2 font-serif text-xl text-[#362F2A] group-hover:text-[#596B55] transition-colors leading-snug">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-[#554B43] leading-relaxed">{item.excerpt}</p>
              </button>
            ))}
          </div>

          {relatedAudio.length > 0 && (
            <div className="mt-10 pt-8 border-t border-[#554B43]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#876E44] tracking-wide uppercase">Audio companion</p>
                <p className="font-serif text-xl text-[#362F2A] mt-1">{relatedAudio[0].title}</p>
                <p className="text-xs text-[#554B43]">{relatedAudio[0].series} · {relatedAudio[0].durationLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('listen', { filter: relatedAudio[0].series })}
                className="inline-flex items-center gap-2 text-sm text-[#596B55] border-b border-[#596B55]/40 pb-1 self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open in Listen</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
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
          Sample editorial articles arranged across all eight Vivina Reflections categories. Ready
          to be replaced and expanded from the administrator dashboard once Firebase is connected.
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

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter articles by category">
          {['All', ...BLOG_CATEGORIES].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 text-xs tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-[#596B55] text-white border-[#596B55]'
                    : 'bg-white text-[#554B43] border-[#554B43]/15 hover:border-[#596B55]/50 hover:text-[#362F2A]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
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
                onClick={() => {
                  setActiveArticleId(article.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-left flex flex-col h-full cursor-pointer"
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
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs tracking-wide text-[#596B55]">
                  <span>Read reflection</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
