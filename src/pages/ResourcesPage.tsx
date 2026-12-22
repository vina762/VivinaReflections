import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { NavigateOptions, PageId } from '../types';
import { RESOURCES, RESOURCE_TYPES } from '../data/content';

interface ResourcesPageProps {
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
  onGetJournal: () => void;
}

export function ResourcesPage({ onNavigate, onGetJournal }: ResourcesPageProps) {
  const [selectedType, setSelectedType] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return RESOURCES.filter((item) => {
      const matchesType = selectedType === 'All' || item.type === selectedType;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [selectedType, searchQuery]);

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

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter resources by type">
          {['All', ...RESOURCE_TYPES].map((type) => {
            const active = selectedType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedType(type)}
                className={`px-3.5 py-2 text-xs tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-[#596B55] text-white border-[#596B55]'
                    : 'bg-white text-[#554B43] border-[#554B43]/15 hover:border-[#596B55]/50 hover:text-[#362F2A]'
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>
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
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#876E44]">
                  <span>{item.type}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.availabilityLabel}</span>
                </div>
                <h2 className="mt-2.5 font-serif text-2xl leading-snug text-[#362F2A]">
                  {item.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#554B43]">{item.description}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#554B43]/10">
                {item.type === 'Books' ? (
                  <span className="text-xs text-[#554B43]/75">
                    Verified reading list pending admin update
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => openResource(item.type)}
                    className="inline-flex items-center gap-1.5 text-sm text-[#596B55] hover:text-[#362F2A] transition-colors cursor-pointer"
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
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
