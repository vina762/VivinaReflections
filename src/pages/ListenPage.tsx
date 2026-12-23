import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  FileText,
  Headphones,
  Pause,
  Play,
  Printer,
  Search,
} from 'lucide-react';
import type { Article, AudioEpisode, NavigateOptions, PageId } from '../types';
import {
  ARTICLES,
  AUDIO_EPISODES,
  AUDIO_SERIES,
  BLOG_CATEGORIES,
  FREE_JOURNAL_SECTIONS,
  IMAGES,
} from '../data/content';
import { ResilientImage } from '../components/ResilientImage';
import { FilterBar } from '../components/FilterBar';
import { BookmarkButton } from '../components/BookmarkButton';
import { safeHttpsUrl } from '../utils/url';
import { formatSeconds } from '../utils/audio';
import { downloadPrintableExerciseSheet } from '../utils/worksheets';

interface ListenPageProps {
  episodes?: AudioEpisode[];
  articles?: Article[];
  initialSeries?: string;
  activeEpisodeId?: string | null;
  isPlaying: boolean;
  onPlayEpisode: (episode: AudioEpisode) => void;
  onNavigate?: (page: PageId, options?: NavigateOptions) => void;
}

function resolveRelatedArticles(episode: AudioEpisode, pool: Article[]): Article[] {
  const byId = (episode.relatedArticleIds || [])
    .map((id) => pool.find((a) => a.id === id))
    .filter((a): a is Article => Boolean(a));
  if (byId.length >= 2) return byId.slice(0, 3);

  const seen = new Set(byId.map((a) => a.id));
  const fallback = pool.filter((a) => {
    if (seen.has(a.id)) return false;
    const categoryMatch = Boolean(episode.category && a.category === episode.category);
    const pathwayMatch = a.pathwayIds.some((pid) => episode.pathwayIds.includes(pid));
    return categoryMatch || pathwayMatch;
  });
  return [...byId, ...fallback].slice(0, 3);
}

function resolveFallbackExercise(episode: AudioEpisode): { title: string; prompt: string } {
  if (episode.pathwayIds.includes('past')) {
    return {
      title: FREE_JOURNAL_SECTIONS[2].heading,
      prompt: FREE_JOURNAL_SECTIONS[2].prompts[1],
    };
  }
  if (episode.pathwayIds.includes('relationships') || episode.pathwayIds.includes('understand-myself')) {
    return {
      title: FREE_JOURNAL_SECTIONS[1].heading,
      prompt: FREE_JOURNAL_SECTIONS[1].prompts[1],
    };
  }
  if (episode.pathwayIds.includes('start-again') || episode.pathwayIds.includes('hope')) {
    return {
      title: FREE_JOURNAL_SECTIONS[3].heading,
      prompt: FREE_JOURNAL_SECTIONS[3].prompts[0],
    };
  }
  return {
    title: FREE_JOURNAL_SECTIONS[0].heading,
    prompt: FREE_JOURNAL_SECTIONS[0].prompts[1],
  };
}

