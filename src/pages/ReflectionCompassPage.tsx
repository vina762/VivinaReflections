import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Download,
  Headphones,
  HeartHandshake,
  HeartPulse,
  HelpCircle,
  Pause,
  Play,
  Printer,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
  Sunrise,
  Users,
  Video,
  type LucideIcon,
} from 'lucide-react';
import type {
  Article,
  AudioEpisode,
  AudioSeries,
  BlogCategory,
  NavigateOptions,
  PageId,
  SupportEntry,
  VideoEntry,
  VideoSeries,
} from '../types';
import {
  ARTICLES,
  AUDIO_EPISODES,
  FREE_JOURNAL_SECTIONS,
  JOURNALS,
  VIDEO_ENTRIES,
} from '../data/content';
import { BookmarkButton } from '../components/BookmarkButton';
import { FormatChoiceBar, type FormatFilter } from '../components/FormatChoiceBar';
import { safeHttpsUrl } from '../utils/url';
import { isPubliclyCurrentSupportEntry } from '../utils/supportVerification';
import { downloadPrintableExerciseSheet } from '../utils/worksheets';

interface CompassPathway {
  id: string;
  label: string;
  subtitle: string;
  reflectionNote: string;
  icon: LucideIcon;
  pathwayIds: string[];
  blogCategories: BlogCategory[];
  audioSeries: AudioSeries[];
  videoSeries: VideoSeries[];
  exercises: { title: string; prompt: string; sourceLabel: string }[];
  showSupportNotice?: boolean;
}

const freeExercisePrompts = JOURNALS.find((j) => j.id === 'jrn-free-exercises')?.prompts || [];
const freeJournalPrompts = JOURNALS.find((j) => j.id === 'jrn-free-self-reflection')?.prompts || [];

