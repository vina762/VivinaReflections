import { useEffect, useState } from 'react';
import { ArrowRight, Compass, Headphones, Video } from 'lucide-react';
import type { NavigateOptions, PageId } from '../types';
import { ARTICLES, AUDIO_EPISODES, PATHWAYS, VIDEO_ENTRIES } from '../data/content';

interface StartHerePageProps {
  initialPathwayId?: string;
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

export function StartHerePage({ initialPathwayId, onNavigate }: StartHerePageProps) {
  const [selectedId, setSelectedId] = useState<string>(initialPathwayId || PATHWAYS[0].id);

  useEffect(() => {
    if (initialPathwayId && PATHWAYS.some((p) => p.id === initialPathwayId)) {
      setSelectedId(initialPathwayId);
    }
  }, [initialPathwayId]);

  const active = PATHWAYS.find((p) => p.id === selectedId) || PATHWAYS[0];
  const matchedArticles = ARTICLES.filter((a) => a.pathwayIds.includes(active.id));
  const matchedAudio = AUDIO_EPISODES.filter((ep) => ep.pathwayIds.includes(active.id));
  const matchedVideos = VIDEO_ENTRIES.filter((v) => v.pathwayIds.includes(active.id));

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <header className="max-w-3xl pb-12 border-b border-[#554B43]/15">
        <p className="text-xs tracking-[0.18em] uppercase text-[#876E44] mb-3">Start Here</p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#362F2A]">
          Eight gentle doorways into reflection.
        </h1>
        <p className="mt-5 text-[16px] leading-[1.8] text-[#554B43]">
          Select the statement that comes closest to what you are carrying today. Each pathway
          gathers related essays, audio reflections, videos, and quiet next steps—without forcing a
          fixed order.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('compass')}
          className="mt-6 inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium tracking-wide transition-colors cursor-pointer"
        >
          <Compass className="w-4 h-4 text-[#DDB155]" aria-hidden="true" />
          <span>Try the Reflection Compass</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </header>

      <div className="mt-12 grid lg:grid-cols-[1fr_1.15fr] gap-12 lg:gap-16 items-start">
        {/* All 8 pathways */}
        <div className="divide-y divide-[#554B43]/15 border-t border-b border-[#554B43]/15">
          {PATHWAYS.map((pathway) => {
            const isSelected = pathway.id === active.id;
            return (
              <button
                key={pathway.id}
                type="button"
                onClick={() => setSelectedId(pathway.id)}
                className={`w-full text-left py-5 px-4 flex items-start gap-4 transition-colors cursor-pointer ${
                  isSelected ? 'bg-[#FFFFFF]' : 'hover:bg-[#FAF7F2]'
                }`}
              >
                <span
                  className={`text-xs tabular-nums tracking-[0.16em] mt-1.5 shrink-0 ${
                    isSelected ? 'text-[#596B55] font-bold' : 'text-[#876E44]'
                  }`}
                >
                  {pathway.number}
                </span>
                <div className="min-w-0 flex-1">
                  <h2
                    className={`font-serif text-2xl leading-snug ${
                      isSelected ? 'text-[#596B55]' : 'text-[#362F2A]'
                    }`}
                  >
                    {pathway.title}
                  </h2>
                  <p className="mt-1 text-sm text-[#554B43] leading-relaxed">
                    {pathway.description}
                  </p>
                </div>
                <ArrowRight
                  className={`w-4 h-4 mt-2 shrink-0 transition-transform ${
                    isSelected ? 'text-[#596B55] translate-x-0.5' : 'text-[#554B43]/40'
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {/* Active Pathway Connected Guide */}
        <section aria-label={`Selected pathway: ${active.title}`} className="bg-white rounded-2xl border border-[#C9AF7A]/60 p-8 sm:p-10 lg:sticky lg:top-24">
          <p className="text-xs tabular-nums tracking-[0.18em] uppercase text-[#876E44]">
            Pathway {active.number} · {active.shortLabel}
          </p>
          <h2 className="mt-3 font-serif text-3xl sm:text-4xl leading-tight text-[#362F2A]">
            {active.title}
          </h2>
          <p className="mt-4 text-[16px] leading-[1.75] text-[#554B43]">
            {active.gentleNote}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate(active.primaryAction.page, { filter: active.primaryAction.filter })}
              className="inline-flex items-center gap-2 h-11 px-6 bg-[#596B55] hover:bg-[#465543] text-white text-sm tracking-wide transition-colors cursor-pointer"
            >
              <span>{active.primaryAction.label}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            {active.secondaryAction && (
              <button
                type="button"
                onClick={() =>
                  onNavigate(active.secondaryAction!.page, { filter: active.secondaryAction!.filter })
                }
                className="text-sm text-[#596B55] hover:text-[#362F2A] border-b border-[#596B55]/40 pb-1 transition-colors cursor-pointer"
              >
                {active.secondaryAction.label}
              </button>
            )}
          </div>

          {/* Connected Content */}
          <div className="mt-10 pt-8 border-t border-[#554B43]/12 space-y-8">
            {matchedArticles.length > 0 && (
              <div>
                <h3 className="font-sans text-xs tracking-[0.14em] uppercase text-[#876E44] mb-3">
                  Related Reading
                </h3>
                <ul className="divide-y divide-[#554B43]/10">
                  {matchedArticles.slice(0, 3).map((article) => (
                    <li key={article.id} className="py-3">
                      <button
                        type="button"
                        onClick={() => onNavigate('blog', { articleId: article.id })}
                        className="w-full text-left group cursor-pointer"
                      >
                        <p className="font-serif text-xl text-[#362F2A] group-hover:text-[#596B55] transition-colors">
                          {article.title}
                        </p>
                        <p className="text-xs text-[#554B43]/80 mt-0.5">
                          {article.category} · {article.readingTimeMinutes} min read
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-6">
              {matchedAudio.length > 0 && (
                <div>
                  <h3 className="font-sans text-xs tracking-[0.14em] uppercase text-[#876E44] mb-2.5 flex items-center gap-1.5">
                    <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Listen</span>
                  </h3>
                  <ul className="space-y-2 text-sm">
                    {matchedAudio.slice(0, 2).map((ep) => (
                      <li key={ep.id}>
                        <button
                          type="button"
                          onClick={() => onNavigate('listen', { filter: ep.series })}
                          className="text-left text-[#554B43] hover:text-[#596B55] transition-colors cursor-pointer"
                        >
                          {ep.series} — {ep.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {matchedVideos.length > 0 && (
                <div>
                  <h3 className="font-sans text-xs tracking-[0.14em] uppercase text-[#876E44] mb-2.5 flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Watch</span>
                  </h3>
                  <ul className="space-y-2 text-sm">
                    {matchedVideos.slice(0, 2).map((vid) => (
                      <li key={vid.id}>
                        <button
                          type="button"
                          onClick={() => onNavigate('watch', { filter: vid.series })}
                          className="text-left text-[#554B43] hover:text-[#596B55] transition-colors cursor-pointer"
                        >
                          {vid.series} — {vid.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
