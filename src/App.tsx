import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import type { AudioEpisode, NavigateOptions, PageId } from './types';
import { ARTICLES } from './data/content';
import { fetchPublicContent, type PublicSiteContent } from './firebase/contentService';
import { ReaderProvider } from './context/ReaderContext';
import { Layout } from './components/Layout';
import { AudioBar } from './components/AudioBar';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { PrivacyControlsModal } from './components/PrivacyControlsModal';
import { HomePage } from './pages/HomePage';
import { StartHerePage } from './pages/StartHerePage';
import { ReflectionCompassPage } from './pages/ReflectionCompassPage';
import { SevenDaysPage } from './pages/SevenDaysPage';
import { QuietShelfPage } from './pages/QuietShelfPage';
import { BlogPage } from './pages/BlogPage';
import { ListenPage } from './pages/ListenPage';
import { WatchPage } from './pages/WatchPage';
import { JourneyPage } from './pages/JourneyPage';
import { SupportPage } from './pages/SupportPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { DisclaimerPage } from './pages/DisclaimerPage';
import { AffiliateDisclosurePage } from './pages/AffiliateDisclosurePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { applyPageSeo } from './utils/seo';
import { downloadFreeJournal } from './utils/downloadJournal';
import type { PlaybackSpeed } from './utils/audio';
import { safeHttpsUrl } from './utils/url';

const PATH_TO_PAGE: Record<string, PageId> = {
  '/': 'home',
  '/start-here': 'start-here',
  '/reflection-compass': 'compass',
  '/seven-days': 'seven-days',
  '/my-quiet-shelf': 'shelf',
  '/blog': 'blog',
  '/listen': 'listen',
  '/watch': 'watch',
  '/your-journey': 'journey',
  '/find-support': 'support',
  '/resources': 'resources',
  '/about': 'about',
  '/contact': 'contact',
  '/privacy': 'privacy',
  '/terms': 'terms',
  '/disclaimer': 'disclaimer',
  '/affiliate-disclosure': 'affiliate-disclosure',
  '/admin': 'admin',
};

const PAGE_TO_PATH: Record<PageId, string> = {
  home: '/',
  'start-here': '/start-here',
  compass: '/reflection-compass',
  'seven-days': '/seven-days',
  shelf: '/my-quiet-shelf',
  blog: '/blog',
  listen: '/listen',
  watch: '/watch',
  journey: '/your-journey',
  support: '/find-support',
  resources: '/resources',
  about: '/about',
  contact: '/contact',
  privacy: '/privacy',
  terms: '/terms',
  disclaimer: '/disclaimer',
  'affiliate-disclosure': '/affiliate-disclosure',
  admin: '/admin',
  'not-found': '/',
};

interface RouteState {
  page: PageId;
  options: NavigateOptions;
}

function parseLocation(): RouteState {
  const rawPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);

  // Support deep-link article URLs: /blog/:slug (resolve against Firestore too after load)
  if (rawPath.startsWith('/blog/')) {
    const slug = decodeURIComponent(rawPath.slice('/blog/'.length));
    const found = ARTICLES.find((a) => a.slug === slug);
    if (found) {
      return { page: 'blog', options: { articleId: found.id, slug: found.slug } };
    }
    return { page: 'blog', options: { slug } };
  }

  const page = PATH_TO_PAGE[rawPath];
  if (!page) {
    return { page: 'not-found', options: {} };
  }

  const options: NavigateOptions = {};
  const pathway = params.get('pathway');
  const topic = params.get('topic');
  const filter = params.get('category') || params.get('series');
  const dayParam = params.get('day');
  if (pathway) options.pathwayId = pathway;
  if (topic) options.topic = topic;
  if (filter) options.filter = filter;
  if (dayParam) {
    const parsedDay = Number.parseInt(dayParam, 10);
    if (Number.isFinite(parsedDay) && parsedDay >= 1 && parsedDay <= 7) {
      options.day = parsedDay;
    }
  }

  return { page, options };
}