export function ListenPage({
  episodes,
  articles,
  initialSeries,
  activeEpisodeId,
  isPlaying,
  onPlayEpisode,
  onNavigate,
}: ListenPageProps) {
  const episodeList = episodes && episodes.length > 0 ? episodes : AUDIO_EPISODES;
  const articlePool = articles && articles.length > 0 ? articles : ARTICLES;

  const [selectedSeries, setSelectedSeries] = useState<string>(initialSeries || 'All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(episodeList[0]?.id ?? null);

  useEffect(() => {
    if (initialSeries) setSelectedSeries(initialSeries);
  }, [initialSeries]);

  const availableCategories = useMemo(() => {
    const present = new Set(episodeList.map((ep) => ep.category).filter(Boolean));
    return BLOG_CATEGORIES.filter((cat) => present.has(cat));
  }, [episodeList]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return episodeList.filter((ep) => {
      const seriesMatch = selectedSeries === 'All' || ep.series === selectedSeries;
      const categoryMatch = selectedCategory === 'All' || ep.category === selectedCategory;
      const queryMatch =
        !q ||
        ep.title.toLowerCase().includes(q) ||
        ep.description.toLowerCase().includes(q) ||
        ep.series.toLowerCase().includes(q) ||
        (ep.category && ep.category.toLowerCase().includes(q)) ||
        (ep.transcript && ep.transcript.toLowerCase().includes(q));
      return seriesMatch && categoryMatch && queryMatch;
    });
  }, [episodeList, selectedSeries, selectedCategory, searchQuery]);

  const playableCount = useMemo(
    () => episodeList.filter((ep) => Boolean(safeHttpsUrl(ep.audioUrl))).length,
    [episodeList]
  );

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <header className="grid lg:grid-cols-[1.2fr_0.8fr] gap-10 lg:gap-14 items-center pb-14 border-b border-[#C9AF7A]/45">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-3">
            Listen
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#1F4020]">
            Quiet voices for unhurried moments.
          </h1>
          <p className="mt-5 text-[16px] leading-[1.8] text-[#4A423A] max-w-xl">
            Six audio series crafted for reflection, comfort, and clarity. The audio player supports
            full playback, seeking, speed control, transcripts, and background listening across the
            site once recordings are uploaded.
          </p>
          {playableCount === 0 && (
            <p className="mt-5 inline-flex items-start gap-2.5 text-sm text-[#4A423A] bg-[#FAF6EE] border border-[#C9AF7A]/60 rounded-xl px-4 py-3 max-w-xl">
              <Headphones className="w-4 h-4 text-[#7D5D1E] mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Planned episode outlines are listed below for transparency. Actual audio files have
                not been uploaded yet, so playback buttons remain disabled until recordings are
                published.
              </span>
            </p>
          )}
        </div>

        <div className="max-w-sm lg:ml-auto w-full aspect-square rounded-2xl overflow-hidden bg-[#E8E0CF] border border-[#C9AF7A]/50">
          <ResilientImage
            src={IMAGES.listen}
            alt="A quiet study room with a brass lamp, open notebook, teacup, and olive branch at dusk"
            fallbackTitle="Vivina Reflections Audio"
          />
        </div>
      </header>

      {/* Search, Series & Category Filters */}
      <div className="py-7 border-b border-[#C9AF7A]/40 space-y-5">
        <div className="max-w-md relative">
          <Search
            className="w-4 h-4 text-[#4A423A]/60 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="listen-search" className="sr-only">
            Search audio episodes
          </label>
          <input
            id="listen-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search episodes, series, or transcripts..."
            className="w-full h-11 pl-10 pr-4 rounded-full bg-white border border-[#C9AF7A]/70 text-sm text-[#2B2621] placeholder:text-[#4A423A]/55 focus:outline-none focus:border-[#566B50]"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <span className="text-[11px] uppercase tracking-[0.14em] text-[#7D5D1E] font-bold w-20 shrink-0">
            Series
          </span>
          <FilterBar
            ariaLabel="Filter audio by series"
            options={['All', ...AUDIO_SERIES]}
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
              ariaLabel="Filter audio by category"
              options={['All', ...availableCategories]}
              selected={selectedCategory}
              onSelect={setSelectedCategory}
            />
          </div>
        )}
      </div>

      {/* Episode List */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center border-b border-[#E6DDC9]">
          <p className="font-serif text-2xl text-[#1F4020]">No episodes match those filters.</p>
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
        <div className="divide-y divide-[#E6DDC9] border-b border-[#E6DDC9]">
          {filtered.map((episode) => {
            const hasPlayableAudio = Boolean(safeHttpsUrl(episode.audioUrl));
            const isCurrent = activeEpisodeId === episode.id;
            const isExpanded = expandedId === episode.id;
            const relatedArticles = resolveRelatedArticles(episode, articlePool);
            const fallbackExercise = resolveFallbackExercise(episode);
            const displayDuration =
              episode.durationLabel || (episode.durationSeconds > 0 ? formatSeconds(episode.durationSeconds) : '');

            return (
              <article key={episode.id} className="py-8">
                <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-7">
                  {hasPlayableAudio ? (
                    <button
                      type="button"
                      onClick={() => onPlayEpisode(episode)}
                      aria-label={
                        isCurrent && isPlaying
                          ? `Pause ${episode.title}`
                          : `Play ${episode.title}`
                      }
                      className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isCurrent && isPlaying
                          ? 'bg-[#1F4020] text-white'
                          : 'bg-white border border-[#566B50]/60 text-[#1F4020] hover:bg-[#566B50] hover:text-white'
                      }`}
                    >
                      {isCurrent && isPlaying ? (
                        <Pause className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <Play className="w-5 h-5 ml-0.5" aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    <div
                      role="img"
                      aria-label={`Audio recording not yet uploaded for ${episode.title}`}
                      title="Audio recording not yet uploaded"
                      className="w-12 h-12 rounded-full bg-[#F3EDE0] border border-[#C9AF7A]/50 text-[#7D5D1E] flex items-center justify-center shrink-0"
                    >
                      <Clock className="w-4 h-4" aria-hidden="true" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#7D5D1E]">
                      <span>{episode.series}</span>
                      {episode.category && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{episode.category}</span>
                        </>
                      )}
                      {episode.episodeNumber && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{episode.episodeNumber}</span>
                        </>
                      )}
                      {displayDuration && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{displayDuration}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          hasPlayableAudio
                            ? 'font-medium text-[#1F4020]'
                            : 'text-[#6B5F4E]'
                        }
                      >
                        {hasPlayableAudio ? 'Audio ready' : 'Recording pending'}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-serif text-2xl sm:text-[26px] leading-snug text-[#1F4020]">
                      {episode.title}
                    </h2>
                    <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#4A423A] max-w-2xl">
                      {episode.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center shrink-0">
                    <BookmarkButton
                      compact
                      item={{
                        id: episode.id,
                        kind: 'audio',
                        title: episode.title,
                        subtitle: `${episode.series}${displayDuration ? ` · ${displayDuration}` : ''}`,
                        summary: episode.description,
                        filter: episode.series,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : episode.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1.5 text-xs tracking-wide text-[#566B50] hover:text-[#1F4020] whitespace-nowrap shrink-0 cursor-pointer font-medium"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isExpanded ? 'Hide notes & transcript' : 'Notes, transcript & exercise'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-6 sm:pl-[76px] grid lg:grid-cols-[1.3fr_0.9fr] gap-6 max-w-5xl">
                    {/* Notes & Full Transcript */}
                    <div className="space-y-5">
                      <div className="bg-[#FAF6EE] border border-[#C9AF7A]/55 rounded-2xl p-5 text-sm leading-relaxed text-[#2B2621]">
                        <h3 className="text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold mb-2">
                          Episode notes
                        </h3>
                        <p>{episode.transcriptSummary}</p>
                      </div>

                      <div className="bg-white border border-[#E6DDC9] rounded-2xl p-5 text-sm leading-[1.8] text-[#2B2621]">
                        <h3 className="text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold mb-2">
                          Transcript
                        </h3>
                        {episode.transcript ? (
                          <div className="space-y-3 whitespace-pre-line">{episode.transcript}</div>
                        ) : (
                          <p className="text-[#4A423A]">
                            A full transcript has not been published yet for this episode. It will
                            appear here once the recording is uploaded and transcribed.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Companion Exercise & Related Articles */}
                    <div className="space-y-5">
                      <div className="bg-[#F3EDE0]/80 border border-[#566B50]/30 rounded-2xl p-5">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <h3 className="flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#1F4020] font-bold">
                            <Compass className="w-3.5 h-3.5 text-[#566B50]" aria-hidden="true" />
                            <span>Reflection exercise</span>
                          </h3>
                          <button
                            type="button"
                            onClick={() =>
                              downloadPrintableExerciseSheet(
                                episode.title,
                                `${episode.series} · Companion Reflection Exercise`,
                                [episode.exercisePrompt || fallbackExercise.prompt]
                              )
                            }
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full border border-[#566B50]/35 bg-white text-[11px] font-medium text-[#1F4020] hover:bg-[#FAF6EE] cursor-pointer shrink-0"
                          >
                            <Printer className="w-3 h-3" aria-hidden="true" />
                            <span>Print exercise</span>
                          </button>
                        </div>
                        {episode.exercisePrompt ? (
                          <p className="text-sm leading-relaxed text-[#2B2621]">
                            {episode.exercisePrompt}
                          </p>
                        ) : (
                          <>
                            <p className="font-serif text-lg text-[#1F4020]">
                              {fallbackExercise.title}
                            </p>
                            <p className="mt-1.5 text-sm leading-relaxed text-[#2B2621]">
                              {fallbackExercise.prompt}
                            </p>
                          </>
                        )}
                      </div>

                      {relatedArticles.length > 0 && (
                        <div className="bg-white border border-[#C9AF7A]/55 rounded-2xl p-5">
                          <h3 className="flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold mb-3">
                            <BookOpen className="w-3.5 h-3.5 text-[#566B50]" aria-hidden="true" />
                            <span>Related articles</span>
                          </h3>
                          <ul className="divide-y divide-[#E6DDC9]">
                            {relatedArticles.map((art) => (
                              <li key={art.id} className="py-2.5 first:pt-0 last:pb-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onNavigate?.('blog', { articleId: art.id, slug: art.slug })
                                  }
                                  className="w-full text-left group flex items-start justify-between gap-3 cursor-pointer"
                                >
                                  <div>
                                    <p className="text-[11px] text-[#7D5D1E]">{art.category}</p>
                                    <p className="font-serif text-lg text-[#1F4020] group-hover:text-[#566B50] transition-colors leading-snug">
                                      {art.title}
                                    </p>
                                  </div>
                                  <ArrowRight
                                    className="w-4 h-4 text-[#566B50] mt-1 shrink-0"
                                    aria-hidden="true"
                                  />
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
