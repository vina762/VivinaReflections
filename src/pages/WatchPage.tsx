import { useEffect, useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { VIDEO_ENTRIES, VIDEO_SERIES } from '../data/content';
import type { VideoEntry } from '../types';
import { ResilientImage } from '../components/ResilientImage';

interface WatchPageProps {
  initialSeries?: string;
}

const SAFE_YT_ID = /^[a-zA-Z0-9_-]{11}$/;

export function WatchPage({ initialSeries }: WatchPageProps) {
  const [selectedSeries, setSelectedSeries] = useState<string>(initialSeries || 'All');
  const [featuredVideo, setFeaturedVideo] = useState<VideoEntry>(VIDEO_ENTRIES[0]);

  useEffect(() => {
    if (initialSeries) {
      setSelectedSeries(initialSeries);
      const firstMatch = VIDEO_ENTRIES.find((v) => v.series === initialSeries);
      if (firstMatch) setFeaturedVideo(firstMatch);
    }
  }, [initialSeries]);

  const filtered = useMemo(
    () =>
      selectedSeries === 'All'
        ? VIDEO_ENTRIES
        : VIDEO_ENTRIES.filter((v) => v.series === selectedSeries),
    [selectedSeries]
  );

  const hasValidYouTube =
    typeof featuredVideo.youtubeId === 'string' && SAFE_YT_ID.test(featuredVideo.youtubeId);

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <header className="max-w-3xl pb-10 border-b border-[#554B43]/15">
        <p className="text-xs tracking-[0.18em] uppercase text-[#876E44] mb-3">Watch</p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#362F2A]">
          Stories and reflections brought gently to screen.
        </h1>
        <p className="mt-4 text-[16px] leading-[1.75] text-[#554B43]">
          Responsive video library supporting embedded YouTube videos across all five series. Sample
          frames remain ready for verified YouTube video links once added in the administrator
          dashboard.
        </p>
      </header>

      {/* Active Theater Player */}
      <section className="py-12 border-b border-[#554B43]/15 grid lg:grid-cols-[1.5fr_1fr] gap-8 lg:gap-12 items-start">
        <div className="aspect-video bg-[#362F2A] overflow-hidden relative border border-[#554B43]/15">
          {hasValidYouTube ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${featuredVideo.youtubeId}`}
              title={featuredVideo.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <>
              <ResilientImage
                src={featuredVideo.imageUrl}
                alt={featuredVideo.title}
                fallbackTitle={featuredVideo.title}
                className="w-full h-full object-cover opacity-85"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#2D2722]/85 via-[#2D2722]/40 to-transparent flex flex-col justify-end p-6 sm:p-8"
              >
                <p className="text-xs tracking-[0.14em] uppercase text-[#E8E0D2]">
                  {featuredVideo.series} · {featuredVideo.durationLabel}
                </p>
                <p className="mt-2 font-serif text-2xl sm:text-3xl text-white max-w-xl leading-snug">
                  Ready for YouTube embed
                </p>
                <p className="mt-2 text-sm text-[#F5F0E7]/85 max-w-md">
                  No external video has been linked yet. Once a verified YouTube video ID is added
                  by the administrator, it will stream directly in this responsive player.
                </p>
              </div>
            </>
          )}
        </div>

        <div className="py-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#876E44]">
            <span>{featuredVideo.series}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{featuredVideo.durationLabel}</span>
            <span aria-hidden="true">·</span>
            <span>Sample entry</span>
          </div>
          <h2 className="mt-3 font-serif text-3xl leading-snug text-[#362F2A]">
            {featuredVideo.title}
          </h2>
          <p className="mt-4 text-[15px] leading-[1.75] text-[#554B43]">
            {featuredVideo.description}
          </p>
        </div>
      </section>

      {/* Series Filter */}
      <div className="py-8 border-b border-[#554B43]/12 flex flex-wrap gap-2" role="group" aria-label="Filter videos by series">
        {['All', ...VIDEO_SERIES].map((series) => {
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

      {/* Video Grid */}
      <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
        {filtered.map((video) => {
          const isSelected = featuredVideo.id === video.id;
          return (
            <article key={video.id} className="group">
              <button
                type="button"
                onClick={() => {
                  setFeaturedVideo(video);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full text-left cursor-pointer"
              >
                <div
                  className={`relative aspect-video overflow-hidden bg-[#E8E0D2] border ${
                    isSelected ? 'border-[#596B55]' : 'border-transparent'
                  }`}
                >
                  <ResilientImage
                    src={video.imageUrl}
                    alt={video.title}
                    fallbackTitle={video.series}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#2D2722]/65 via-transparent to-transparent"
                    aria-hidden="true"
                  />
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 text-xs text-white tabular-nums">
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{video.durationLabel}</span>
                  </span>
                </div>
                <div className="pt-4">
                  <p className="text-xs text-[#876E44]">{video.series}</p>
                  <h3 className="mt-1.5 font-serif text-2xl leading-snug text-[#362F2A] group-hover:text-[#596B55] transition-colors">
                    {video.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#554B43] leading-relaxed">{video.description}</p>
                </div>
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
