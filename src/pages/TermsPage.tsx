import { FileText } from 'lucide-react';
import type { NavigateOptions, PageId } from '../types';

interface TermsPageProps {
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

export function TermsPage({ onNavigate }: TermsPageProps) {
  return (
    <div className="max-w-4xl mx-auto px-6 lg:px-10 py-14 lg:py-20 space-y-10">
      <header className="pb-10 border-b border-[#E6DDC9]">
        <p className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-3">
          <FileText className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
          <span>Terms of Use</span>
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#1F4020]">
          Respectful, plain-language terms.
        </h1>
        <p className="mt-4 text-[16px] leading-[1.8] text-[#4A423A]">
          By reading, listening, watching, or downloading resources from Vivina Reflections, you
          agree to these simple terms. If you disagree with any part of them, please feel free not
          to use the site.
        </p>
        <p className="mt-3 text-xs text-[#6B6256]">Last updated: December 2026</p>
      </header>

      <div className="space-y-9 text-[15px] leading-[1.85] text-[#4A423A]">
        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">1. Purpose of this site</h2>
          <p>
            Vivina Reflections provides reflective essays, audio notes, video reflections, guided
            prompts, and downloadable worksheets for personal reflection and encouragement. It is
            not a medical, psychiatric, clinical counselling, therapy, legal, or emergency service,
            and reading or contacting the site does not create a professional-client or
            therapist-patient relationship.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">2. Personal use of content and worksheets</h2>
          <p>
            Unless otherwise credited, articles, audio recordings, transcripts, journals, and
            companion worksheets published on Vivina Reflections are provided for your personal,
            non-commercial reading and printing. You may download and print free worksheets for your
            own use. Please do not republish, resell, claim authorship of, or redistribute them
            commercially without written permission.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">3. Support directory &amp; external links</h2>
          <p>
            Our support directory only publishes entries that carry verified source details and
            current review dates, and automatically flags expired listings for review. Even so,
            independent organisations can change hours, eligibility, phone numbers, or availability
            without notice. Please confirm details directly with the organisation where possible,
            and rely on local emergency services in urgent situations.
          </p>
          <p>
            Links to external websites, books, audio platforms, or embedded YouTube videos are
            offered for convenience. Vivina Reflections does not control and is not responsible for
            the content, availability, or privacy practices of third-party services.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">4. Fair use of forms and site security</h2>
          <p>
            When submitting an enquiry, newsletter sign-up, or privacy request, please provide
            accurate contact details and do not submit spam, abusive messages, automated requests,
            or someone else&apos;s personal information without permission. Do not attempt to bypass
            security rules or access restricted administrator areas.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">5. Honest presentation &amp; no guarantees</h2>
          <p>
            We aim to publish thoughtful, honest, and clearly attributed content without fabricated
            testimonials or invented qualifications. Individual experiences differ widely, and
            Vivina Reflections cannot guarantee specific personal, emotional, or practical outcomes
            from any article, exercise, audio note, or worksheet.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">6. Updates to these terms</h2>
          <p>
            As Vivina Reflections grows—for example, adding Kiswahili editions, new audio series,
            or clearly labelled paid journals—we may update these terms to stay accurate. The date at
            the top of this page reflects the most recent revision.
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
          onClick={() => onNavigate('disclaimer')}
          className="text-[#1F4020] hover:underline cursor-pointer"
        >
          Non-Clinical Disclaimer
        </button>
        <button
          type="button"
          onClick={() => onNavigate('affiliate-disclosure')}
          className="text-[#1F4020] hover:underline cursor-pointer"
        >
          Affiliate Disclosure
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
