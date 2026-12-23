import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Play,
  Search,
} from 'lucide-react';
import { ARTICLES, BLOG_CATEGORIES, VIDEO_ENTRIES, VIDEO_SERIES } from '../data/content';
import type { Article, NavigateOptions, PageId, VideoEntry } from '../types';
import { ResilientImage } from '../components/ResilientImage';
import { FilterBar } from '../components/FilterBar';
import { BookmarkButton } from '../components/BookmarkButton';
import { safeYouTubeId } from '../utils/url';

interface WatchPageProps {
  videos?: VideoEntry[];
  articles?: Article[];
  initialSeries?: string;
  onNavigate?: (page: PageId, options?: NavigateOptions) => void;
}

function resolveRelatedArticles(video: VideoEntry, pool: Article[]): Article[] {
  const byId = (video.relatedArticleIds || [])
    .map((id) => pool.find((a) => a.id === id))
    .filter((a): a is Article => Boolean(a));
  if (byId.length >= 2) return byId.slice(0, 3);

  const seen = new Set(byId.map((a) => a.id));
  const fallback = pool.filter((a) => {
    if (seen.has(a.id)) return false;
    const categoryMatch = Boolean(video.category && a.category === video.category);
    const pathwayMatch = a.pathwayIds.some((pid) => video.pathwayIds.includes(pid));
    return categoryMatch || pathwayMatch;
  });
  return [...byId, ...fallback].slice(0, 3);
}

