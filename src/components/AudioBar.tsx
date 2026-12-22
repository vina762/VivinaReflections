import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AudioEpisode } from '../types';
import { formatSeconds, PLAYBACK_SPEEDS, type PlaybackSpeed } from '../utils/audio';

interface AudioBarProps {
  episode: AudioEpisode;
  isPlaying: boolean;
  isBuffering: boolean;
  isMuted: boolean;
  volume: number;
  playbackRate: PlaybackSpeed;
  audioError: string | null;
  elapsed: number;
  buffered: number;
  duration: number;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onVolumeChange: (nextVolume: number) => void;
  onPlaybackRateChange: (rate: PlaybackSpeed) => void;
  onSeek: (nextSeconds: number) => void;
  onSkip: (deltaSeconds: number) => void;
  onOpenEpisode: () => void;
  onClose: () => void;
}

export function AudioBar({
  episode,
  isPlaying,
  isBuffering,
  isMuted,
  volume,
  playbackRate,
  audioError,
  elapsed,
  buffered,
  duration,
  onTogglePlay,
  onToggleMute,
  onVolumeChange,
  onPlaybackRateChange,
  onSeek,
  onSkip,
  onOpenEpisode,
  onClose,
}: AudioBarProps) {
  const [minimized, setMinimized] = useState(false);

  const safeDuration = Math.max(0, duration);
  const sliderMax = safeDuration > 0 ? safeDuration : 1;
  const progress = safeDuration > 0 ? Math.min(100, (elapsed / safeDuration) * 100) : 0;
  const bufferedPct = safeDuration > 0 ? Math.min(100, (buffered / safeDuration) * 100) : 0;

  return (
    <aside
      aria-label="Audio player"
      className="fixed bottom-0 inset-x-0 z-40 bg-[#1F2D1B] text-[#FBF7EE] border-t border-[#C59B42]/50 shadow-[0_-8px_28px_rgba(14,22,12,0.28)]"
    >
      {/* Top thin progress track showing buffered + played position */}
      <div className="relative h-1 w-full bg-white/10" aria-hidden="true">
        <div
          className="absolute inset-y-0 left-0 bg-white/25 transition-all"
          style={{ width: `${bufferedPct}%` }}
        />
        <div
          className="absolute inset-y-0 left-0 bg-[#D6AB4E] transition-transform origin-left"
          style={{ width: '100%', transform: `scaleX(${progress / 100})` }}
        />
      </div>

      {minimized ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center gap-3">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? `Pause ${episode.title}` : `Play ${episode.title}`}
            className="w-8 h-8 rounded-full bg-[#566B50] hover:bg-[#43553D] text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            {isBuffering ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5 ml-0.5" />
            )}
          </button>
          <p className="font-serif text-sm text-white truncate flex-1">{episode.title}</p>
          <span className="text-[11px] tabular-nums text-[#E8E0CF] shrink-0">
            {formatSeconds(elapsed)}
            {safeDuration > 0 ? ` / ${formatSeconds(safeDuration)}` : ''}
          </span>
          <button
            type="button"
            onClick={() => setMinimized(false)}
            aria-label="Expand audio player"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#E8E0CF] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close audio player"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#E8E0CF] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col gap-2.5 md:flex-row md:items-center md:gap-5">
          {/* Track info */}
          <div className="flex items-center gap-3 md:w-[270px] shrink-0 min-w-0">
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={Boolean(audioError)}
              aria-label={isPlaying ? `Pause ${episode.title}` : `Play ${episode.title}`}
              className="w-11 h-11 rounded-full bg-[#566B50] hover:bg-[#43553D] disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              {isBuffering ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-[#E8E0CF] truncate">
                {episode.series}
                {episode.episodeNumber ? ` · ${episode.episodeNumber}` : ''}
              </p>
              <p className="font-serif text-base text-white truncate" aria-live="polite">
                {episode.title}
              </p>
            </div>

            {/* Mobile minimize/close */}
            <div className="flex items-center gap-1 md:hidden shrink-0">
              <button
                type="button"
                onClick={() => setMinimized(true)}
                aria-label="Minimize audio player"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#E8E0CF] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close audio player"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#E8E0CF] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Center transport: skip, seek, time */}
          <div className="flex-1 min-w-0">
            {audioError ? (
              <p role="alert" className="text-xs text-[#F2C572] truncate">
                {audioError}
              </p>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => onSkip(-15)}
                  aria-label="Rewind 15 seconds"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#E8E0CF] hover:text-white hover:bg-white/10 shrink-0 cursor-pointer"
                  title="Back 15s"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <span className="text-[11px] tabular-nums text-[#E8E0CF] w-11 text-right shrink-0">
                  {formatSeconds(elapsed)}
                </span>

                <input
                  type="range"
                  aria-label="Audio playback position"
                  min={0}
                  max={sliderMax}
                  step={0.5}
                  disabled={safeDuration <= 0}
                  value={Math.min(elapsed, sliderMax)}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  className="w-full h-1.5 accent-[#D6AB4E] cursor-pointer disabled:opacity-50"
                />

                <span className="text-[11px] tabular-nums text-[#E8E0CF] w-11 shrink-0">
                  {safeDuration > 0 ? formatSeconds(safeDuration) : '--:--'}
                </span>

                <button
                  type="button"
                  onClick={() => onSkip(15)}
                  aria-label="Forward 15 seconds"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#E8E0CF] hover:text-white hover:bg-white/10 shrink-0 cursor-pointer"
                  title="Forward 15s"
                >
                  <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Right controls: speed, volume, transcript/notes, minimize, close */}
          <div className="flex items-center justify-between md:justify-end gap-2 sm:gap-3 shrink-0">
            <label className="inline-flex items-center gap-1.5 text-[11px] text-[#E8E0CF]">
              <span className="sr-only">Playback speed</span>
              <select
                value={playbackRate}
                onChange={(e) => onPlaybackRateChange(Number(e.target.value) as PlaybackSpeed)}
                aria-label="Playback speed"
                className="h-8 px-2 rounded-md bg-white/10 border border-white/20 text-xs text-white focus:outline-none focus:border-[#D6AB4E] cursor-pointer"
              >
                {PLAYBACK_SPEEDS.map((speed) => (
                  <option key={speed} value={speed} className="text-[#1F2D1B] bg-white">
                    {speed}x
                  </option>
                ))}
              </select>
            </label>

            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isMuted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#E8E0CF] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <input
                type="range"
                aria-label="Volume"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                className="w-16 h-1 accent-[#D6AB4E] cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={onOpenEpisode}
              aria-label="View episode notes and transcript"
              title="Episode notes & transcript"
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md text-xs text-[#E8E0CF] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Notes</span>
            </button>

            <div className="hidden md:flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMinimized(true)}
                aria-label="Minimize audio player"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#E8E0CF] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close audio player"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#E8E0CF] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
