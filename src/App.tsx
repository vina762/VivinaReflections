import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import type { AudioEpisode, NavigateOptions, PageId } from './types';
import { ARTICLES } from './data/content';
import { fetchPublicContent, type PublicSiteContent } from './firebase/contentService';
import { Layout } from './components/Layout';
import { AudioBar } from './components/AudioBar';
import { HomePage } from './pages/HomePage';
import { StartHerePage } from './pages/StartHerePage';
import { ReflectionCompassPage } from './pages/ReflectionCompassPage';
import { BlogPage } from './pages/BlogPage';
import { ListenPage } from './pages/ListenPage';
import { WatchPage } from './pages/WatchPage';
import { JourneyPage } from './pages/JourneyPage';
import { SupportPage } from './pages/SupportPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { applyPageSeo } from './utils/seo';
import { downloadFreeJournal } from './utils/downloadJournal';
import { previewTone } from './utils/ambientAudio';
import { safeHttpsUrl } from './utils/url';

const PATH_TO_PAGE: Record<string, PageId> = {
  '/': 'home',
  '/start-here': 'start-here',
  '/reflection-compass': 'compass',
  '/blog': 'blog',
  '/listen': 'listen',
  '/watch': 'watch',
  '/your-journey': 'journey',
  '/find-support': 'support',
  '/resources': 'resources',
  '/about': 'about',
  '/contact': 'contact',
  '/admin': 'admin',
};

const PAGE_TO_PATH: Record<PageId, string> = {
  home: '/',
  'start-here': '/start-here',
  compass: '/reflection-compass',
  blog: '/blog',
  listen: '/listen',
  watch: '/watch',
  journey: '/your-journey',
  support: '/find-support',
  resources: '/resources',
  about: '/about',
  contact: '/contact',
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
  if (pathway) options.pathwayId = pathway;
  if (topic) options.topic = topic;
  if (filter) options.filter = filter;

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
  return PAGE_TO_PATH[page] || '/';
}

