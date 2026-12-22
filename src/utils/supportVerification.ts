import type { SupportEntry, SupportPublicationStatus } from '../types';

export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const DEFAULT_REVIEW_INTERVAL_MONTHS = 6;
export const REVIEW_DUE_SOON_DAYS = 30;

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidIsoDate(value: string | undefined | null): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!ISO_DATE_RE.test(trimmed)) return false;
  const [y, m, d] = trimmed.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function addMonthsIso(baseDate: string | undefined, months: number): string {
  const seed = isValidIsoDate(baseDate) ? (baseDate as string).trim() : getTodayIsoDate();
  const [y, m, d] = seed.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCMonth(dt.getUTCMonth() + months);
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function daysUntilIsoDate(targetDate: string, today: string = getTodayIsoDate()): number | null {
  if (!isValidIsoDate(targetDate) || !isValidIsoDate(today)) return null;
  const [ty, tm, td] = targetDate.trim().split('-').map(Number);
  const [ny, nm, nd] = today.trim().split('-').map(Number);
  const targetMs = Date.UTC(ty, tm - 1, td);
  const todayMs = Date.UTC(ny, nm - 1, nd);
  return Math.round((targetMs - todayMs) / (1000 * 60 * 60 * 24));
}

export function isVerificationExpired(
  entry: Pick<SupportEntry, 'nextReviewDate' | 'verified' | 'publicationStatus'>,
  today: string = getTodayIsoDate()
): boolean {
  const hasReviewDate = isValidIsoDate(entry.nextReviewDate);
  if (hasReviewDate) {
    return entry.nextReviewDate.trim() < today;
  }
  // Verified or published entries without a valid next review date must be reviewed before display
  return entry.verified === true || entry.publicationStatus === 'published';
}

export function isReviewDueSoon(
  entry: Pick<SupportEntry, 'nextReviewDate'>,
  withinDays: number = REVIEW_DUE_SOON_DAYS,
  today: string = getTodayIsoDate()
): boolean {
  const diff = daysUntilIsoDate(entry.nextReviewDate, today);
  return diff !== null && diff >= 0 && diff <= withinDays;
}

export function isPubliclyCurrentSupportEntry(
  entry: Pick<SupportEntry, 'verified' | 'publicationStatus' | 'lastVerifiedDate' | 'nextReviewDate'>,
  today: string = getTodayIsoDate()
): boolean {
  if (entry.verified !== true) return false;
  if (entry.publicationStatus !== 'published') return false;
  if (!isValidIsoDate(entry.lastVerifiedDate)) return false;
  if (!isValidIsoDate(entry.nextReviewDate)) return false;
  return entry.nextReviewDate.trim() >= today;
}

export type SupportEffectiveStatus =
  | 'published_current'
  | 'published_due_soon'
  | 'expired_review_required'
  | 'needs_review'
  | 'draft'
  | 'archived';

export function getSupportEffectiveStatus(
  entry: Pick<SupportEntry, 'verified' | 'publicationStatus' | 'lastVerifiedDate' | 'nextReviewDate'>,
  today: string = getTodayIsoDate()
): SupportEffectiveStatus {
  if (entry.publicationStatus === 'archived') return 'archived';
  if (entry.publicationStatus === 'needs_review') return 'needs_review';
  if (
    (entry.verified || entry.publicationStatus === 'published') &&
    isVerificationExpired(entry, today)
  ) {
    return 'expired_review_required';
  }
  if (isPubliclyCurrentSupportEntry(entry, today)) {
    return isReviewDueSoon(entry, REVIEW_DUE_SOON_DAYS, today)
      ? 'published_due_soon'
      : 'published_current';
  }
  return 'draft';
}

export function formatPublicationStatusLabel(status: SupportPublicationStatus): string {
  switch (status) {
    case 'published':
      return 'Published';
    case 'needs_review':
      return 'Needs review';
    case 'archived':
      return 'Archived';
    default:
      return 'Draft';
  }
}

export function formatTollFreeLabel(tollFree: boolean | null): string {
  if (tollFree === true) return 'Toll-free (verified)';
  if (tollFree === false) return 'Standard charges may apply';
  return 'Not confirmed';
}

export function needsAdminAttention(
  entry: Pick<SupportEntry, 'verified' | 'publicationStatus' | 'lastVerifiedDate' | 'nextReviewDate'>,
  today: string = getTodayIsoDate()
): boolean {
  const status = getSupportEffectiveStatus(entry, today);
  return status === 'expired_review_required' || status === 'needs_review';
}