function buildUrl(page: PageId, options: NavigateOptions | undefined, articlesSource: typeof ARTICLES): string {
  if (page === 'blog') {
    const article = options?.articleId
      ? articlesSource.find((a) => a.id === options.articleId)
      : options?.slug
      ? articlesSource.find((a) => a.slug === options.slug)
      : undefined;
    if (article) {
      return `/blog/${encodeURIComponent(article.slug)}`;
    }
    if (options?.filter) {
      return `/blog?category=${encodeURIComponent(options.filter)}`;
    }
  }
  if ((page === 'listen' || page === 'watch') && options?.filter) {
    return `${PAGE_TO_PATH[page]}?series=${encodeURIComponent(options.filter)}`;
  }
  if (page === 'start-here' && options?.pathwayId) {
    return `/start-here?pathway=${encodeURIComponent(options.pathwayId)}`;
  }
  if (page === 'compass' && options?.topic) {
    return `/reflection-compass?topic=${encodeURIComponent(options.topic)}`;
  }
  if (page === 'seven-days' && options?.day && options.day >= 1 && options.day <= 7) {
    return `/seven-days?day=${options.day}`;
  }
  return PAGE_TO_PATH[page] || '/';
}

function AppContent() {
  const initialRoute = useMemo(() => parseLocation(), []);
  const [currentPage, setCurrentPage] = useState<PageId>(initialRoute.page);
  const [navOptions, setNavOptions] = useState<NavigateOptions>(initialRoute.options);
  const [journalToast, setJournalToast] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  // Live published/verified Firestore content (zero unverified support fallback)
  const [siteContent, setSiteContent] = useState<PublicSiteContent>({
    articles: [],
    audioEpisodes: [],
    videos: [],
    journals: [],
    reflectionExercises: [],
    resources: [],
    verifiedSupport: [],
    siteSettings: null,
    loadedFromFirestore: false,
  });

  // Track whether public Firestore fetch has finished so /blog/:slug deep links resolve cleanly
  const [contentLoaded, setContentLoaded] = useState(false);

  const refreshPublicContent = useCallback(async () => {
    const next = await fetchPublicContent();
    setSiteContent(next);
    setContentLoaded(true);
  }, []);

  useEffect(() => {
    void refreshPublicContent();
  }, [refreshPublicContent]);

  // Real HTML5 <audio> playback state — zero simulated tones or placeholder timers
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeEpisode, setActiveEpisode] = useState<AudioEpisode | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [playbackRate, setPlaybackRate] = useState<PlaybackSpeed>(1);
  const [elapsed, setElapsed] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  const realAudioUrl = useMemo(
    () => safeHttpsUrl(activeEpisode?.audioUrl),
    [activeEpisode?.audioUrl]
  );

  const activeArticlesSource =
    siteContent.articles.length > 0 ? siteContent.articles : ARTICLES;

  // Resolve deferred /blog/:slug deep links against Firestore articles once loaded
  useEffect(() => {
    if (currentPage !== 'blog' || !navOptions.slug || navOptions.articleId) return;
    const match = activeArticlesSource.find((a) => a.slug === navOptions.slug);
    if (match) {
      setNavOptions({ articleId: match.id, slug: match.slug });
    } else if (contentLoaded) {
      setCurrentPage('not-found');
      setNavOptions({});
    }
  }, [currentPage, navOptions.slug, navOptions.articleId, activeArticlesSource, contentLoaded]);

  const activeArticle = useMemo(
    () =>
      currentPage === 'blog' && navOptions.articleId
        ? activeArticlesSource.find((a) => a.id === navOptions.articleId)
        : undefined,
    [currentPage, navOptions.articleId, activeArticlesSource]
  );

  useEffect(() => {
    applyPageSeo(currentPage, activeArticle);
  }, [currentPage, activeArticle]);

  useEffect(() => {
    const onPopState = () => {
      const next = parseLocation();
      setCurrentPage(next.page);
      setNavOptions(next.options);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Sync HTML5 <audio> mute, volume, and playback speed
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
      audioRef.current.volume = volume;
    }
  }, [isMuted, volume]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const handleNavigate = useCallback(
    (page: PageId, options?: NavigateOptions) => {
      setCurrentPage(page);
      setNavOptions(options || {});
      const targetUrl = buildUrl(page, options, activeArticlesSource);
      if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
        window.history.pushState({}, '', targetUrl);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeArticlesSource]
  );

  const handleArticleSelect = useCallback(
    (articleId: string | null) => {
      const nextOptions: NavigateOptions = articleId ? { articleId } : {};
      setNavOptions(nextOptions);
      const targetUrl = buildUrl('blog', nextOptions, activeArticlesSource);
      if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
        window.history.pushState({}, '', targetUrl);
      }
    },
    [activeArticlesSource]
  );

  const handleGetJournal = useCallback(() => {
    downloadFreeJournal();
    setJournalToast(true);
    window.setTimeout(() => setJournalToast(false), 4000);
  }, []);

  const startPlayback = useCallback(
    (episode: AudioEpisode) => {
      const url = safeHttpsUrl(episode.audioUrl);
      if (!url || !audioRef.current) {
        setIsPlaying(false);
        setIsBuffering(false);
        setAudioError('No audio recording has been uploaded for this episode yet.');
        return;
      }

      setAudioError(null);
      setIsBuffering(true);
      const el = audioRef.current;
      el.src = url;
      el.currentTime = 0;
      el.muted = isMuted;
      el.volume = volume;
      el.playbackRate = playbackRate;
      el.play()
        .then(() => {
          setIsPlaying(true);
          setIsBuffering(false);
        })
        .catch(() => {
          setIsPlaying(false);
          setIsBuffering(false);
          setAudioError('Unable to play this audio file. Please verify the recording link.');
        });
    },
    [isMuted, volume, playbackRate]
  );

  const handlePlayEpisode = useCallback(
    (episode: AudioEpisode) => {
      const url = safeHttpsUrl(episode.audioUrl);
      if (!url) {
        return;
      }
      if (activeEpisode?.id === episode.id && audioRef.current) {
        if (isPlaying) {
          audioRef.current.pause();
          setIsPlaying(false);
        } else {
          setAudioError(null);
          audioRef.current
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setAudioError('Unable to resume audio playback.'));
        }
        return;
      }
      setActiveEpisode(episode);
      setElapsed(0);
      setBuffered(0);
      setDuration(0);
      startPlayback(episode);
    },
    [activeEpisode, isPlaying, startPlayback]
  );

  const handleTogglePlay = useCallback(() => {
    if (!activeEpisode || !realAudioUrl || !audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      setAudioError(null);
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setAudioError('Unable to play this audio file.'));
    }
  }, [activeEpisode, isPlaying, realAudioUrl]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const handleVolumeChange = useCallback((nextVolume: number) => {
    const clamped = Math.max(0, Math.min(1, nextVolume));
    setVolume(clamped);
    if (clamped > 0 && isMuted) setIsMuted(false);
  }, [isMuted]);

  const handlePlaybackRateChange = useCallback((rate: PlaybackSpeed) => {
    setPlaybackRate(rate);
  }, []);

  const handleSeek = useCallback(
    (nextSeconds: number) => {
      if (!audioRef.current || !realAudioUrl) return;
      const maxTime = Number.isFinite(audioRef.current.duration)
        ? audioRef.current.duration
        : duration;
      const clamped = Math.max(0, maxTime > 0 ? Math.min(nextSeconds, maxTime) : nextSeconds);
      audioRef.current.currentTime = clamped;
      setElapsed(clamped);
    },
    [realAudioUrl, duration]
  );

  const handleSkip = useCallback(
    (deltaSeconds: number) => {
      if (!audioRef.current || !realAudioUrl) return;
      handleSeek(audioRef.current.currentTime + deltaSeconds);
    },
    [realAudioUrl, handleSeek]
  );

  const handleCloseAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }
    setIsPlaying(false);
    setIsBuffering(false);
    setActiveEpisode(null);
    setElapsed(0);
    setBuffered(0);
    setDuration(0);
    setAudioError(null);
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = null;
    }
  }, []);

  // Media Session API for background / lock-screen / headset audio controls
  useEffect(() => {
    if (!('mediaSession' in navigator) || !activeEpisode || !realAudioUrl) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: activeEpisode.title,
      artist: 'Vivina Reflections',
      album: activeEpisode.series,
    });
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';

    const setAction = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // Browser does not support this MediaSession action
      }
    };

    setAction('play', () => handleTogglePlay());
    setAction('pause', () => handleTogglePlay());
    setAction('seekbackward', (details) => handleSkip(-(details.seekOffset || 15)));
    setAction('seekforward', (details) => handleSkip(details.seekOffset || 15));
    setAction('seekto', (details) => {
      if (typeof details.seekTime === 'number') handleSeek(details.seekTime);
    });
    setAction('stop', () => handleCloseAudio());

    return () => {
      setAction('play', null);
      setAction('pause', null);
      setAction('seekbackward', null);
      setAction('seekforward', null);
      setAction('seekto', null);
      setAction('stop', null);
    };
  }, [activeEpisode, realAudioUrl, isPlaying, handleTogglePlay, handleSkip, handleSeek, handleCloseAudio]);

  useEffect(() => {
    if (
      !('mediaSession' in navigator) ||
      !activeEpisode ||
      !realAudioUrl ||
      typeof navigator.mediaSession.setPositionState !== 'function' ||
      duration <= 0
    ) {
      return;
    }
    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate,
        position: Math.min(elapsed, duration),
      });
    } catch {
      // Ignore transient range mismatch while seeking
    }
  }, [activeEpisode, realAudioUrl, duration, elapsed, playbackRate]);

  return (
    <>
      <audio
        ref={audioRef}
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onPlaying={() => setIsBuffering(false)}
        onProgress={(e) => {
          const ranges = e.currentTarget.buffered;
          if (ranges.length > 0) {
            setBuffered(ranges.end(ranges.length - 1));
          }
        }}
        onTimeUpdate={(e) => setElapsed(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setDuration(e.currentTarget.duration);
          }
          e.currentTarget.playbackRate = playbackRate;
        }}
        onDurationChange={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onEnded={() => {
          setIsPlaying(false);
          setIsBuffering(false);
          setElapsed(0);
        }}
        onError={() => {
          if (!realAudioUrl) return;
          setIsPlaying(false);
          setIsBuffering(false);
          setAudioError('Unable to load this audio recording. Check the audio URL or format.');
        }}
        className="hidden"
      />

      <Layout
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onGetJournal={handleGetJournal}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenPrivacy={() => setPrivacyOpen(true)}
        hasAudioBar={Boolean(activeEpisode)}
        siteSettings={siteContent.siteSettings}
      >
        {currentPage === 'home' && (
          <HomePage
            articles={siteContent.articles}
            audioEpisodes={siteContent.audioEpisodes}
            videos={siteContent.videos}
            resources={siteContent.resources}
            onNavigate={handleNavigate}
            onGetJournal={handleGetJournal}
            onPlayEpisode={handlePlayEpisode}
          />
        )}
        {currentPage === 'start-here' && (
          <StartHerePage
            initialPathwayId={navOptions.pathwayId}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'compass' && (
          <ReflectionCompassPage
            initialTopic={navOptions.topic}
            articles={siteContent.articles}
            audioEpisodes={siteContent.audioEpisodes}
            videos={siteContent.videos}
            verifiedSupport={siteContent.verifiedSupport}
            activeEpisodeId={activeEpisode?.id}
            isPlaying={isPlaying}
            onPlayEpisode={handlePlayEpisode}
            onGetJournal={handleGetJournal}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'seven-days' && (
          <SevenDaysPage
            initialDay={navOptions.day}
            articles={siteContent.articles}
            audioEpisodes={siteContent.audioEpisodes}
            videos={siteContent.videos}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'shelf' && (
          <QuietShelfPage
            articles={siteContent.articles}
            onNavigate={handleNavigate}
            onOpenPrivacy={() => setPrivacyOpen(true)}
          />
        )}
        {currentPage === 'blog' && (
          <BlogPage
            articles={siteContent.articles}
            audioEpisodes={siteContent.audioEpisodes}
            videos={siteContent.videos}
            initialCategory={navOptions.filter}
            initialArticleId={navOptions.articleId}
            onArticleChange={handleArticleSelect}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'listen' && (
          <ListenPage
            episodes={siteContent.audioEpisodes}
            articles={siteContent.articles}
            initialSeries={navOptions.filter}
            activeEpisodeId={activeEpisode?.id}
            isPlaying={isPlaying}
            onPlayEpisode={handlePlayEpisode}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'watch' && (
          <WatchPage
            videos={siteContent.videos}
            articles={siteContent.articles}
            initialSeries={navOptions.filter}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'journey' && (
          <JourneyPage
            journals={siteContent.journals}
            exercises={siteContent.reflectionExercises}
            onGetJournal={handleGetJournal}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'support' && (
          <SupportPage verifiedEntries={siteContent.verifiedSupport} />
        )}
        {currentPage === 'resources' && (
          <ResourcesPage
            resources={siteContent.resources}
            articles={siteContent.articles}
            audioEpisodes={siteContent.audioEpisodes}
            onNavigate={handleNavigate}
            onGetJournal={handleGetJournal}
          />
        )}
        {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}
        {currentPage === 'contact' && <ContactPage onNavigate={handleNavigate} />}
        {currentPage === 'privacy' && <PrivacyPage onNavigate={handleNavigate} />}
        {currentPage === 'terms' && <TermsPage onNavigate={handleNavigate} />}
        {currentPage === 'disclaimer' && <DisclaimerPage onNavigate={handleNavigate} />}
        {currentPage === 'affiliate-disclosure' && (
          <AffiliateDisclosurePage onNavigate={handleNavigate} />
        )}
        {currentPage === 'admin' && (
          <AdminDashboardPage
            onNavigate={handleNavigate}
            onPublicContentChanged={refreshPublicContent}
          />
        )}
        {currentPage === 'not-found' && <NotFoundPage onNavigate={handleNavigate} />}
      </Layout>

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        articles={siteContent.articles}
        audioEpisodes={siteContent.audioEpisodes}
        videos={siteContent.videos}
        resources={siteContent.resources}
        exercises={siteContent.reflectionExercises}
        onNavigate={handleNavigate}
      />

      <PrivacyControlsModal
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        onNavigate={handleNavigate}
      />

      {activeEpisode && (
        <AudioBar
          episode={activeEpisode}
          isPlaying={isPlaying}
          isBuffering={isBuffering}
          isMuted={isMuted}
          volume={volume}
          playbackRate={playbackRate}
          audioError={audioError}
          elapsed={elapsed}
          buffered={buffered}
          duration={duration}
          onTogglePlay={handleTogglePlay}
          onToggleMute={handleToggleMute}
          onVolumeChange={handleVolumeChange}
          onPlaybackRateChange={handlePlaybackRateChange}
          onSeek={handleSeek}
          onSkip={handleSkip}
          onOpenEpisode={() => handleNavigate('listen', { filter: activeEpisode.series })}
          onClose={handleCloseAudio}
        />
      )}

      {journalToast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-5 z-50 bg-[#1F2D1B] text-[#FBF7EE] px-5 py-3.5 rounded-xl text-sm flex items-center gap-2.5 border border-[#C59B42]/50 shadow-md ${
            activeEpisode ? 'bottom-24' : 'bottom-6'
          }`}
        >
          <Check className="w-4 h-4 text-[#D6AB4E] shrink-0" aria-hidden="true" />
          <span>Your Free Self-Reflection Journal download has started.</span>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ReaderProvider>
      <AppContent />
    </ReaderProvider>
  );
}
