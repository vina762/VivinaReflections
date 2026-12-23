const SAFE_YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function safeHttpsUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function safeImageUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (
    (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) &&
    !trimmed.includes('..') &&
    !/\s/.test(trimmed)
  ) {
    return trimmed;
  }
  return safeHttpsUrl(trimmed);
}

export function safeTelHref(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^+\d]/g, '');
  if (cleaned.replace(/\D/g, '').length < 3) return null;
  return `tel:${cleaned}`;
}

export function safeWhatsAppHref(raw?: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  return `https://wa.me/${digits}`;
}

export function safeMailtoHref(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!EMAIL_RE.test(trimmed)) return null;
  return `mailto:${encodeURIComponent(trimmed)}`;
}

export function safeYouTubeId(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (SAFE_YOUTUBE_ID_RE.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = parsed.searchParams.get('v') || '';
      if (SAFE_YOUTUBE_ID_RE.test(vParam)) return vParam;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live')) {
        if (SAFE_YOUTUBE_ID_RE.test(parts[1])) return parts[1];
      }
    } else if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0] || '';
      if (SAFE_YOUTUBE_ID_RE.test(id)) return id;
    }
  } catch {
    return null;
  }
  return null;
}

export function isValidEmail(raw: string): boolean {
  return EMAIL_RE.test(raw.trim());
}
