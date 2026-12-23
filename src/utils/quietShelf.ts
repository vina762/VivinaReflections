import type { ContentLanguage } from '../types';

export type BookmarkKind = 'article' | 'audio' | 'video' | 'exercise' | 'worksheet' | 'resource';

export interface BookmarkItem {
  id: string;
  kind: BookmarkKind;
  title: string;
  subtitle: string;
  summary: string;
  savedAt: string;
  slug?: string;
  filter?: string;
}

export interface PrivacyPrefs {
  allowLocalStorage: boolean;
  language: ContentLanguage;
}

export interface SevenDayProgress {
  completedDays: number[];
  notes: Record<number, string>;
}

const BOOKMARKS_KEY = 'vivina_quiet_shelf_v1';
const SEVEN_DAYS_KEY = 'vivina_seven_days_v1';
const PREFS_KEY = 'vivina_privacy_prefs_v1';

const DEFAULT_PREFS: PrivacyPrefs = {
  allowLocalStorage: true,
  language: 'en',
};

const DEFAULT_SEVEN_DAYS: SevenDayProgress = {
  completedDays: [],
  notes: {},
};

function canAccessStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadPrivacyPrefs(): PrivacyPrefs {
  if (!canAccessStorage()) return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<PrivacyPrefs>;
    return {
      allowLocalStorage: parsed.allowLocalStorage !== false,
      language: parsed.language === 'sw' ? 'sw' : 'en',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrivacyPrefs(prefs: PrivacyPrefs): void {
  if (!canAccessStorage()) return;
  try {
    if (!prefs.allowLocalStorage) {
      window.localStorage.removeItem(BOOKMARKS_KEY);
      window.localStorage.removeItem(SEVEN_DAYS_KEY);
    }
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-browsing write errors
  }
}

export function loadBookmarks(): BookmarkItem[] {
  if (!canAccessStorage()) return [];
  const prefs = loadPrivacyPrefs();
  if (!prefs.allowLocalStorage) return [];
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BookmarkItem =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.kind === 'string' &&
        typeof item.title === 'string'
    );
  } catch {
    return [];
  }
}

export function saveBookmarks(items: BookmarkItem[]): void {
  if (!canAccessStorage()) return;
  if (!loadPrivacyPrefs().allowLocalStorage) return;
  try {
    window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(items.slice(0, 200)));
  } catch {
    // Ignore storage write errors
  }
}

export function loadSevenDayProgress(): SevenDayProgress {
  if (!canAccessStorage()) return DEFAULT_SEVEN_DAYS;
  if (!loadPrivacyPrefs().allowLocalStorage) return DEFAULT_SEVEN_DAYS;
  try {
    const raw = window.localStorage.getItem(SEVEN_DAYS_KEY);
    if (!raw) return DEFAULT_SEVEN_DAYS;
    const parsed = JSON.parse(raw) as Partial<SevenDayProgress>;
    const completedDays = Array.isArray(parsed.completedDays)
      ? parsed.completedDays.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 7)
      : [];
    const notes: Record<number, string> = {};
    if (parsed.notes && typeof parsed.notes === 'object') {
      for (const [k, v] of Object.entries(parsed.notes)) {
        const day = Number(k);
        if (day >= 1 && day <= 7 && typeof v === 'string') {
          notes[day] = v.slice(0, 3000);
        }
      }
    }
    return { completedDays: Array.from(new Set(completedDays)).sort((a, b) => a - b), notes };
  } catch {
    return DEFAULT_SEVEN_DAYS;
  }
}

export function saveSevenDayProgress(progress: SevenDayProgress): void {
  if (!canAccessStorage()) return;
  if (!loadPrivacyPrefs().allowLocalStorage) return;
  try {
    window.localStorage.setItem(SEVEN_DAYS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage write errors
  }
}

export function clearAllLocalData(): void {
  if (!canAccessStorage()) return;
  try {
    window.localStorage.removeItem(BOOKMARKS_KEY);
    window.localStorage.removeItem(SEVEN_DAYS_KEY);
    window.localStorage.removeItem(PREFS_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function exportLocalDataAsJson(
  bookmarks: BookmarkItem[],
  progress: SevenDayProgress,
  prefs: PrivacyPrefs
): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    source: 'Vivina Reflections (device-local backup)',
    preferences: prefs,
    quietShelf: bookmarks,
    sevenDaysOfReflection: progress,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'vivina-reflections-my-device-data.json';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
