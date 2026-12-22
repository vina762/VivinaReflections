export const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;
export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];

export const ALLOWED_AUDIO_MIME_TYPES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/aac',
  'audio/webm',
] as const;

export const MAX_AUDIO_FILE_BYTES = 50 * 1024 * 1024; // 50 MB

export function formatSeconds(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '00:00';
  const safe = Math.floor(totalSeconds);
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function isPlayableAudioUrl(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function readAudioFileDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const audio = document.createElement('audio');
    audio.preload = 'metadata';

    const cleanup = () => {
      audio.removeAttribute('src');
      URL.revokeObjectURL(objectUrl);
    };

    const timer = window.setTimeout(() => {
      cleanup();
      resolve(0);
    }, 8000);

    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0;
      cleanup();
      resolve(dur);
    };

    audio.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(0);
    };

    audio.src = objectUrl;
  });
}

export function validateAudioFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = /\.(mp3|m4a|wav|ogg|aac|webm)$/i.test(lowerName);
  const hasValidType =
    !file.type ||
    (ALLOWED_AUDIO_MIME_TYPES as readonly string[]).includes(file.type.toLowerCase()) ||
    file.type.startsWith('audio/');
  if (!hasValidExt && !hasValidType) {
    return 'Please select an audio file (MP3, M4A, WAV, OGG, AAC, or WebM).';
  }
  if (file.size <= 0) {
    return 'The selected audio file appears to be empty.';
  }
  if (file.size > MAX_AUDIO_FILE_BYTES) {
    return 'Audio file must be 50 MB or smaller.';
  }
  return null;
}
