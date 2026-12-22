import { useCallback, useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import type { AudioEpisode, NavigateOptions, PageId } from './types';
import { Layout } from './components/Layout';
import { AudioBar } from './components/AudioBar';
import { HomePage } from './pages/HomePage';
import { StartHerePage } from './pages/StartHerePage';
import { BlogPage } from './pages/BlogPage';
import { ListenPage } from './pages/ListenPage';
import { WatchPage } from './pages/WatchPage';
import { JourneyPage } from './pages/JourneyPage';
import { SupportPage } from './pages/SupportPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AdminGatePage } from './pages/AdminGatePage';
import { applyPageSeo } from './utils/seo';
import { downloadFreeJournal } from './utils/downloadJournal';
import { previewTone } from './utils/ambientAudio';

const PATH_TO_PAGE: Record<string, PageId> = {
  '/': 'home',
  '/start-here': 'start-here',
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
  blog: '/blog',
  listen: '/listen',
  watch: '/watch',
  journey: '/your-journey',
  support: '/find-support',
  resources: '/resources',
  about: '/about',
  contact: '/contact',
  admin: '/admin',
};

function getInitialPage(): PageId {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_PAGE[path] || 'home';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>(getInitialPage);
  const [navOptions, setNavOptions] = useState<NavigateOptions>({});
  const [journalToast, setJournalToast] = useState(false);

  // Audio player state
  const [activeEpisode, setActiveEpisode] = useState<AudioEpisode | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    applyPageSeo(currentPage);
  }, [currentPage]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(getInitialPage());
      setNavOptions({});
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Playback timer for ambient preview tone
  useEffect(() => {
    if (!activeEpisode || !isPlaying) return;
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
  }, [activeEpisode, isPlaying]);

  useEffect(() => {
    return () => {
      previewTone.stop();
    };
  }, []);

  const handleNavigate = useCallback((page: PageId, options?: NavigateOptions) => {
    setCurrentPage(page);
    setNavOptions(options || {});
    const targetPath = PAGE_TO_PATH[page] || '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleGetJournal = useCallback(() => {
    downloadFreeJournal();
    setJournalToast(true);
    window.setTimeout(() => setJournalToast(false), 4000);
  }, []);

  const handlePlayEpisode = useCallback(
    (episode: AudioEpisode) => {
      if (activeEpisode?.id === episode.id) {
        if (isPlaying) {
          previewTone.stop();
          setIsPlaying(false);
        } else {
          previewTone.start();
          setIsPlaying(true);
        }
        return;
      }
      setActiveEpisode(episode);
      setElapsed(0);
      previewTone.start();
      setIsPlaying(true);
    },
    [activeEpisode, isPlaying]
  );

  const handleTogglePlay = useCallback(() => {
    if (!activeEpisode) return;
    if (isPlaying) {
      previewTone.stop();
      setIsPlaying(false);
    } else {
      previewTone.start();
      setIsPlaying(true);
    }
  }, [activeEpisode, isPlaying]);

  const handleCloseAudio = useCallback(() => {
    previewTone.stop();
    setIsPlaying(false);
    setActiveEpisode(null);
    setElapsed(0);
  }, []);

  return (
    <>
      <Layout
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onGetJournal={handleGetJournal}
        hasAudioBar={Boolean(activeEpisode)}
      >
        {currentPage === 'home' && (
          <HomePage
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
        {currentPage === 'blog' && (
          <BlogPage
            initialCategory={navOptions.filter}
            initialArticleId={navOptions.articleId}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'listen' && (
          <ListenPage
            initialSeries={navOptions.filter}
            activeEpisodeId={activeEpisode?.id}
            isPlaying={isPlaying}
            onPlayEpisode={handlePlayEpisode}
          />
        )}
        {currentPage === 'watch' && <WatchPage initialSeries={navOptions.filter} />}
        {currentPage === 'journey' && (
          <JourneyPage onGetJournal={handleGetJournal} onNavigate={handleNavigate} />
        )}
        {currentPage === 'support' && <SupportPage />}
        {currentPage === 'resources' && (
          <ResourcesPage onNavigate={handleNavigate} onGetJournal={handleGetJournal} />
        )}
        {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}
        {currentPage === 'contact' && <ContactPage />}
        {currentPage === 'admin' && <AdminGatePage onNavigate={handleNavigate} />}
      </Layout>

      {activeEpisode && (
        <AudioBar
          episode={activeEpisode}
          isPlaying={isPlaying}
          elapsed={elapsed}
          onTogglePlay={handleTogglePlay}
          onSeek={setElapsed}
          onClose={handleCloseAudio}
        />
      )}

      {journalToast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-5 z-50 bg-[#362F2A] text-[#FAF7F2] px-5 py-3.5 text-sm flex items-center gap-2.5 border border-[#A68A5B]/40 shadow-sm ${
            activeEpisode ? 'bottom-24' : 'bottom-6'
          }`}
        >
          <Check className="w-4 h-4 text-[#A68A5B] shrink-0" aria-hidden="true" />
          <span>Your Free Self-Reflection Journal download has started.</span>
        </div>
      )}
    </>
  );
}
