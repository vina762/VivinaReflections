import {
  ArrowRight,
  Bookmark,
  BookOpen,
  BookText,
  Calendar,
  Compass,
  Download,
  Headphones,
  Play,
  PlayCircle,
  Sprout,
  Users,
} from 'lucide-react';
import type {
  Article,
  AudioEpisode,
  NavigateOptions,
  PageId,
  ResourceItem,
  VideoEntry,
} from '../types';
import {
  ARTICLES,
  AUDIO_EPISODES,
  CENTRAL_MESSAGE,
  IMAGES,
  PATHWAYS,
  RESOURCES,
  VIDEO_ENTRIES,
} from '../data/content';
import { ResilientImage } from '../components/ResilientImage';
import { NewsletterForm } from '../components/NewsletterForm';
import { FormatChoiceBar, type FormatFilter } from '../components/FormatChoiceBar';
import { useReader } from '../context/ReaderContext';
import { safeHttpsUrl, safeYouTubeId } from '../utils/url';

interface HomePageProps {
  articles?: Article[];
  audioEpisodes?: AudioEpisode[];
  videos?: VideoEntry[];
  resources?: ResourceItem[];
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
  onGetJournal: () => void;
  onPlayEpisode: (episode: AudioEpisode) => void;
}

function GoldBrushUnderline({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 16"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M2 12.5C72 7.2 184 3.2 356 2.5C290 6.5 170 11.2 4 14.2C2 14.4 0.8 12.7 2 12.5Z"
        fill="#D6AB4E"
      />
    </svg>
  );
}

