import { ArrowLeft } from 'lucide-react';
import type { NavigateOptions, PageId } from '../types';

interface NotFoundPageProps {
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

export function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  return (
    <div className="max-w-2xl mx-auto px-6 py-24 lg:py-32 text-center">
      <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold">Page not found</p>
      <h1 className="mt-3 font-serif text-4xl sm:text-5xl text-[#1F4020]">
        This page could not be found.
      </h1>
      <p className="mt-4 text-[16px] leading-relaxed text-[#4A423A]">
        The link you followed may have moved or is no longer available. Return home or explore our
        eight starting pathways.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2 h-11 px-7 rounded-full bg-[#566B50] hover:bg-[#43553D] text-white text-sm font-medium transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Return to Home</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('start-here')}
          className="text-sm text-[#1F4020] hover:text-[#566B50] border-b border-[#C59B42] pb-1 cursor-pointer"
        >
          Visit Start Here
        </button>
      </div>
    </div>
  );
}
