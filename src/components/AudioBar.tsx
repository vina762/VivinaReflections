import { Pause, Play, X } from 'lucide-react';
import type { AudioEpisode } from '../types';
import { formatSeconds } from '../utils/ambientAudio';

interface AudioBarProps {
  episode: AudioEpisode;
  isPlaying: boolean;
  elapsed: number;
  onTogglePlay: () => void;
  onSeek: (nextSeconds: number) => void;
  onClose: () => void;
}

export function AudioBar({
  episode,
  isPlaying,
  elapsed,
  onTogglePlay,
  onSeek,
  onClose,
}: AudioBarProps) {
  const progress = Math.min(100, (elapsed / Math.max(1, episode.durationSeconds)) * 100);

  return (
    <aside
      aria-label="Audio player"
      className="fixed bottom-0 inset-x-0 z-40 bg-[#362F2A] text-[#F5F0E7] border-t border-[#A68A5B]/30"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-4">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? `Pause ${episode.title}` : `Play ${episode.title}`}
          className="w-10 h-10 bg-[#596B55] hover:bg-[#465543] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-[#E8E0D2]/80 truncate">
            <span>{episode.series}</span>
            <span aria-hidden="true">·</span>
            <span>{episode.audioUrl ? episode.episodeNumber : 'Ambient preview'}</span>
          </div>
          <p className="font-serif text-base text-white truncate">{episode.title}</p>
          <div className="mt-1.5 flex items-center gap-3">
            <input
              type="range"
              aria-label="Audio playback position"
              min={0}
              max={episode.durationSeconds}
              value={Math.min(elapsed, episode.durationSeconds)}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="w-full h-1 accent-[#A68A5B] cursor-pointer"
            />
            <span className="text-[11px] tabular-nums text-[#E8E0D2]/80 whitespace-nowrap shrink-0">
              {formatSeconds(elapsed)} / {episode.durationLabel}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close audio player"
          className="w-9 h-9 flex items-center justify-center text-[#E8E0D2]/80 hover:text-white transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div
        className="h-0.5 bg-[#A68A5B] transition-transform origin-left"
        style={{ transform: `scaleX(${progress / 100})` }}
        aria-hidden="true"
      />
    </aside>
  );
}
