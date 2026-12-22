import { Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import type { AudioEpisode } from '../types';
import { formatSeconds } from '../utils/ambientAudio';

interface AudioBarProps {
  episode: AudioEpisode;
  isPlaying: boolean;
  isRealAudio: boolean;
  isMuted: boolean;
  audioError: string | null;
  elapsed: number;
  duration: number;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onSeek: (nextSeconds: number) => void;
  onClose: () => void;
}

export function AudioBar({
  episode,
  isPlaying,
  isRealAudio,
  isMuted,
  audioError,
  elapsed,
  duration,
  onTogglePlay,
  onToggleMute,
  onSeek,
  onClose,
}: AudioBarProps) {
  const safeDuration = Math.max(1, duration || episode.durationSeconds);
  const progress = Math.min(100, (elapsed / safeDuration) * 100);

  return (
    <aside
      aria-label="Audio player"
      className="fixed bottom-0 inset-x-0 z-40 bg-[#1F2D1B] text-[#FBF7EE] border-t border-[#C59B42]/45"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? `Pause ${episode.title}` : `Play ${episode.title}`}
          className="w-10 h-10 rounded-full bg-[#566B50] hover:bg-[#43553D] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-[#E8E0CF] truncate">
            <span>{episode.series}</span>
            <span aria-hidden="true">·</span>
            <span>{isRealAudio ? episode.episodeNumber : 'Ambient preview'}</span>
          </div>
          <p className="font-serif text-base text-white truncate" aria-live="polite">
            {episode.title}
          </p>
          {audioError ? (
            <p role="alert" className="text-xs text-[#F2C572] mt-0.5 truncate">
              {audioError}
            </p>
          ) : (
            <div className="mt-1 flex items-center gap-3">
              <input
                type="range"
                aria-label="Audio playback position"
                min={0}
                max={safeDuration}
                value={Math.min(elapsed, safeDuration)}
                onChange={(e) => onSeek(Number(e.target.value))}
                className="w-full h-1 accent-[#D6AB4E] cursor-pointer"
              />
              <span className="text-[11px] tabular-nums text-[#E8E0CF] whitespace-nowrap shrink-0">
                {formatSeconds(elapsed)} / {formatSeconds(safeDuration)}
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#E8E0CF] hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close audio player"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#E8E0CF] hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div
        className="h-0.5 bg-[#D6AB4E] transition-transform origin-left"
        style={{ transform: `scaleX(${progress / 100})` }}
        aria-hidden="true"
      />
    </aside>
  );
}