export const COMPASS_PATHWAYS: CompassPathway[] = [
  {
    id: 'pain-disappointment',
    label: 'Pain and disappointment',
    subtitle: 'When expectations broke or something hurts quietly.',
    reflectionNote:
      'Pain deserves honesty before advice. Start gently with words that make room for grief without rushing you past it.',
    icon: HeartPulse,
    pathwayIds: ['hurting-heal'],
    blogCategories: ['Healing and Recovery', 'Emotional Wellbeing'],
    audioSeries: ['Whispers to the Wounded', 'Grace for Today'],
    videoSeries: ['Deep Reflections', 'Illustrated Life Stories'],
    exercises: [
      {
        title: FREE_JOURNAL_SECTIONS[0].heading,
        prompt: FREE_JOURNAL_SECTIONS[0].prompts[1],
        sourceLabel: 'Free Self-Reflection Journal',
      },
      {
        title: 'Naming the weight honestly',
        prompt: freeJournalPrompts[0] || FREE_JOURNAL_SECTIONS[0].prompts[2],
        sourceLabel: 'Free Self-Reflection Journal',
      },
    ],
    showSupportNotice: true,
  },
  {
    id: 'relationships',
    label: 'Relationships',
    subtitle: 'Distance, boundaries, family tension, or unspoken hurt.',
    reflectionNote:
      'Healthy connection begins with clear eyes and calm honesty—both toward the people you love and toward yourself.',
    icon: Users,
    pathwayIds: ['relationships'],
    blogCategories: ['Relationships'],
    audioSeries: ['Conversations with Vivina', 'Letters Never Sent'],
    videoSeries: ['Conversations with Vivina'],
    exercises: [
      {
        title: 'The Gentle Boundary Sentence',
        prompt: freeExercisePrompts[2] || FREE_JOURNAL_SECTIONS[1].prompts[1],
        sourceLabel: 'Free Reflection Exercises',
      },
      {
        title: FREE_JOURNAL_SECTIONS[1].heading,
        prompt: FREE_JOURNAL_SECTIONS[1].prompts[1],
        sourceLabel: 'Free Self-Reflection Journal',
      },
    ],
  },
  {
    id: 'regret-past',
    label: 'Regret and the past',
    subtitle: 'Old choices or unfinished chapters still replaying.',
    reflectionNote:
      'Regret can clarify what matters now without becoming a life sentence. Keep the lesson; loosen the grip of yesterday.',
    icon: RotateCcw,
    pathwayIds: ['past'],
    blogCategories: ["Life's Difficult Truths", 'Healing and Recovery'],
    audioSeries: ['Letters Never Sent', 'Unshackle Within'],
    videoSeries: ['Deep Reflections', 'Illustrated Life Stories'],
    exercises: [
      {
        title: FREE_JOURNAL_SECTIONS[2].heading,
        prompt: FREE_JOURNAL_SECTIONS[2].prompts[1],
        sourceLabel: 'Free Self-Reflection Journal',
      },
      {
        title: 'Compassion for a younger season',
        prompt: FREE_JOURNAL_SECTIONS[2].prompts[2],
        sourceLabel: 'Free Self-Reflection Journal',
      },
    ],
  },
  {
    id: 'feeling-lost',
    label: 'Feeling lost',
    subtitle: 'Moving through routine while feeling unsure or disconnected.',
    reflectionNote:
      'Not knowing your next chapter is not failure. Often it is an invitation to slow down and notice what truly restores you.',
    icon: HelpCircle,
    pathwayIds: ['lost'],
    blogCategories: ['Emotional Wellbeing', 'Understanding Yourself'],
    audioSeries: ['Quiet Truths', 'Grace for Today'],
    videoSeries: ['Short Reflections', 'Special Series'],
    exercises: [
      {
        title: 'The Two-Column Pause',
        prompt: freeExercisePrompts[0] || FREE_JOURNAL_SECTIONS[0].prompts[0],
        sourceLabel: 'Free Reflection Exercises',
      },
      {
        title: FREE_JOURNAL_SECTIONS[0].heading,
        prompt: FREE_JOURNAL_SECTIONS[0].prompts[0],
        sourceLabel: 'Free Self-Reflection Journal',
      },
    ],
  },
  {
    id: 'starting-again',
    label: 'Starting again',
    subtitle: 'Rebuilding patiently after loss, change, or a closed door.',
    reflectionNote:
      'Fresh beginnings are rarely loud. Most enduring new chapters start with one steady, honest morning at a time.',
    icon: Sunrise,
    pathwayIds: ['start-again'],
    blogCategories: ['Starting Again', 'Personal Growth'],
    audioSeries: ['Unshackle Within', 'Conversations with Vivina'],
    videoSeries: ['Illustrated Life Stories', 'Special Series'],
    exercises: [
      {
        title: FREE_JOURNAL_SECTIONS[3].heading,
        prompt: FREE_JOURNAL_SECTIONS[3].prompts[0],
        sourceLabel: 'Free Self-Reflection Journal',
      },
      {
        title: 'One kind next step',
        prompt: freeJournalPrompts[3] || FREE_JOURNAL_SECTIONS[3].prompts[2],
        sourceLabel: 'Free Self-Reflection Journal',
      },
    ],
  },
  {
    id: 'difficult-decisions',
    label: 'Difficult decisions',
    subtitle: 'Weighing a major choice under pressure or uncertainty.',
    reflectionNote:
      'Urgency often borrows the voice of wisdom. A short pause helps you choose what you will still respect a year from now.',
    icon: Scale,
    pathwayIds: ['understand-myself', 'start-again'],
    blogCategories: ['Life Decisions', 'Understanding Yourself'],
    audioSeries: ['Quiet Truths', 'Conversations with Vivina'],
    videoSeries: ['Short Reflections', 'Deep Reflections'],
    exercises: [
      {
        title: 'Separating control from pressure',
        prompt: freeExercisePrompts[0] || FREE_JOURNAL_SECTIONS[2].prompts[0],
        sourceLabel: 'Free Reflection Exercises',
      },
      {
        title: 'Protecting your peace this week',
        prompt: FREE_JOURNAL_SECTIONS[3].prompts[1],
        sourceLabel: 'Free Self-Reflection Journal',
      },
    ],
  },
  {
    id: 'understanding-oneself',
    label: 'Understanding oneself',
    subtitle: 'Noticing inner patterns, limits, needs, and quiet strengths.',
    reflectionNote:
      'Self-knowledge grows through patient observation, never harsh self-judgement. Small nightly check-ins reveal more than worry.',
    icon: Sparkles,
    pathwayIds: ['understand-myself'],
    blogCategories: ['Understanding Yourself', 'Personal Growth'],
    audioSeries: ['Quiet Truths', 'Unshackle Within'],
    videoSeries: ['Deep Reflections', 'Short Reflections'],
    exercises: [
      {
        title: 'The Evening Check-In',
        prompt: freeExercisePrompts[1] || FREE_JOURNAL_SECTIONS[1].prompts[0],
        sourceLabel: 'Free Reflection Exercises',
      },
      {
        title: FREE_JOURNAL_SECTIONS[1].heading,
        prompt: FREE_JOURNAL_SECTIONS[1].prompts[2],
        sourceLabel: 'Free Self-Reflection Journal',
      },
    ],
  },
  {
    id: 'hope-support',
    label: 'Finding hope and support',
    subtitle: 'Grounded encouragement and verified places to reach out.',
    reflectionNote:
      'Hope does not deny how heavy today feels; it reminds you this hour is not the entire story—and you do not have to walk alone.',
    icon: HeartHandshake,
    pathwayIds: ['hope', 'talk-to-someone'],
    blogCategories: ['Emotional Wellbeing', 'Personal Growth', 'Starting Again'],
    audioSeries: ['Grace for Today', 'Whispers to the Wounded'],
    videoSeries: ['Short Reflections', 'Conversations with Vivina'],
    exercises: [
      {
        title: 'One intention for tomorrow morning',
        prompt: FREE_JOURNAL_SECTIONS[3].prompts[2],
        sourceLabel: 'Free Self-Reflection Journal',
      },
      {
        title: 'Where grounding already lives',
        prompt: freeJournalPrompts[2] || FREE_JOURNAL_SECTIONS[3].prompts[0],
        sourceLabel: 'Free Self-Reflection Journal',
      },
    ],
    showSupportNotice: true,
  },
];

