import { Scale, ShieldCheck } from 'lucide-react';
import type { NavigateOptions, PageId } from '../types';

interface AffiliateDisclosurePageProps {
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

export function AffiliateDisclosurePage({ onNavigate }: AffiliateDisclosurePageProps) {
  return (
    <div className="max-w-4xl mx-auto px-6 lg:px-10 py-14 lg:py-20 space-y-10">
      <header className="pb-10 border-b border-[#E6DDC9]">
        <p className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-3">
          <Scale className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
          <span>Affiliate &amp; Commercial Disclosure</span>
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#1F4020]">
          Honest transparency about recommendations and revenue.
        </h1>
        <p className="mt-4 text-[16px] leading-[1.8] text-[#4A423A]">
          Trust matters deeply on a platform about honest reflection. This page explains how Vivina
          Reflections handles commercial relationships, affiliate links, and paid resources—now and
          in the future.
        </p>
        <p className="mt-3 text-xs text-[#6B6256]">Last updated: December 2026</p>
      </header>

      <section className="rounded-2xl bg-[#F3EDE0] border border-[#C9AF7A]/70 p-6 sm:p-8 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#1F4020] shrink-0 mt-1" aria-hidden="true" />
        <div className="space-y-1.5">
          <h2 className="font-serif text-2xl text-[#1F4020]">Current status: No active ads or affiliate links</h2>
          <p className="text-sm leading-relaxed text-[#4A423A]">
            At present, Vivina Reflections carries no third-party display advertising, no sponsored
            placements, and no active affiliate commission links on its articles, audio library,
            videos, Reflection Compass, or support directory.
          </p>
        </div>
      </section>

      <div className="space-y-9 text-[15px] leading-[1.85] text-[#4A423A]">
        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">1. Zero advertising beside crisis or support listings</h2>
          <p>
            Advertisements, affiliate links, commercial product recommendations, and promotional
            banners are <strong>strictly prohibited</strong> on our Find Support directory and
            beside emergency guidance. Anyone looking for help should see verified support options
            without commercial distraction or pressure.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">2. Future affiliate links will be clearly labelled</h2>
          <p>
            If Vivina Reflections later introduces affiliate links—for example, recommending a
            thoughtful book or journaling tool—we will:
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Clearly label every link as an affiliate link right next to the recommendation.</li>
            <li>Explain plainly that Vivina Reflections may earn a small commission at no extra cost to you.</li>
            <li>Recommend resources solely when they genuinely align with our reflective values, never simply because a commission exists.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">3. Free resources vs. future paid editions</h2>
          <p>
            Core reading, audio, video, the Reflection Compass, Seven Days of Reflection, printable
            reflection exercises, and the starter Free Self-Reflection Journal remain free without
            registration. Any future paid journals, workbooks, or courses will be clearly marked
            with transparent availability and pricing before you choose to purchase.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">4. Independent editorial judgement</h2>
          <p>
            Any future sponsorship or commercial partnership will be disclosed openly and kept
            separate from editorial essays and support verification. Vivina Reflections does not
            accept payment to list unverified support organisations or influence what appears in our
            support directory.
          </p>
        </section>
      </div>

      <nav
        aria-label="Related legal and trust pages"
        className="pt-8 border-t border-[#E6DDC9] flex flex-wrap gap-x-6 gap-y-2 text-sm"
      >
        <button
          type="button"
          onClick={() => onNavigate('privacy')}
          className="text-[#1F4020] hover:underline cursor-pointer"
        >
          Privacy Policy &amp; Data Controls
        </button>
        <button
          type="button"
          onClick={() => onNavigate('terms')}
          className="text-[#1F4020] hover:underline cursor-pointer"
        >
          Terms of Use
        </button>
        <button
          type="button"
          onClick={() => onNavigate('disclaimer')}
          className="text-[#1F4020] hover:underline cursor-pointer"
        >
          Non-Clinical Disclaimer
        </button>
        <button
          type="button"
          onClick={() => onNavigate('contact')}
          className="text-[#1F4020] hover:underline cursor-pointer"
        >
          Contact
        </button>
      </nav>
    </div>
  );
}
