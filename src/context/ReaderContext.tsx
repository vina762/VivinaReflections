import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { ContentLanguage } from '../types';
import {
  clearAllLocalData,
  exportLocalDataAsJson,
  loadBookmarks,
  loadPrivacyPrefs,
  loadSevenDayProgress,
  saveBookmarks,
  savePrivacyPrefs,
  saveSevenDayProgress,
  type BookmarkItem,
  type BookmarkKind,
  type PrivacyPrefs,
  type SevenDayProgress,
} from '../utils/quietShelf';
import { getUiCopy, type UiCopy } from '../utils/i18n';

interface ReaderContextValue {
  bookmarks: BookmarkItem[];
  prefs: PrivacyPrefs;
  copy: UiCopy;
  sevenDays: SevenDayProgress;
  isBookmarked: (kind: BookmarkKind, id: string) => boolean;
  toggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => boolean;
  removeBookmark: (kind: BookmarkKind, id: string) => void;
  setAllowLocalStorage: (allow: boolean) => void;
  setLanguage: (language: ContentLanguage) => void;
  toggleDayComplete: (day: number) => void;
  setDayNote: (day: number, text: string) => void;
  exportMyData: () => void;
  clearMyData: () => void;
}

const ReaderContext = createContext<ReaderContextValue | null>(null);

export function ReaderProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<PrivacyPrefs>(() => loadPrivacyPrefs());
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => loadBookmarks());
  const [sevenDays, setSevenDays] = useState<SevenDayProgress>(() => loadSevenDayProgress());

  const isBookmarked = useCallback(
    (kind: BookmarkKind, id: string) => bookmarks.some((b) => b.kind === kind && b.id === id),
    [bookmarks]
  );

  const toggleBookmark = useCallback(
    (item: Omit<BookmarkItem, 'savedAt'>): boolean => {
      let added = false;
      setBookmarks((prev) => {
        const exists = prev.some((b) => b.kind === item.kind && b.id === item.id);
        const next = exists
          ? prev.filter((b) => !(b.kind === item.kind && b.id === item.id))
          : [{ ...item, savedAt: new Date().toISOString() }, ...prev];
        added = !exists;
        if (prefs.allowLocalStorage) {
          saveBookmarks(next);
        }
        return next;
      });
      return added;
    },
    [prefs.allowLocalStorage]
  );

  const removeBookmark = useCallback(
    (kind: BookmarkKind, id: string) => {
      setBookmarks((prev) => {
        const next = prev.filter((b) => !(b.kind === kind && b.id === id));
        if (prefs.allowLocalStorage) {
          saveBookmarks(next);
        }
        return next;
      });
    },
    [prefs.allowLocalStorage]
  );

  const setAllowLocalStorage = useCallback((allow: boolean) => {
    setPrefs((prev) => {
      const next: PrivacyPrefs = { ...prev, allowLocalStorage: allow };
      savePrivacyPrefs(next);
      return next;
    });
    if (!allow) {
      setBookmarks([]);
      setSevenDays({ completedDays: [], notes: {} });
    }
  }, []);

  const setLanguage = useCallback((language: ContentLanguage) => {
    setPrefs((prev) => {
      const next: PrivacyPrefs = { ...prev, language };
      savePrivacyPrefs(next);
      return next;
    });
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, []);

  const toggleDayComplete = useCallback(
    (day: number) => {
      setSevenDays((prev) => {
        const has = prev.completedDays.includes(day);
        const completedDays = has
          ? prev.completedDays.filter((d) => d !== day)
          : [...prev.completedDays, day].sort((a, b) => a - b);
        const next = { ...prev, completedDays };
        if (prefs.allowLocalStorage) {
          saveSevenDayProgress(next);
        }
        return next;
      });
    },
    [prefs.allowLocalStorage]
  );

  const setDayNote = useCallback(
    (day: number, text: string) => {
      setSevenDays((prev) => {
        const next: SevenDayProgress = {
          ...prev,
          notes: { ...prev.notes, [day]: text.slice(0, 3000) },
        };
        if (prefs.allowLocalStorage) {
          saveSevenDayProgress(next);
        }
        return next;
      });
    },
    [prefs.allowLocalStorage]
  );

  const exportMyData = useCallback(() => {
    exportLocalDataAsJson(bookmarks, sevenDays, prefs);
  }, [bookmarks, sevenDays, prefs]);

  const clearMyData = useCallback(() => {
    clearAllLocalData();
    setBookmarks([]);
    setSevenDays({ completedDays: [], notes: {} });
    setPrefs({ allowLocalStorage: true, language: 'en' });
    if (typeof document !== 'undefined') {
      document.documentElement.lang = 'en';
    }
  }, []);

  const copy = useMemo(() => getUiCopy(prefs.language), [prefs.language]);

  const value = useMemo<ReaderContextValue>(
    () => ({
      bookmarks,
      prefs,
      copy,
      sevenDays,
      isBookmarked,
      toggleBookmark,
      removeBookmark,
      setAllowLocalStorage,
      setLanguage,
      toggleDayComplete,
      setDayNote,
      exportMyData,
      clearMyData,
    }),
    [
      bookmarks,
      prefs,
      copy,
      sevenDays,
      isBookmarked,
      toggleBookmark,
      removeBookmark,
      setAllowLocalStorage,
      setLanguage,
      toggleDayComplete,
      setDayNote,
      exportMyData,
      clearMyData,
    ]
  );

  return <ReaderContext.Provider value={value}>{children}</ReaderContext.Provider>;
}

export function useReader(): ReaderContextValue {
  const ctx = useContext(ReaderContext);
  if (!ctx) {
    throw new Error('useReader must be used inside ReaderProvider');
  }
  return ctx;
}
