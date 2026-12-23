import { Bookmark } from 'lucide-react';
import { useReader } from '../context/ReaderContext';
import type { BookmarkItem } from '../utils/quietShelf';

interface BookmarkButtonProps {
  item: Omit<BookmarkItem, 'savedAt'>;
  compact?: boolean;
  className?: string;
}

export function BookmarkButton({ item, compact = false, className = '' }: BookmarkButtonProps) {
  const { isBookmarked, toggleBookmark, copy } = useReader();
  const saved = isBookmarked(item.kind, item.id);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        toggleBookmark(item);
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${item.title} from My Quiet Shelf` : `Save ${item.title} to My Quiet Shelf`}
      className={`no-print inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
        compact
          ? `h-8 px-2.5 rounded-full text-xs border ${
              saved
                ? 'bg-[#1F4020] text-white border-[#1F4020]'
                : 'bg-[#FAF6EE] text-[#4A423A] border-[#C9AF7A]/70 hover:bg-white hover:text-[#1F4020]'
            }`
          : `h-9 px-3.5 rounded-full text-xs font-medium border ${
              saved
                ? 'bg-[#1F4020] text-white border-[#1F4020]'
                : 'bg-[#FAF6EE] text-[#2B2621] border-[#C9AF7A]/70 hover:bg-white hover:text-[#1F4020]'
            }`
      } ${className}`}
    >
      <Bookmark
        className="w-3.5 h-3.5 shrink-0"
        fill={saved ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
      <span>{saved ? copy.shelf.saved : copy.shelf.save}</span>
    </button>
  );
}