interface ReflectionCompassPageProps {
  initialTopic?: string;
  articles?: Article[];
  audioEpisodes?: AudioEpisode[];
  videos?: VideoEntry[];
  verifiedSupport?: SupportEntry[];
  activeEpisodeId?: string | null;
  isPlaying?: boolean;
  onPlayEpisode: (episode: AudioEpisode) => void;
  onGetJournal: () => void;
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

function rankMatches<T>(items: T[], score: (item: T) => number, max: number): T[] {
  return items
    .map((item) => ({ item, points: score(item) }))
    .filter((x) => x.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, max)
    .map((x) => x.item);
}

export function ReflectionCompassPage({
  initialTopic,
  articles,
  audioEpisodes,
  videos,
  verifiedSupport,
  activeEpisodeId,
  isPlaying = false,
  onPlayEpisode,
  onGetJournal,
  onNavigate,
}: ReflectionCompassPageProps) {
  const [selectedId, setSelectedId] = useState<string>(
    initialTopic && COMPASS_PATHWAYS.some((p) => p.id === initialTopic)
      ? initialTopic
      : COMPASS_PATHWAYS[0].id
  );
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const resultsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (initialTopic && COMPASS_PATHWAYS.some((p) => p.id === initialTopic)) {
      setSelectedId(initialTopic);
    }
  }, [initialTopic]);

  const active = useMemo(
    () => COMPASS_PATHWAYS.find((p) => p.id === selectedId) || COMPASS_PATHWAYS[0],
    [selectedId]
  );

  // Recommend strictly from real content records (live published Firestore records when available,
  // otherwise bundled editorial sample records). Zero fabricated items.
  const articlePool = articles && articles.length > 0 ? articles : ARTICLES;
  const audioPool = audioEpisodes && audioEpisodes.length > 0 ? audioEpisodes : AUDIO_EPISODES;
  const videoPool = videos && videos.length > 0 ? videos : VIDEO_ENTRIES;
  const verifiedCount = (verifiedSupport || []).filter((s) =>
    isPubliclyCurrentSupportEntry(s)
  ).length;

  const recommendedArticles = useMemo(() => {
    const matched = rankMatches(
      articlePool,
      (a) => {
        let score = 0;
        if (active.blogCategories.includes(a.category)) score += 3;
        if (a.pathwayIds.some((pid) => active.pathwayIds.includes(pid))) score += 2;
        if (a.featured) score += 1;
        return score;
      },
      3
    );
    return matched.length > 0 ? matched : articlePool.slice(0, 2);
  }, [articlePool, active]);

  const recommendedAudio = useMemo(() => {
    const matched = rankMatches(
      audioPool,
      (ep) => {
        let score = 0;
        if (active.audioSeries.includes(ep.series)) score += 3;
        if (ep.pathwayIds.some((pid) => active.pathwayIds.includes(pid))) score += 2;
        if (ep.featured) score += 1;
        return score;
      },
      3
    );
    return matched.length > 0 ? matched : audioPool.slice(0, 2);
  }, [audioPool, active]);

  const recommendedVideos = useMemo(() => {
    const matched = rankMatches(
      videoPool,
      (v) => {
        let score = 0;
        if (active.videoSeries.includes(v.series)) score += 3;
        if (v.pathwayIds.some((pid) => active.pathwayIds.includes(pid))) score += 2;
        if (v.featured) score += 1;
        return score;
      },
      2
    );
    return matched.length > 0 ? matched : videoPool.slice(0, 2);
  }, [videoPool, active]);

  const handleSelect = (id: string) => {
    setSelectedId(id);
    const nextUrl = `/reflection-compass?topic=${encodeURIComponent(id)}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState({}, '', nextUrl);
    }
    if (window.innerWidth < 1024 && resultsRef.current) {
      window.requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
      {/* Header */}
      <header className="max-w-3xl pb-10 border-b border-[#C9AF7A]/45">
        <div className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-3">
          <Compass className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
          <span>Reflection Compass</span>
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.1] text-[#1F4020]">
          What would you like help understanding today?
        </h1>
        <p className="mt-4 text-[16px] leading-[1.75] text-[#4A423A]">
          Choose the direction that feels closest to where you stand right now. We will gather
          relevant published reflections, audio conversations, videos, and quiet exercises from our
          library.
        </p>
        <p className="mt-4 inline-flex items-center gap-2 text-xs text-[#566B50]">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Works without registration. Nothing you select here is collected, saved, or shared.</span>
        </p>
      </header>

      {/* Eight Compass Pathways */}
      <section aria-label="Choose a reflection direction" className="py-10">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {COMPASS_PATHWAYS.map((pathway) => {
            const Icon = pathway.icon;
            const isSelected = pathway.id === active.id;
            return (
              <button
                key={pathway.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelect(pathway.id)}
                className={`group text-left rounded-2xl p-5 border transition-all flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'bg-[#1F4020] text-white border-[#1F4020] shadow-[0_10px_24px_rgba(31,64,32,0.18)]'
                    : 'bg-[#F7F2E7] hover:bg-white text-[#2B2621] border-[#C9AF7A]/70 hover:border-[#566B50]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <Icon
                      className={`w-5 h-5 ${
                        isSelected ? 'text-[#DDB155]' : 'text-[#566B50] group-hover:text-[#1F4020]'
                      }`}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    {isSelected && (
                      <span className="text-[11px] uppercase tracking-[0.14em] text-[#DDB155] font-medium">
                        Selected
                      </span>
                    )}
                  </div>
                  <h2
                    className={`font-serif text-[22px] leading-snug ${
                      isSelected ? 'text-white' : 'text-[#1F4020]'
                    }`}
                  >
                    {pathway.label}
                  </h2>
                  <p
                    className={`mt-1.5 text-[13px] leading-relaxed ${
                      isSelected ? 'text-[#EAE5D8]' : 'text-[#4A423A]'
                    }`}
                  >
                    {pathway.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recommended Real Content */}
      <section
        ref={resultsRef}
        aria-live="polite"
        aria-label={`Recommendations for ${active.label}`}
        className="mt-4 bg-white rounded-3xl border border-[#C9AF7A]/65 p-7 sm:p-10 lg:p-12 shadow-[0_8px_28px_rgba(62,50,30,0.05)]"
      >
        <div className="pb-8 border-b border-[#E6DDC9] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold">
              Guided Reading &amp; Listening · {active.label}
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-[#1F4020]">
              A quiet place to begin
            </h2>
            <p className="mt-3 text-[16px] leading-[1.75] text-[#4A423A]">{active.reflectionNote}</p>
          </div>
          <div className="no-print shrink-0">
            <FormatChoiceBar selected={formatFilter} onSelect={setFormatFilter} />
          </div>
        </div>

        <div className="mt-10 grid lg:grid-cols-2 gap-10 lg:gap-12">
          {/* 1. Published Articles */}
          {(formatFilter === 'all' || formatFilter === 'read') && (
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="flex items-center gap-2 font-sans text-xs uppercase tracking-[0.15em] text-[#7D5D1E] font-bold">
                  <BookOpen className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
                  <span>Recommended Reading</span>
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('blog', { filter: active.blogCategories[0] })
                  }
                  className="text-xs text-[#566B50] hover:text-[#1F4020] underline cursor-pointer"
                >
                  Browse blog
                </button>
              </div>
              <ul className="divide-y divide-[#E6DDC9] border-t border-b border-[#E6DDC9]">
                {recommendedArticles.map((article) => (
                  <li key={article.id} className="py-4 flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate('blog', { articleId: article.id, slug: article.slug })
                      }
                      className="flex-1 min-w-0 text-left group cursor-pointer"
                    >
                      <p className="text-xs text-[#7D5D1E]">
                        {article.category} · {article.readingTimeMinutes} min read
                      </p>
                      <p className="mt-1 font-serif text-2xl text-[#1F4020] group-hover:text-[#566B50] transition-colors leading-snug">
                        {article.title}
                      </p>
                      <p className="mt-1.5 text-sm text-[#4A423A] leading-relaxed">
                        {article.excerpt}
                      </p>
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
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 2. Audio Episodes */}
          {(formatFilter === 'all' || formatFilter === 'listen') && (
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="flex items-center gap-2 font-sans text-xs uppercase tracking-[0.15em] text-[#7D5D1E] font-bold">
                  <Headphones className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
                  <span>Recommended Audio</span>
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('listen', { filter: active.audioSeries[0] })
                  }
                  className="text-xs text-[#566B50] hover:text-[#1F4020] underline cursor-pointer"
                >
                  All audio
                </button>
              </div>
              <ul className="divide-y divide-[#E6DDC9] border-t border-b border-[#E6DDC9]">
                {recommendedAudio.map((ep) => {
                  const isCurrent = activeEpisodeId === ep.id;
                  const hasPlayableAudio = Boolean(safeHttpsUrl(ep.audioUrl));
                  return (
                    <li key={ep.id} className="py-4 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs text-[#7D5D1E]">
                          {ep.series} · <span className="tabular-nums">{ep.durationLabel}</span>
                          {!hasPlayableAudio && ' · Recording pending'}
                        </p>
                        <p className="mt-1 font-serif text-xl text-[#1F4020] leading-snug">
                          {ep.title}
                        </p>
                        <p className="mt-1 text-sm text-[#4A423A] leading-relaxed">
                          {ep.description}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        {hasPlayableAudio ? (
                          <button
                            type="button"
                            onClick={() => onPlayEpisode(ep)}
                            aria-label={
                              isCurrent && isPlaying ? `Pause ${ep.title}` : `Play ${ep.title}`
                            }
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border transition-colors cursor-pointer ${
                              isCurrent && isPlaying
                                ? 'bg-[#1F4020] text-white border-[#1F4020]'
                                : 'bg-[#F7F2E7] hover:bg-[#566B50] text-[#566B50] hover:text-white border-[#C9AF7A]/70'
                            }`}
                          >
                            {isCurrent && isPlaying ? (
                              <Pause className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                            )}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onNavigate('listen', { filter: ep.series })}
                            className="h-9 px-3 rounded-full bg-[#F7F2E7] hover:bg-[#EFE7D5] text-[#4A423A] border border-[#C9AF7A]/60 text-xs font-medium shrink-0 cursor-pointer"
                          >
                            Notes
                          </button>
                        )}
                        <BookmarkButton
                          compact
                          item={{
                            id: ep.id,
                            kind: 'audio',
                            title: ep.title,
                            subtitle: `${ep.series} · ${ep.durationLabel}`,
                            summary: ep.description,
                            filter: ep.series,
                          }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* 3. Videos */}
          {(formatFilter === 'all' || formatFilter === 'watch') && (
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="flex items-center gap-2 font-sans text-xs uppercase tracking-[0.15em] text-[#7D5D1E] font-bold">
                  <Video className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
                  <span>Recommended Videos</span>
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('watch', { filter: active.videoSeries[0] })
                  }
                  className="text-xs text-[#566B50] hover:text-[#1F4020] underline cursor-pointer"
                >
                  All videos
                </button>
              </div>
              <div className="space-y-4">
                {recommendedVideos.map((vid) => (
                  <div
                    key={vid.id}
                    className="bg-[#FBF7EE] hover:bg-[#F3EDE0] border border-[#C9AF7A]/60 rounded-2xl p-5 transition-colors space-y-3"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate('watch', { filter: vid.series })}
                      className="w-full text-left cursor-pointer group"
                    >
                      <p className="text-xs text-[#7D5D1E]">
                        {vid.series} · <span className="tabular-nums">{vid.durationLabel}</span>
                      </p>
                      <p className="mt-1.5 font-serif text-xl text-[#1F4020] group-hover:text-[#566B50] transition-colors leading-snug">
                        {vid.title}
                      </p>
                      <p className="mt-1.5 text-sm text-[#4A423A] leading-relaxed">
                        {vid.description}
                      </p>
                    </button>
                    <BookmarkButton
                      compact
                      item={{
                        id: vid.id,
                        kind: 'video',
                        title: vid.title,
                        subtitle: `${vid.series} · ${vid.durationLabel}`,
                        summary: vid.description,
                        filter: vid.series,
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Quiet Exercises */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="flex items-center gap-2 font-sans text-xs uppercase tracking-[0.15em] text-[#7D5D1E] font-bold">
                <Compass className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
                <span>Reflection Exercises</span>
              </h3>
              <div className="no-print flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    downloadPrintableExerciseSheet(
                      `Reflection Exercises — ${active.label}`,
                      active.reflectionNote,
                      active.exercises.map((e) => `${e.title}: ${e.prompt}`)
                    )
                  }
                  className="inline-flex items-center gap-1 text-xs text-[#1F4020] hover:text-[#566B50] underline cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Print exercises</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('journey')}
                  className="text-xs text-[#566B50] hover:text-[#1F4020] underline cursor-pointer"
                >
                  All exercises
                </button>
              </div>
            </div>
            <div className="space-y-4">
              {active.exercises.map((exercise) => (
                <div
                  key={exercise.title}
                  className="bg-[#FAF6EE] border border-[#C9AF7A]/60 rounded-2xl p-5"
                >
                  <p className="text-xs text-[#7D5D1E]">{exercise.sourceLabel}</p>
                  <p className="mt-1 font-serif text-xl text-[#1F4020]">{exercise.title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-[#2B2621]">{exercise.prompt}</p>
                </div>
              ))}
              <button
                type="button"
                onClick={onGetJournal}
                className="no-print inline-flex items-center gap-2 h-11 px-6 rounded-full bg-gradient-to-b from-[#9E7524] to-[#7D5A16] hover:from-[#8C671E] hover:to-[#6C4D12] text-white text-sm font-medium shadow-sm transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download the Free Journal</span>
              </button>
            </div>
          </div>
        </div>

        {/* Gentle Support Signpost for tender pathways */}
        {active.showSupportNotice && (
          <div className="mt-10 pt-8 border-t border-[#E6DDC9] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-xs uppercase tracking-[0.15em] text-[#7D5D1E] font-bold">
                Human Support
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4A423A]">
                {verifiedCount > 0
                  ? `If reflection feels heavy on its own, our Find Support directory currently lists ${verifiedCount} verified organisation${verifiedCount === 1 ? '' : 's'}.`
                  : 'If reflection feels heavy on its own, please reach out to a trusted person or local emergency services. Our Find Support directory publishes only verified listings (none published yet).'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('support')}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium shrink-0 cursor-pointer"
            >
              <span>Visit Find Support</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