export function HomePage({
  articles,
  audioEpisodes,
  videos,
  resources,
  onNavigate,
  onGetJournal,
  onPlayEpisode,
}: HomePageProps) {
  const { copy, bookmarks, sevenDays } = useReader();
  const articleList = articles && articles.length > 0 ? articles : ARTICLES;
  const audioList = audioEpisodes && audioEpisodes.length > 0 ? audioEpisodes : AUDIO_EPISODES;
  const videoList = videos && videos.length > 0 ? videos : VIDEO_ENTRIES;
  const resourceList = resources && resources.length > 0 ? resources : RESOURCES;

  const handleFormatPick = (choice: FormatFilter) => {
    if (choice === 'read') onNavigate('blog');
    else if (choice === 'listen') onNavigate('listen');
    else if (choice === 'watch') onNavigate('watch');
  };

  const leadArticle = articleList[0];
  const secondaryArticles = articleList.slice(1, 3);
  const featuredAudio = audioList.slice(0, 3);
  const featuredVideos = videoList.slice(0, 2);

  const quickActions = [
    {
      label: 'Read',
      line2: 'Reflections',
      icon: Sprout,
      action: () => onNavigate('blog'),
    },
    {
      label: 'Listen to',
      line2: 'Conversations',
      icon: Headphones,
      action: () => onNavigate('listen'),
    },
    {
      label: 'Watch',
      line2: 'Inspiring Stories',
      icon: PlayCircle,
      action: () => onNavigate('watch'),
    },
    {
      label: 'Get Your',
      line2: 'Free Journal',
      icon: BookText,
      action: () => onGetJournal(),
    },
    {
      label: 'Find',
      line2: 'Support',
      icon: Users,
      action: () => onNavigate('support'),
    },
    {
      label: 'Explore',
      line2: 'Resources',
      icon: BookOpen,
      action: () => onNavigate('resources'),
    },
  ];

  return (
    <div>
      {/* 1. HERO SECTION — Pixel-matched to attached reference */}
      <section className="relative bg-[#1E2F19] overflow-hidden">
        {/* Background Couple Photograph seamlessly blended on right */}
        <div className="absolute inset-0">
          <ResilientImage
            src={IMAGES.heroCouple}
            alt="A thoughtful African couple smiling softly while looking upward in warm golden sunlight"
            className="w-full h-full object-cover object-[72%_22%]"
            fallbackTitle="Vivina Reflections"
            priority
          />
          {/* Deep olive left fade scrim matching reference */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #1B2C16 0%, #21341B 28%, rgba(33, 52, 27, 0.88) 42%, rgba(33, 52, 27, 0.25) 64%, rgba(33, 52, 27, 0.04) 100%)',
            }}
            aria-hidden="true"
          />
        </div>

        {/* Hero Text Content */}
        <div className="relative max-w-[1400px] mx-auto px-6 xl:px-10 pt-14 sm:pt-20 lg:pt-24 pb-28 sm:pb-32 lg:pb-36">
          <div className="max-w-[580px]">
            <h1 className="font-serif font-semibold text-[clamp(2.45rem,4.3vw,3.95rem)] leading-[1.03] tracking-[-0.015em] text-white">
              Life doesn&apos;t always go
              <br />
              as planned.
              <span className="block mt-1 italic font-semibold text-[#DDB155]">
                But your story doesn&apos;t
                <br />
                <span className="relative inline-block">
                  have to end there.
                  <GoldBrushUnderline className="absolute -bottom-2 left-0 w-[108%] h-3" />
                </span>
              </span>
            </h1>

            <p className="mt-7 text-[16px] sm:text-[18px] leading-[1.55] text-[#F5F2EB] font-normal max-w-[470px]">
              {CENTRAL_MESSAGE}
            </p>

            <div className="mt-8">
              <button
                type="button"
                onClick={() => onNavigate('start-here')}
                className="inline-flex items-center gap-2.5 h-[50px] px-8 rounded-full bg-gradient-to-b from-[#9E7524] to-[#7D5A16] hover:from-[#8C671E] hover:to-[#6C4D12] text-white text-[15px] font-medium tracking-[0.01em] border border-[#E8CA7E]/60 shadow-[0_6px_20px_rgba(14,22,12,0.38)] transition-all cursor-pointer"
              >
                <span>Start Your Journey</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Layered organic sage & cream curved wave along bottom edge of hero */}
        <svg
          viewBox="0 0 1440 110"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 w-full h-[64px] sm:h-[82px] pointer-events-none"
        >
          <path
            d="M0 78C260 40 540 18 820 34C1080 48 1280 76 1440 54V110H0V78Z"
            fill="#4B5F41"
            fillOpacity="0.65"
          />
          <path
            d="M0 86C280 54 600 28 890 42C1130 53 1300 84 1440 66V110H0V86Z"
            fill="#7B8B6A"
            fillOpacity="0.55"
          />
          <path
            d="M0 90C290 66 590 48 890 54C1160 60 1320 82 1440 94V110H0V90Z"
            fill="#FBF7EE"
          />
        </svg>
      </section>

      {/* 2. SIX OVERLAPPING QUICK-ACTION CARDS — Matching reference row */}
      <section
        aria-label="Quick pathways"
        className="relative z-10 bg-[#FBF7EE] px-4 sm:px-6 xl:px-10 -mt-12 sm:-mt-16 pb-8"
      >
        <div className="max-w-[1320px] mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={`${item.label}-${item.line2}`}
                type="button"
                onClick={item.action}
                className="group bg-[#F7F2E7] hover:bg-[#FFFFFF] rounded-2xl border border-[#C9AF7A]/80 px-4 py-4 sm:py-5 flex flex-col items-center justify-center text-center shadow-[0_6px_18px_rgba(62,50,30,0.06)] hover:shadow-[0_10px_24px_rgba(62,50,30,0.1)] hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <Icon
                  className="w-7 h-7 text-[#566B50] group-hover:text-[#1F4020] transition-colors mb-2"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="text-[14px] leading-[1.25] font-medium text-[#2B2621]">
                  {item.label}
                  <br />
                  {item.line2}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. WELCOME TO VIVINA REFLECTIONS + ACACIA SUNRISE + LETTER CARD */}
      <section className="relative overflow-hidden bg-[#FBF7EE] border-b border-[#E6DDC9]">
        <div className="absolute inset-0">
          <ResilientImage
            src={IMAGES.acaciaSunrise}
            alt="A graceful Kenyan acacia tree standing in soft golden sunrise mist with distant hills"
            className="w-full h-full object-cover object-[52%_72%]"
            fallbackTitle="Kenyan sunrise horizon"
          />
          {/* Left cream atmospheric fade so dark green & charcoal typography stays razor-sharp */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #FBF7EE 0%, rgba(251,247,238,0.92) 28%, rgba(251,247,238,0.28) 54%, rgba(251,247,238,0.08) 100%)',
            }}
            aria-hidden="true"
          />
        </div>

        <div className="relative max-w-[1320px] mx-auto px-6 xl:px-10 py-14 sm:py-16 lg:py-20 grid lg:grid-cols-[1.15fr_0.85fr] gap-10 lg:gap-12 items-center">
          <div className="max-w-xl">
            <h2 className="font-serif italic font-semibold text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.12] text-[#1F4020]">
              <span className="relative inline-block">
                Welcome to Vivina Reflections
                <GoldBrushUnderline className="absolute -bottom-1.5 left-0 w-[96%] h-2.5" />
              </span>
            </h2>
            <p className="mt-6 text-[16px] leading-[1.65] text-[#2B2621] max-w-[500px]">
              Here you&apos;ll find thoughtful reflections, practical tools and genuine
              encouragement to help you understand life, heal from what hurts, and move forward
              with hope.
            </p>
            <p className="mt-6 font-serif italic font-semibold text-[26px] sm:text-[30px] text-[#1F4020] leading-tight">
              <span className="relative inline-block">
                Your story is still unfolding.
                <GoldBrushUnderline className="absolute -bottom-1.5 left-0 w-[92%] h-2.5" />
              </span>
            </p>
          </div>

          <div className="w-full">
            <NewsletterForm idPrefix="hero-letter" variant="compact" />
          </div>
        </div>
      </section>

      {/* 3b. READ, LISTEN OR WATCH + SEVEN DAYS & MY QUIET SHELF */}
      <section className="bg-white border-b border-[#E6DDC9]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-20 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-2">
                Your Pace, Your Format
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#1F4020] leading-tight">
                {copy.formats.heading}
              </h2>
            </div>
            <p className="text-sm text-[#4A423A] max-w-md leading-relaxed">
              {copy.formats.sub}
            </p>
          </div>

          <FormatChoiceBar selected="all" onSelect={handleFormatPick} showDescriptions />

          <div className="grid md:grid-cols-2 gap-6 pt-2">
            <div className="bg-[#FAF6EE] rounded-2xl border border-[#C9AF7A]/65 p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#7D5D1E] font-bold">
                  <Calendar className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
                  <span>{copy.nav.sevenDays}</span>
                </p>
                <h3 className="mt-2 font-serif text-2xl sm:text-[26px] text-[#1F4020] leading-snug">
                  One quiet reflection a day, for seven days.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4A423A]">
                  Read, reflect privately in your browser, or print the full workbook. Progress stays on your device ({sevenDays.completedDays.length} of 7 days complete).
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('seven-days')}
                className="inline-flex items-center gap-2 text-sm text-[#1F4020] font-medium hover:text-[#566B50] border-b border-[#C59B42] pb-1 self-start cursor-pointer"
              >
                <span>Open {copy.nav.sevenDays}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="bg-[#F3EDE0]/75 rounded-2xl border border-[#566B50]/25 p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#1F4020] font-bold">
                  <Bookmark className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
                  <span>{copy.nav.quietShelf}</span>
                </p>
                <h3 className="mt-2 font-serif text-2xl sm:text-[26px] text-[#1F4020] leading-snug">
                  Keep reflections close without an account.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4A423A]">
                  Bookmark articles, episodes, videos, and worksheets locally on this device ({bookmarks.length} saved so far). Nothing you save is uploaded or shared.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('shelf')}
                className="inline-flex items-center gap-2 text-sm text-[#1F4020] font-medium hover:text-[#566B50] border-b border-[#C59B42] pb-1 self-start cursor-pointer"
              >
                <span>Visit {copy.nav.quietShelf}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. BELOW-THE-FOLD: EIGHT VISITOR PATHWAYS */}
      <section className="bg-[#FDFBF6] border-b border-[#E6DDC9]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-20 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-xl">
              <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-3">
                Visitor Pathways
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl leading-tight text-[#1F4020]">
                Begin where today finds you.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('compass')}
              className="inline-flex items-center gap-2 text-sm text-[#1F4020] font-medium hover:text-[#566B50] border-b border-[#C59B42] pb-1 self-start md:self-auto whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Compass className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
              <span>Open Reflection Compass</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 border-t border-[#C9AF7A]/40">
            {PATHWAYS.map((pathway) => (
              <button
                key={pathway.id}
                type="button"
                onClick={() => onNavigate('start-here', { pathwayId: pathway.id })}
                className="group text-left py-7 sm:px-4 border-b border-[#C9AF7A]/40 flex flex-col justify-between gap-4 hover:bg-[#F7F2E7] transition-colors cursor-pointer"
              >
                <div>
                  <span className="text-xs tabular-nums tracking-[0.16em] text-[#7D5D1E]">
                    {pathway.number}
                  </span>
                  <h3 className="mt-2 font-serif text-[22px] leading-snug text-[#1F4020] group-hover:text-[#566B50] transition-colors">
                    {pathway.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4A423A]">
                    {pathway.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs tracking-wide text-[#566B50] font-medium">
                  <span>Explore pathway</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FEATURED REFLECTIONS */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-20 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-3">
              The Blog
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#1F4020]">
              Featured reflections
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('blog')}
            className="inline-flex items-center gap-2 text-sm text-[#566B50] hover:text-[#1F4020] border-b border-[#C59B42] pb-1 self-start md:self-auto whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <span>Browse all articles</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid lg:grid-cols-[1.25fr_1fr] gap-10 lg:gap-12 items-stretch">
          <article className="group flex flex-col">
            <button
              type="button"
              onClick={() => onNavigate('blog', { articleId: leadArticle.id })}
              className="text-left flex flex-col h-full cursor-pointer"
            >
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#E8E0CF] border border-[#C9AF7A]/40">
                <ResilientImage
                  src={leadArticle.imageUrl}
                  alt={leadArticle.title}
                  fallbackTitle={leadArticle.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
              </div>
              <div className="pt-6 flex-1 flex flex-col">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#7D5D1E]">
                  <span>{leadArticle.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{leadArticle.readingTimeMinutes} min read</span>
                  <span aria-hidden="true">·</span>
                  <span>{leadArticle.publishedLabel}</span>
                </div>
                <h3 className="mt-3 font-serif text-3xl sm:text-[34px] leading-[1.18] text-[#1F4020] group-hover:text-[#566B50] transition-colors">
                  {leadArticle.title}
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[#4A423A] max-w-xl">
                  {leadArticle.excerpt}
                </p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm text-[#566B50] font-medium">
                  <span>Read reflection</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
            </button>
          </article>

          <div className="flex flex-col divide-y divide-[#C9AF7A]/35 border-t lg:border-t-0 border-[#C9AF7A]/35">
            {secondaryArticles.map((article) => (
              <article key={article.id} className="group py-7 first:lg:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => onNavigate('blog', { articleId: article.id })}
                  className="w-full text-left grid sm:grid-cols-[160px_1fr] gap-5 items-start cursor-pointer"
                >
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#E8E0CF] border border-[#C9AF7A]/35">
                    <ResilientImage
                      src={article.imageUrl}
                      alt={article.title}
                      fallbackTitle={article.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#7D5D1E]">
                      <span>{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.readingTimeMinutes} min read</span>
                    </div>
                    <h3 className="mt-2 font-serif text-2xl leading-snug text-[#1F4020] group-hover:text-[#566B50] transition-colors">
                      {article.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4A423A]">
                      {article.excerpt}
                    </p>
                  </div>
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. LISTEN & WATCH SPLIT BAND */}
      <section className="bg-white border-y border-[#E6DDC9]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-20 lg:py-24 grid lg:grid-cols-2 gap-14 lg:gap-16">
          <div>
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-2">
                  Listen
                </p>
                <h2 className="font-serif text-3xl text-[#1F4020]">Quiet audio series</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('listen')}
                className="text-sm text-[#566B50] hover:text-[#1F4020] border-b border-[#C59B42] pb-0.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                All audio
              </button>
            </div>

            <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-[#E8E0CF] mb-6 border border-[#C9AF7A]/35">
              <ResilientImage
                src={IMAGES.listen}
                alt="A quiet warm study room with a brass lamp, open notebook, teacup, and olive branch at dusk"
                fallbackTitle="Vivina Reflections Audio"
              />
            </div>

            <div className="divide-y divide-[#E6DDC9] border-t border-[#E6DDC9]">
              {featuredAudio.map((episode) => {
                const hasPlayableAudio = Boolean(safeHttpsUrl(episode.audioUrl));
                return (
                  <div key={episode.id} className="py-4 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#7D5D1E]">
                        <span>{episode.series}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{episode.durationLabel}</span>
                        {!hasPlayableAudio && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Recording pending</span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1 font-serif text-xl text-[#1F4020] leading-snug">
                        {episode.title}
                      </h3>
                    </div>
                    {hasPlayableAudio ? (
                      <button
                        type="button"
                        onClick={() => onPlayEpisode(episode)}
                        aria-label={`Play: ${episode.title}`}
                        className="w-10 h-10 rounded-full bg-[#F7F2E7] hover:bg-[#566B50] text-[#566B50] hover:text-white border border-[#C9AF7A]/60 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      >
                        <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigate('listen', { filter: episode.series })}
                        aria-label={`Read episode notes for ${episode.title}`}
                        className="h-9 px-3 rounded-full bg-[#F7F2E7] hover:bg-[#EFE7D5] text-[#4A423A] border border-[#C9AF7A]/60 text-xs font-medium shrink-0 transition-colors cursor-pointer"
                      >
                        Notes
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-2">
                  Watch
                </p>
                <h2 className="font-serif text-3xl text-[#1F4020]">
                  Illustrated &amp; deep reflections
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('watch')}
                className="text-sm text-[#566B50] hover:text-[#1F4020] border-b border-[#C59B42] pb-0.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                All videos
              </button>
            </div>

            <div className="space-y-7">
              {featuredVideos.map((video) => (
                <article key={video.id} className="group">
                  <button
                    type="button"
                    onClick={() => onNavigate('watch', { filter: video.series })}
                    className="w-full text-left cursor-pointer"
                  >
                    <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-[#E8E0CF] border border-[#C9AF7A]/35">
                      <ResilientImage
                        src={video.imageUrl}
                        alt={video.title}
                        fallbackTitle={video.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                      <div
                        className="absolute inset-0 bg-gradient-to-t from-[#1F2D1B]/65 via-transparent to-transparent"
                        aria-hidden="true"
                      />
                      <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 text-xs text-white tracking-wide">
                        <Play className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {video.durationLabel}
                          {!safeYouTubeId(video.youtubeId) ? ' · Link pending' : ''}
                        </span>
                      </span>
                    </div>
                    <div className="pt-3.5">
                      <p className="text-xs text-[#7D5D1E]">{video.series}</p>
                      <h3 className="mt-1 font-serif text-2xl text-[#1F4020] group-hover:text-[#566B50] transition-colors leading-snug">
                        {video.title}
                      </h3>
                    </div>
                  </button>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. FREE JOURNAL SPOTLIGHT */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-20 lg:py-24">
        <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-12 lg:gap-16 items-center">
          <div className="max-w-sm mx-auto lg:mx-0 w-full aspect-[3/4] rounded-2xl overflow-hidden bg-[#E8E0CF] border border-[#C9AF7A]/60 shadow-sm">
            <ResilientImage
              src={IMAGES.journal}
              alt="A clothbound warm cream journal with a muted olive ribbon resting on natural stone beside a brass pen"
              fallbackTitle="The Free Self-Reflection Journal"
            />
          </div>

          <div className="max-w-xl">
            <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-3">
              Your Journey · Free Companion
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl leading-[1.18] text-[#1F4020]">
              Begin gently with The Free Self-Reflection Journal.
            </h2>
            <p className="mt-5 text-[16px] leading-[1.8] text-[#4A423A]">
              Twelve unhurried prompts arranged across four quiet stages—pausing honestly,
              understanding patterns, releasing what you cannot carry, and naming one steady step
              forward. Print it or save it as a PDF beside your own notebook.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={onGetJournal}
                className="inline-flex items-center gap-2.5 h-12 px-7 rounded-full bg-gradient-to-b from-[#9E7524] to-[#7D5A16] hover:from-[#8C671E] hover:to-[#6C4D12] text-white text-sm font-medium tracking-wide shadow-sm transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download the Free Journal</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('journey')}
                className="inline-flex items-center gap-2 text-sm text-[#1F4020] hover:text-[#566B50] border-b border-[#C59B42] pb-1 transition-colors cursor-pointer"
              >
                <span>Explore all journals &amp; exercises</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 8. RESOURCES & SUPPORT */}
      <section className="bg-[#FDFBF6] border-y border-[#E6DDC9]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-20 lg:py-24 grid md:grid-cols-2 gap-12 lg:gap-16">
          <div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-3">
              Curated Resources
            </p>
            <h2 className="font-serif text-3xl text-[#1F4020]">
              Thoughtful tools for the road ahead.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#4A423A]">
              Books, reflection tools, audio series, video collections, and courses gathered in one
              calm index—with no clutter or rushed recommendations.
            </p>
            <ul className="mt-6 divide-y divide-[#E6DDC9] border-t border-[#E6DDC9]">
              {resourceList.slice(0, 3).map((item) => (
                <li key={item.id} className="py-3.5 flex items-baseline justify-between gap-4">
                  <span className="font-serif text-xl text-[#1F4020]">{item.title}</span>
                  <span className="text-xs text-[#7D5D1E] whitespace-nowrap shrink-0">
                    {item.type}
                  </span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => onNavigate('resources')}
              className="mt-6 inline-flex items-center gap-2 text-sm text-[#566B50] hover:text-[#1F4020] border-b border-[#C59B42] pb-1 cursor-pointer"
            >
              <span>Visit Resources</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="bg-[#F7F2E7] rounded-2xl border border-[#C9AF7A]/70 p-8 sm:p-10 flex flex-col justify-between">
            <div>
              <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-3">
                Find Support
              </p>
              <h2 className="font-serif text-3xl text-[#1F4020]">
                When reflection is not enough on its own.
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-[#4A423A]">
                We are building a carefully verified, country-based support directory starting with
                Kenya. We never publish unverified contact details or substitute for urgent care.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#2B2621] bg-white rounded-xl border border-[#C9AF7A]/60 p-4">
                If you are in immediate danger or experiencing an acute crisis, please contact your
                local emergency services or reach out to a trusted person near you right away.
              </p>
            </div>
            <div className="mt-7">
              <button
                type="button"
                onClick={() => onNavigate('support')}
                className="inline-flex items-center gap-2 text-sm text-[#1F4020] hover:text-[#566B50] border-b border-[#C59B42] pb-1 cursor-pointer"
              >
                <span>Open Find Support directory</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 9. FULL NEWSLETTER BAND */}
      <section className="max-w-5xl mx-auto px-6 lg:px-10 py-20">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-3">
            Quiet Letters
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1F4020]">
            Receive new reflections in your inbox.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#4A423A]">
            Occasional thoughtful notes, new audio releases, and gentle journal prompts—never noise
            or daily pressure.
          </p>
        </div>
        <NewsletterForm idPrefix="home-newsletter-footer" variant="band" />
      </section>
    </div>
  );
}
