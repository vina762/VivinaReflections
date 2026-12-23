import { useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpenCheck, Search, X } from 'lucide-react';
import type { Article, AudioEpisode, NavigateOptions, PageId, ResourceItem } from '../types';
import { ARTICLES, AUDIO_EPISODES, RESOURCES, RESOURCE_TYPES } from '../data/content';
import { FilterBar } from '../components/FilterBar';
import { BookmarkButton } from '../components/BookmarkButton';
import { ClosingReflectionSection } from '../components/ClosingReflectionSection';
import { getResourceClosing } from '../data/closingReflections';
import { safeHttpsUrl } from '../utils/url';

interface ResourcesPageProps {
  resources?: ResourceItem[];
  articles?: Article[];
  audioEpisodes?: AudioEpisode[];
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
  onGetJournal: () => void;
}

export function ResourcesPage({
  resources,
  articles,
  audioEpisodes,
  onNavigate,
  onGetJournal,
}: ResourcesPageProps) {
  const resourceList = resources && resources.length > 0 ? resources : RESOURCES;
  const articlePool = articles && articles.length > 0 ? articles : ARTICLES;
  const audioPool = audioEpisodes && audioEpisodes.length > 0 ? audioEpisodes : AUDIO_EPISODES;
  const [selectedType, setSelectedType] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedResourceId, setSelectedResourceId] = useState<string | null>(null);
  const guideRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return resourceList.filter((item) => {
      const matchesType = selectedType === 'All' || item.type === selectedType;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [resourceList, selectedType, searchQuery]);

  const openResource = (type: string) => {
    if (type === 'Tools') onGetJournal();
    else if (type === 'Audio') onNavigate('listen');
    else if (type === 'Video') onNavigate('watch');
    else if (type === 'Support Organisations') onNavigate('support');
    else if (type === 'Courses') onNavigate('journey');
  };

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <header className="max-w-3xl pb-10 border-b border-[#554B43]/15">
        <p className="text-xs tracking-[0.18em] uppercase text-[#876E44] mb-3">Resources</p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#362F2A]">
          A calm, curated library of books, tools, and guides.
        </h1>
        <p className="mt-4 text-[16px] leading-[1.75] text-[#554B43]">
          Organized across books, courses, tools, audio, video, and support organisations. Unverified
          external links are withheld until reviewed by the administrator.
        </p>
      </header>

      <div className="py-8 border-b border-[#554B43]/12 space-y-6">
        <div className="max-w-md relative">
          <Search
            className="w-4 h-4 text-[#554B43]/60 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="resources-search" className="sr-only">
            Search resources
          </label>
          <input
            id="resources-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search resources..."
            className="w-full h-11 pl-10 pr-4 bg-white border border-[#554B43]/20 text-sm text-[#362F2A] placeholder:text-[#554B43]/55 focus:outline-none focus:border-[#596B55]"
          />
        </div>

        <FilterBar
          ariaLabel="Filter resources by type"
          options={['All', ...RESOURCE_TYPES]}
          selected={selectedType}
          onSelect={setSelectedType}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-serif text-2xl text-[#362F2A]">No matching resources found.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedType('All');
              setSearchQuery('');
            }}
            className="mt-5 h-10 px-5 bg-[#596B55] text-white text-xs tracking-wide cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-[#554B43]/15 p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#876E44]">
                    <span>{item.type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.availabilityLabel}</span>
                  </div>
                  <BookmarkButton
                    compact
                    item={{
                      id: item.id,
                      kind: 'resource',
                      title: item.title,
                      subtitle: `${item.type} · ${item.availabilityLabel}`,
                      summary: item.description,
                    }}
                  />
                </div>
                <h2 className="mt-2.5 font-serif text-2xl leading-snug text-[#362F2A]">
                  {item.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#554B43]">{item.description}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#554B43]/10 flex flex-wrap items-center justify-between gap-3">
                {(() => {
                  const externalHref = safeHttpsUrl(item.externalUrl);
                  if (externalHref) {
                    return (
                      <a
                        href={externalHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-[#566B50] hover:text-[#1F4020] transition-colors underline"
                      >
                        <span>Open verified resource</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </a>
                    );
                  }
                  if (item.type === 'Books') {
                    return (
                      <span className="text-xs text-[#4A423A]/80">
                        Verified reading list pending admin update
                      </span>
                    );
                  }
                  return (
                    <button
                      type="button"
                      onClick={() => openResource(item.type)}
                      className="inline-flex items-center gap-1.5 text-sm text-[#566B50] hover:text-[#1F4020] transition-colors cursor-pointer"
                    >
                      <span>
                        {item.type === 'Tools'
                          ? 'Download free journal'
                          : item.type === 'Support Organisations'
                          ? 'View Find Support'
                          : `Open ${item.type}`}
                      </span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  );
                })()}

                <button
                  type="button"
                  onClick={() => {
                    setSelectedResourceId(item.id);
                    window.requestAnimationFrame(() => {
                      guideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    });
                  }}
                  aria-expanded={selectedResourceId === item.id}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7D5D1E] hover:text-[#1F4020] transition-colors cursor-pointer"
                >
                  <BookOpenCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Practical guide</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Selected Resource Practical Closing Guide */}
      {(() => {
        const activeResource = resourceList.find((r) => r.id === selectedResourceId);
        if (!activeResource) return null;
        const relatedArticles = articlePool
          .filter((a) => a.pathwayIds.some((pid) => activeResource.pathwayIds.includes(pid)))
          .slice(0, 3);
        const relatedAudio = audioPool
          .filter((ep) => ep.pathwayIds.some((pid) => activeResource.pathwayIds.includes(pid)))
          .slice(0, 2);

        return (
          <div
            ref={guideRef}
            className="mt-12 bg-white rounded-3xl border border-[#C9AF7A]/70 p-7 sm:p-10 shadow-sm"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#7D5D1E] uppercase tracking-[0.16em] font-bold">
                  {activeResource.type} · {activeResource.availabilityLabel}
                </p>
                <h2 className="mt-1 font-serif text-3xl text-[#1F4020]">{activeResource.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedResourceId(null)}
                aria-label="Close practical guide"
                className="w-9 h-9 rounded-full border border-[#C9AF7A]/70 flex items-center justify-center text-[#2B2621] hover:bg-[#F7F2E7] shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <ClosingReflectionSection
              data={getResourceClosing(activeResource)}
              heading="How to use this resource well"
              relatedArticles={relatedArticles}
              relatedAudio={relatedAudio}
              onNavigate={onNavigate}
            />
          </div>
        );
      })()}
    </div>
  );
}
