import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  FileDown,
  Headphones,
  Search,
  Video,
  X,
} from 'lucide-react';
import type {
  Article,
  AudioEpisode,
  NavigateOptions,
  PageId,
  ReflectionExercise,
  ResourceItem,
  VideoEntry,
} from '../types';
import { ARTICLES, AUDIO_EPISODES, RESOURCES, VIDEO_ENTRIES } from '../data/content';
import { SEVEN_DAYS } from '../data/sevenDays';
import { COMPANION_WORKSHEETS } from '../data/worksheets';
import { downloadCompanionWorksheet } from '../utils/worksheets';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  articles: Article[];
  audioEpisodes: AudioEpisode[];
  videos: VideoEntry[];
  resources: ResourceItem[];
  exercises: ReflectionExercise[];
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

type SearchFilter = 'all' | 'read' | 'listen' | 'watch' | 'practice';

interface SearchResult {
  key: string;
  group: Exclude<SearchFilter, 'all'>;
  kindLabel: string;
  title: string;
  summary: string;
  meta: string;
  score: number;
  action: () => void;
}

export function GlobalSearchModal({
  open,
  onClose,
  articles,
  audioEpisodes,
  videos,
  resources,
  exercises,
  onNavigate,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<SearchFilter>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const articlePool = articles.length > 0 ? articles : ARTICLES;
  const audioPool = audioEpisodes.length > 0 ? audioEpisodes : AUDIO_EPISODES;
  const videoPool = videos.length > 0 ? videos : VIDEO_ENTRIES;
  const resourcePool = resources.length > 0 ? resources : RESOURCES;

  const allEntries = useMemo<Omit<SearchResult, 'score'>[]>(() => {
    const navigateAndClose = (page: PageId, options?: NavigateOptions) => {
      onClose();
      onNavigate(page, options);
    };
    return [
      ...articlePool.map((a) => ({
        key: `article:${a.id}`,
        group: 'read' as const,
        kindLabel: 'Article',
        title: a.title,
        summary: a.excerpt,
        meta: `${a.category} · ${a.readingTimeMinutes} min read`,
        action: () => navigateAndClose('blog', { articleId: a.id, slug: a.slug }),
      })),
      ...audioPool.map((ep) => ({
        key: `audio:${ep.id}`,
        group: 'listen' as const,
        kindLabel: 'Audio',
        title: ep.title,
        summary: ep.description,
        meta: `${ep.series} · ${ep.durationLabel}`,
        action: () => navigateAndClose('listen', { filter: ep.series }),
      })),
      ...videoPool.map((v) => ({
        key: `video:${v.id}`,
        group: 'watch' as const,
        kindLabel: 'Video',
        title: v.title,
        summary: v.description,
        meta: `${v.series} · ${v.durationLabel}`,
        action: () => navigateAndClose('watch', { filter: v.series }),
      })),
      ...SEVEN_DAYS.map((d) => ({
        key: `day:${d.day}`,
        group: 'practice' as const,
        kindLabel: `Day ${d.day}`,
        title: d.title,
        summary: d.focus,
        meta: `Seven Days of Reflection · ${d.category}`,
        action: () => navigateAndClose('seven-days', { day: d.day }),
      })),
      ...COMPANION_WORKSHEETS.map((ws) => ({
        key: `worksheet:${ws.id}`,
        group: 'practice' as const,
        kindLabel: 'Worksheet',
        title: ws.title,
        summary: ws.description,
        meta: `Downloadable · ~${ws.estimatedMinutes} min`,
        action: () => {
          downloadCompanionWorksheet(ws);
          onClose();
        },
      })),
      ...exercises.map((ex) => ({
        key: `exercise:${ex.id}`,
        group: 'practice' as const,
        kindLabel: 'Exercise',
        title: ex.title,
        summary: ex.prompt,
        meta: `${ex.category || 'Reflection'} · ~${ex.estimatedMinutes} min`,
        action: () => navigateAndClose('journey'),
      })),
      ...resourcePool.map((r) => ({
        key: `resource:${r.id}`,
        group: 'read' as const,
        kindLabel: 'Resource',
        title: r.title,
        summary: r.description,
        meta: `${r.type} · ${r.availabilityLabel}`,
        action: () => navigateAndClose('resources'),
      })),
    ];
  }, [articlePool, audioPool, videoPool, resourcePool, exercises, onClose, onNavigate]);

  const results = useMemo(() => {
    const terms = query
      .toLowerCase()
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const pool = group === 'all' ? allEntries : allEntries.filter((item) => item.group === group);

    if (terms.length === 0) {
      return pool.slice(0, 8).map((item) => ({ ...item, score: 1 }));
    }

    return pool
      .map((item) => {
        const titleLower = item.title.toLowerCase();
        const metaLower = item.meta.toLowerCase();
        const summaryLower = item.summary.toLowerCase();
        let score = 0;
        for (const term of terms) {
          if (titleLower.includes(term)) score += 5;
          else if (metaLower.includes(term)) score += 3;
          else if (summaryLower.includes(term)) score += 2;
        }
        return { ...item, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 16);
  }, [allEntries, group, query]);

  if (!open) return null;

  const tabs: { id: SearchFilter; label: string; icon?: typeof BookOpen }[] = [
    { id: 'all', label: 'All' },
    { id: 'read', label: 'Read', icon: BookOpen },
    { id: 'listen', label: 'Listen', icon: Headphones },
    { id: 'watch', label: 'Watch', icon: Video },
    { id: 'practice', label: 'Worksheets & 7 Days', icon: Calendar },
  ];

  const suggestedTopics = ['healing', 'boundaries', 'regret', 'starting again', 'lost', 'decisions'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:pt-16 bg-[#1F2D1B]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Search Vivina Reflections"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#FBF7EE] rounded-2xl border border-[#C59B42]/70 shadow-xl overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-5 border-b border-[#E6DDC9] flex items-center gap-3">
          <Search className="w-5 h-5 text-[#566B50] shrink-0" aria-hidden="true" />
          <label htmlFor="global-search-input" className="sr-only">
            Search articles, audio, videos, exercises, and worksheets
          </label>
          <input
            ref={inputRef}
            id="global-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search articles, audio, videos, exercises, worksheets..."
            className="flex-1 bg-transparent text-base text-[#2B2621] placeholder:text-[#4A423A]/60 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-9 h-9 rounded-full border border-[#C9AF7A]/70 flex items-center justify-center text-[#2B2621] hover:bg-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-4 sm:px-5 py-3 border-b border-[#E6DDC9] flex flex-wrap items-center gap-1.5">
          {tabs.map((tab) => {
            const active = group === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGroup(tab.id)}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer border transition-colors ${
                  active
                    ? 'bg-[#1F4020] text-white border-[#1F4020]'
                    : 'bg-white text-[#2B2621] border-[#C9AF7A]/60 hover:bg-[#F7F2E7]'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="overflow-y-auto p-4 sm:p-5 space-y-4">
          {!query.trim() && (
            <div className="space-y-2 pb-3 border-b border-[#E6DDC9]">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#7D5D1E] font-bold">
                Try a gentle topic
              </p>
              <div className="flex flex-wrap gap-1.5">
                {suggestedTopics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setQuery(topic)}
                    className="h-7 px-3 rounded-full bg-white border border-[#C9AF7A]/60 text-xs text-[#2B2621] hover:border-[#566B50] hover:text-[#1F4020] cursor-pointer capitalize"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.length === 0 ? (
            <div className="py-10 text-center">
              <p className="font-serif text-2xl text-[#1F4020]">No direct matches for that search.</p>
              <p className="mt-2 text-sm text-[#4A423A]">
                Try a simpler word, or open the Reflection Compass to browse gently by what you are carrying.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('compass');
                }}
                className="mt-5 h-9 px-4 rounded-full bg-[#1F4020] text-white text-xs font-medium cursor-pointer"
              >
                Open Reflection Compass
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E6DDC9]">
              {results.map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={item.action}
                    className="w-full text-left py-3.5 group flex items-start justify-between gap-4 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-[#7D5D1E]">
                        {item.kindLabel} <span aria-hidden="true">·</span> {item.meta}
                      </p>
                      <p className="font-serif text-xl text-[#1F4020] group-hover:text-[#566B50] transition-colors leading-snug mt-0.5">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#4A423A] line-clamp-2 mt-1 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>
                    {item.kindLabel === 'Worksheet' ? (
                      <FileDown className="w-4 h-4 text-[#566B50] shrink-0 mt-1" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="w-4 h-4 text-[#566B50] shrink-0 mt-1" aria-hidden="true" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <p className="pt-2 border-t border-[#E6DDC9] text-[11px] text-[#4A423A]/85">
            Searches run privately inside your browser. What you search is never recorded or sent to a server.
          </p>
        </div>
      </div>
    </div>
  );
}
