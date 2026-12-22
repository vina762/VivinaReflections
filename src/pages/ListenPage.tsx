import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Pause, Play } from 'lucide-react';
import type { AudioEpisode } from '../types';
import { AUDIO_EPISODES, AUDIO_SERIES, IMAGES } from '../data/content';
import { ResilientImage } from '../components/ResilientImage';

interface ListenPageProps {
  initialSeries?: string;
  activeEpisodeId?: string | null;
  isPlaying: boolean;
  onPlayEpisode: (episode: AudioEpisode) => void;
}

export function ListenPage({
  initialSeries,
  activeEpisodeId,
  isPlaying,
  onPlayEpisode,
}: ListenPageProps) {
  const [selectedSeries, setSelectedSeries] = useState<string>(initialSeries || 'All');
  const [expandedId, setExpandedId] = useState<string | null>(AUDIO_EPISODES[0].id);

  useEffect(() => {
    if (initialSeries) setSelectedSeries(initialSeries);
  }, [initialSeries]);

  const filtered = useMemo(
    () =>
      selectedSeries === 'All'
        ? AUDIO_EPISODES
        : AUDIO_EPISODES.filter((ep) => ep.series === selectedSeries),
    [selectedSeries]
  );

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <header className="grid lg:grid-cols-[1.2fr_0.8fr] gap-10 lg:gap-14 items-center pb-14 border-b border-[#554B43]/15">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#876E44] mb-3">Listen</p>
          <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#362F2A]">
            Quiet voices for unhurried moments.
          </h1>
          <p className="mt-5 text-[16px] leading-[1.8] text-[#554B43] max-w-xl">
            Six audio series crafted for reflection, comfort, and clarity. Sample episode outlines
            below include a gentle ambient preview tone so you can experience the player before
            final audio recordings are uploaded via the administrator dashboard.
          </p>
        </div>

        <div className="max-w-sm lg:ml-auto w-full aspect-square overflow-hidden bg-[#E8E0D2] border border-[#554B43]/12">
          <ResilientImage
            src={IMAGES.listen}
            alt="A quiet study room with a brass lamp, open notebook, teacup, and olive branch at dusk"
            fallbackTitle="Vivina Reflections Audio"
          />
        </div>
      </header>

      {/* Series Filter */}
      <div className="py-8 border-b border-[#554B43]/12 flex flex-wrap gap-2" role="group" aria-label="Filter audio by series">
        {['All', ...AUDIO_SERIES].map((series) => {
          const active = selectedSeries === series;
          return (
            <button
              key={series}
              type="button"
              onClick={() => setSelectedSeries(series)}
              className={`px-3.5 py-2 text-xs tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                active
                  ? 'bg-[#596B55] text-white border-[#596B55]'
                  : 'bg-white text-[#554B43] border-[#554B43]/15 hover:border-[#596B55]/50 hover:text-[#362F2A]'
              }`}
            >
              {series}
            </button>
          );
        })}
      </div>

      {/* Episode List */}
      <div className="divide-y divide-[#554B43]/15 border-b border-[#554B43]/15">
        {filtered.map((episode) => {
          const isCurrent = activeEpisodeId === episode.id;
          const isExpanded = expandedId === episode.id;

          return (
            <article key={episode.id} className="py-8">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-7">
                <button
                  type="button"
                  onClick={() => onPlayEpisode(episode)}
                  aria-label={
                    isCurrent && isPlaying
                      ? `Pause ${episode.title}`
                      : `Play preview of ${episode.title}`
                  }
                  className={`w-12 h-12 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    isCurrent && isPlaying
                      ? 'bg-[#596B55] text-white'
                      : 'bg-white border border-[#596B55]/40 text-[#596B55] hover:bg-[#596B55] hover:text-white'
                  }`}
                >
                  {isCurrent && isPlaying ? (
                    <Pause className="w-5 h-5" />
                  ) : (
                    <Play className="w-5 h-5 ml-0.5" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#876E44]">
                    <span>{episode.series}</span>
                    <span aria-hidden="true">·</span>
                    <span>{episode.episodeNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{episode.durationLabel}</span>
                    {episode.isSample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Sample preview</span>
                      </>
                    )}
                  </div>
                  <h2 className="mt-1.5 font-serif text-2xl sm:text-[26px] leading-snug text-[#362F2A]">
                    {episode.title}
                  </h2>
                  <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#554B43] max-w-2xl">
                    {episode.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : episode.id)}
                  aria-expanded={isExpanded}
                  className="inline-flex items-center gap-1.5 text-xs tracking-wide text-[#554B43] hover:text-[#362F2A] self-start sm:self-center whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isExpanded ? 'Hide notes' : 'Episode notes'}</span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {isExpanded && (
                <div className="mt-5 sm:pl-[76px] max-w-3xl">
                  <div className="bg-[#FAF7F2] border border-[#554B43]/12 p-5 text-sm leading-relaxed text-[#554B43]">
                    <p className="text-xs uppercase tracking-[0.14em] text-[#876E44] mb-2">
                      Episode summary
                    </p>
                    <p>{episode.transcriptSummary}</p>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