export function WatchPage({ videos, articles, initialSeries, onNavigate }: WatchPageProps) {
  const videoList = videos && videos.length > 0 ? videos : VIDEO_ENTRIES;
  const articlePool = articles && articles.length > 0 ? articles : ARTICLES;

  const [selectedSeries, setSelectedSeries] = useState<string>(initialSeries || 'All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredVideo, setFeaturedVideo] = useState<VideoEntry>(videoList[0]);
  const [showTranscript, setShowTranscript] = useState(true);

  useEffect(() => {
    if (videoList.length > 0 && !videoList.some((v) => v.id === featuredVideo?.id)) {
      setFeaturedVideo(videoList[0]);
    }
  }, [videoList, featuredVideo?.id]);

  useEffect(() => {
    if (initialSeries) {
      setSelectedSeries(initialSeries);
      const firstMatch = videoList.find((v) => v.series === initialSeries);
      if (firstMatch) setFeaturedVideo(firstMatch);
    }
  }, [initialSeries, videoList]);

  const availableCategories = useMemo(() => {
    const present = new Set(videoList.map((v) => v.category).filter(Boolean));
    return BLOG_CATEGORIES.filter((cat) => present.has(cat));
  }, [videoList]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return videoList.filter((v) => {
      const seriesMatch = selectedSeries === 'All' || v.series === selectedSeries;
      const categoryMatch = selectedCategory === 'All' || v.category === selectedCategory;
      const queryMatch =
        !q ||
        v.title.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.series.toLowerCase().includes(q) ||
        (v.category && v.category.toLowerCase().includes(q)) ||
        (v.transcript && v.transcript.toLowerCase().includes(q));
      return seriesMatch && categoryMatch && queryMatch;
    });
  }, [videoList, selectedSeries, selectedCategory, searchQuery]);

  const verifiedYouTubeId = safeYouTubeId(featuredVideo?.youtubeId);
  const relatedArticles = useMemo(
    () => (featuredVideo ? resolveRelatedArticles(featuredVideo, articlePool) : []),
    [featuredVideo, articlePool]
  );

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <header className="max-w-3xl pb-10 border-b border-[#C9AF7A]/45">
        <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-3">Watch</p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#1F4020]">
          Stories and reflections brought gently to screen.
        </h1>
        <p className="mt-4 text-[16px] leading-[1.75] text-[#4A423A]">
          Privacy-enhanced YouTube embeds with accessible descriptions and transcripts across all
          five series. Entries without a linked YouTube video remain clearly marked until added by
          an administrator.
        </p>
      </header>

      {/* Active Theater Player */}
      {featuredVideo && (
        <section className="py-12 border-b border-[#E6DDC9] grid lg:grid-cols-[1.45fr_1fr] gap-8 lg:gap-12 items-start">
          <div>
            <div className="aspect-video rounded-2xl bg-[#1F2D1B] overflow-hidden relative border border-[#C9AF7A]/50">
              {verifiedYouTubeId ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${verifiedYouTubeId}?rel=0&modestbranding=1`}
                  title={featuredVideo.title}
                  aria-describedby="active-video-accessible-description"
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : (
                <>
                  <ResilientImage
                    src={featuredVideo.imageUrl}
                    alt={featuredVideo.videoDescription || featuredVideo.title}
                    fallbackTitle={featuredVideo.title}
                    className="w-full h-full object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#162213]/90 via-[#162213]/45 to-transparent flex flex-col justify-end p-6 sm:p-8">
                    <p className="inline-flex items-center gap-1.5 text-xs tracking-[0.14em] uppercase text-[#E8DFC8]">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {featuredVideo.series} · {featuredVideo.durationLabel} · Video not yet linked
                      </span>
                    </p>
                    <p className="mt-2 font-serif text-2xl sm:text-3xl text-white max-w-xl leading-snug">
                      No YouTube embed attached yet
                    </p>
                    <p className="mt-2 text-sm text-[#F5F0E7]/90 max-w-md">
                      Once a verified YouTube URL or video ID is saved by the administrator, it will
                      stream directly inside this privacy-enhanced player.
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Accessible Video Description & Transcript */}
            <div
              id="active-video-accessible-description"
              className="mt-6 bg-[#FAF6EE] border border-[#C9AF7A]/60 rounded-2xl p-6"
            >
              <button
                type="button"
                aria-expanded={showTranscript}
                onClick={() => setShowTranscript((prev) => !prev)}
                className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <span className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold">
                  <FileText className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
                  <span>Accessible description &amp; transcript</span>
                </span>
                {showTranscript ? (
                  <ChevronUp className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
                )}
              </button>

              {showTranscript && (
                <div className="mt-4 space-y-4 text-sm leading-[1.75] text-[#2B2621]">
                  <div>
                    <h3 className="text-xs font-semibold text-[#1F4020] mb-1">
                      Video description (for screen readers &amp; non-visual reading)
                    </h3>
                    <p>{featuredVideo.videoDescription || featuredVideo.description}</p>
                  </div>

                  {featuredVideo.transcript && (
                    <div className="pt-4 border-t border-[#E6DDC9]">
                      <h3 className="text-xs font-semibold text-[#1F4020] mb-1">Transcript</h3>
                      <p className="whitespace-pre-line">{featuredVideo.transcript}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="py-1 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#7D5D1E]">
                <span>{featuredVideo.series}</span>
                {featuredVideo.category && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{featuredVideo.category}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{featuredVideo.durationLabel}</span>
                <span aria-hidden="true">·</span>
                <span className={verifiedYouTubeId ? 'font-medium text-[#1F4020]' : 'text-[#6B5F4E]'}>
                  {verifiedYouTubeId ? 'YouTube embed' : 'Link pending'}
                </span>
              </div>
              <h2 className="mt-3 font-serif text-3xl leading-snug text-[#1F4020]">
                {featuredVideo.title}
              </h2>
              <p className="mt-4 text-[15px] leading-[1.75] text-[#4A423A]">
                {featuredVideo.description}
              </p>
              <div className="mt-4">
                <BookmarkButton
                  compact
                  item={{
                    id: featuredVideo.id,
                    kind: 'video',
                    title: featuredVideo.title,
                    subtitle: `${featuredVideo.series} · ${featuredVideo.durationLabel}`,
                    summary: featuredVideo.description,
                    filter: featuredVideo.series,
                  }}
                />
              </div>
            </div>

            {relatedArticles.length > 0 && (
              <div className="pt-6 border-t border-[#E6DDC9]">
                <h3 className="flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold mb-3">
                  <BookOpen className="w-3.5 h-3.5 text-[#566B50]" aria-hidden="true" />
                  <span>Related articles</span>
                </h3>
                <ul className="divide-y divide-[#E6DDC9]">
                  {relatedArticles.map((art) => (
                    <li key={art.id} className="py-3 first:pt-0">
                      <button
                        type="button"
                        onClick={() => onNavigate?.('blog', { articleId: art.id, slug: art.slug })}
                        className="w-full text-left group flex items-start justify-between gap-3 cursor-pointer"
                      >
                        <div>
                          <p className="text-[11px] text-[#7D5D1E]">{art.category}</p>
                          <p className="font-serif text-xl text-[#1F4020] group-hover:text-[#566B50] transition-colors leading-snug">
                            {art.title}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#566B50] mt-1 shrink-0" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Search, Series & Category Filters */}
      <div className="py-7 border-b border-[#C9AF7A]/40 space-y-5">
        <div className="max-w-md relative">
          <Search
            className="w-4 h-4 text-[#4A423A]/60 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="watch-search" className="sr-only">
            Search videos
          </label>
          <input
            id="watch-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search videos, series, or transcripts..."
            className="w-full h-11 pl-10 pr-4 rounded-full bg-white border border-[#C9AF7A]/70 text-sm text-[#2B2621] placeholder:text-[#4A423A]/55 focus:outline-none focus:border-[#566B50]"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <span className="text-[11px] uppercase tracking-[0.14em] text-[#7D5D1E] font-bold w-20 shrink-0">
            Series
          </span>
          <FilterBar
            ariaLabel="Filter videos by series"
            options={['All', ...VIDEO_SERIES]}
            selected={selectedSeries}
            onSelect={setSelectedSeries}
          />
        </div>

        {availableCategories.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#7D5D1E] font-bold w-20 shrink-0">
              Category
            </span>
            <FilterBar
              ariaLabel="Filter videos by category"
              options={['All', ...availableCategories]}
              selected={selectedCategory}
              onSelect={setSelectedCategory}
            />
          </div>
        )}
      </div>

      {/* Video Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-serif text-2xl text-[#1F4020]">No videos match those filters.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedSeries('All');
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="mt-4 text-sm text-[#566B50] underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {filtered.map((video) => {
            const isSelected = featuredVideo?.id === video.id;
            const hasEmbed = Boolean(safeYouTubeId(video.youtubeId));
            return (
              <article key={video.id} className="group">
                <button
                  type="button"
                  onClick={() => {
                    setFeaturedVideo(video);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="w-full text-left cursor-pointer"
                >
                  <div
                    className={`relative aspect-video rounded-2xl overflow-hidden bg-[#E8E0CF] border ${
                      isSelected ? 'border-[#1F4020] ring-2 ring-[#1F4020]/20' : 'border-[#C9AF7A]/40'
                    }`}
                  >
                    <ResilientImage
                      src={video.imageUrl}
                      alt={video.videoDescription || video.title}
                      fallbackTitle={video.series}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#1F2D1B]/75 via-transparent to-transparent"
                      aria-hidden="true"
                    />
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 text-xs text-white tabular-nums">
                      {hasEmbed ? (
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {video.durationLabel} · {hasEmbed ? 'Playable' : 'Link pending'}
                      </span>
                    </span>
                  </div>
                  <div className="pt-4">
                    <p className="text-xs text-[#7D5D1E]">
                      {video.series}
                      {video.category ? ` · ${video.category}` : ''}
                    </p>
                    <h3 className="mt-1.5 font-serif text-2xl leading-snug text-[#1F4020] group-hover:text-[#566B50] transition-colors">
                      {video.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#4A423A] leading-relaxed">
                      {video.description}
                    </p>
                  </div>
                </button>
                <div className="mt-3">
                  <BookmarkButton
                    compact
                    item={{
                      id: video.id,
                      kind: 'video',
                      title: video.title,
                      subtitle: `${video.series} · ${video.durationLabel}`,
                      summary: video.description,
                      filter: video.series,
                    }}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
