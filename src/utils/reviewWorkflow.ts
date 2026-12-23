import type { ContentStatus } from '../types';

export interface StatusMeta {
  label: string;
  shortLabel: string;
  badgeClass: string;
}

export function getContentStatusMeta(status: ContentStatus): StatusMeta {
  switch (status) {
    case 'published':
      return {
        label: 'Published (public)',
        shortLabel: 'Published',
        badgeClass: 'bg-[#EBF2E8] text-[#1F4020] border-[#566B50]/35',
      };
    case 'in_review':
      return {
        label: 'In review (pending approval)',
        shortLabel: 'In review',
        badgeClass: 'bg-[#FCF5E5] text-[#7D5D1E] border-[#C59B42]/50',
      };
    case 'archived':
      return {
        label: 'Archived (hidden)',
        shortLabel: 'Archived',
        badgeClass: 'bg-[#EFECE6] text-[#4A423A] border-[#C9BFA9]',
      };
    default:
      return {
        label: 'Draft (private)',
        shortLabel: 'Draft',
        badgeClass: 'bg-[#F7F2E7] text-[#554B43] border-[#C9AF7A]/50',
      };
  }
}

export type ContentStatusFilter = 'all' | ContentStatus;

export function matchesStatusFilter(status: ContentStatus, filter: ContentStatusFilter): boolean {
  if (filter === 'all') return true;
  return status === filter;
}

export function countByStatus(items: { status: ContentStatus }[]): Record<ContentStatus, number> {
  return items.reduce(
    (acc, item) => {
      acc[item.status] = (acc[item.status] || 0) + 1;
      return acc;
    },
    { draft: 0, in_review: 0, published: 0, archived: 0 }
  );
}