export default function App() {
  const initialRoute = useMemo(() => parseLocation(), []);
  const [currentPage, setCurrentPage] = useState<PageId>(initialRoute.page);
  const [navOptions, setNavOptions] = useState<NavigateOptions>(initialRoute.options);
  const [journalToast, setJournalToast] = useState(false);

  // Live published/verified Firestore content (zero unverified support fallback)
  const [siteContent, setSiteContent] = useState<PublicSiteContent>({
    articles: [],
    audioEpisodes: [],
    videos: [],
    resources: [],
    verifiedSupport: [],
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

  // Audio player state (supports real HTTPS HTML5 <audio> OR gentle ambient fallback preview)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeEpisode, setActiveEpisode] = useState<AudioEpisode | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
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

  // Playback timer only when using ambient preview fallback (real audio uses onTimeUpdate)
  useEffect(() => {
    if (!activeEpisode || !isPlaying || realAudioUrl) return;
    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= activeEpisode.durationSeconds) {
          previewTone.stop();
          setIsPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeEpisode, isPlaying, realAudioUrl]);

  // Sync HTML5 <audio> muted state
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  useEffect(() => {
    return () => {
      previewTone.stop();
    };
  }, []);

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

  const startPlayback = useCallback((episode: AudioEpisode) => {
    setAudioError(null);
    const url = safeHttpsUrl(episode.audioUrl);
    if (url && audioRef.current) {
      previewTone.stop();
      audioRef.current.src = url;
      audioRef.current.currentTime = 0;
      audioRef.current.muted = isMuted;
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
          setAudioError('Unable to play this audio file. Please check the recording link.');
        });
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
      }
      if (!isMuted) {
        previewTone.start();
      }
      setIsPlaying(true);
    }
  }, [isMuted]);

  const handlePlayEpisode = useCallback(
    (episode: AudioEpisode) => {
      if (activeEpisode?.id === episode.id) {
        const url = safeHttpsUrl(episode.audioUrl);
        if (isPlaying) {
          if (url && audioRef.current) audioRef.current.pause();
          else previewTone.stop();
          setIsPlaying(false);
        } else {
          if (url && audioRef.current) {
            audioRef.current
              .play()
              .then(() => setIsPlaying(true))
              .catch(() => setAudioError('Unable to resume audio playback.'));
          } else {
            if (!isMuted) previewTone.start();
            setIsPlaying(true);
          }
        }
        return;
      }
      setActiveEpisode(episode);
      setElapsed(0);
      setDuration(episode.durationSeconds);
      startPlayback(episode);
    },
    [activeEpisode, isPlaying, isMuted, startPlayback]
  );

  const handleTogglePlay = useCallback(() => {
    if (!activeEpisode) return;
    if (isPlaying) {
      if (realAudioUrl && audioRef.current) audioRef.current.pause();
      else previewTone.stop();
      setIsPlaying(false);
    } else {
      if (realAudioUrl && audioRef.current) {
        audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setAudioError('Unable to play this audio file.'));
      } else {
        if (!isMuted) previewTone.start();
        setIsPlaying(true);
      }
    }
  }, [activeEpisode, isPlaying, realAudioUrl, isMuted]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (!realAudioUrl && isPlaying) {
        if (next) previewTone.stop();
        else previewTone.start();
      }
      return next;
    });
  }, [realAudioUrl, isPlaying]);

  const handleSeek = useCallback(
    (nextSeconds: number) => {
      setElapsed(nextSeconds);
      if (realAudioUrl && audioRef.current) {
        audioRef.current.currentTime = nextSeconds;
      }
    },
    [realAudioUrl]
  );

  const handleCloseAudio = useCallback(() => {
    previewTone.stop();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
    }
    setIsPlaying(false);
    setActiveEpisode(null);
    setElapsed(0);
    setDuration(0);
    setAudioError(null);
  }, []);

  return (
    <>
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={(e) => setElapsed(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onEnded={() => {
          setIsPlaying(false);
          setElapsed(0);
        }}
        onError={() => {
          setIsPlaying(false);
          setAudioError('Unable to load this audio recording.');
        }}
        className="hidden"
      />

      <Layout
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onGetJournal={handleGetJournal}
        hasAudioBar={Boolean(activeEpisode)}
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
        {currentPage === 'blog' && (
          <BlogPage
            articles={siteContent.articles}
            audioEpisodes={siteContent.audioEpisodes}
            initialCategory={navOptions.filter}
            initialArticleId={navOptions.articleId}
            onArticleChange={handleArticleSelect}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'listen' && (
          <ListenPage
            episodes={siteContent.audioEpisodes}
            initialSeries={navOptions.filter}
            activeEpisodeId={activeEpisode?.id}
            isPlaying={isPlaying}
            onPlayEpisode={handlePlayEpisode}
          />
        )}
        {currentPage === 'watch' && (
          <WatchPage videos={siteContent.videos} initialSeries={navOptions.filter} />
        )}
        {currentPage === 'journey' && (
          <JourneyPage onGetJournal={handleGetJournal} onNavigate={handleNavigate} />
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
        {currentPage === 'contact' && <ContactPage />}
        {currentPage === 'admin' && (
          <AdminDashboardPage
            onNavigate={handleNavigate}
            onPublicContentChanged={refreshPublicContent}
          />
        )}
        {currentPage === 'not-found' && <NotFoundPage onNavigate={handleNavigate} />}
      </Layout>

      {activeEpisode && (
        <AudioBar
          episode={activeEpisode}
          isPlaying={isPlaying}
          isRealAudio={Boolean(realAudioUrl)}
          isMuted={isMuted}
          audioError={audioError}
          elapsed={elapsed}
          duration={duration || activeEpisode.durationSeconds}
          onTogglePlay={handleTogglePlay}
          onToggleMute={handleToggleMute}
          onSeek={handleSeek}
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
