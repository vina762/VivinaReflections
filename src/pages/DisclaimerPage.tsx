import { AlertCircle, ArrowRight, HeartHandshake } from 'lucide-react';
import type { NavigateOptions, PageId } from '../types';

interface DisclaimerPageProps {
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

export function DisclaimerPage({ onNavigate }: DisclaimerPageProps) {
  return (
    <div className="max-w-4xl mx-auto px-6 lg:px-10 py-14 lg:py-20 space-y-10">
      <header className="pb-10 border-b border-[#E6DDC9]">
        <p className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-3">
          <HeartHandshake className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
          <span>Non-Clinical &amp; Emergency Disclaimer</span>
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#1F4020]">
          Clear boundaries for your safety and trust.
        </h1>
        <p className="mt-4 text-[16px] leading-[1.8] text-[#4A423A]">
          Vivina Reflections is a reflective reading, listening, watching, and journaling space. It
          is <strong>not</strong> a medical, psychiatric, clinical counselling, psychotherapy, or
          emergency crisis service.
        </p>
        <p className="mt-3 text-xs text-[#6B6256]">Last updated: December 2026</p>
      </header>

      {/* Emergency notice — intentionally free of ads or journal promotions */}
      <section
        aria-labelledby="emergency-guidance-heading"
        className="rounded-2xl border border-[#8B3A2B]/35 bg-[#FDF5F3] p-6 sm:p-8 space-y-4"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#8B3A2B] shrink-0 mt-1" aria-hidden="true" />
          <div>
            <h2
              id="emergency-guidance-heading"
              className="font-serif text-2xl sm:text-3xl text-[#5F251B]"
            >
              If you are in immediate danger or crisis
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4A423A]">
              Please do not rely on articles, reflection prompts, audio episodes, or our Contact
              form during an emergency. Contact your local emergency services, go to the nearest
              hospital emergency department, or reach out to a trusted person near you right away.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('support')}
              className="mt-4 inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#8B3A2B] hover:bg-[#722E21] text-white text-xs font-medium tracking-wide transition-colors cursor-pointer"
            >
              <span>View verified support directory</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <div className="space-y-9 text-[15px] leading-[1.85] text-[#4A423A]">
        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">1. No diagnosis, treatment, or cure claims</h2>
          <p>
            Nothing on Vivina Reflections—including essays, practical closing sections, Reflection
            Compass pathways, Seven Days of Reflection, audio episodes, videos, or printable
            worksheets—is intended to diagnose, treat, cure, or prevent any mental health or medical
            condition. Our content should never replace qualified care from a doctor, psychiatrist,
            clinical psychologist, or licensed counsellor.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">2. No invented qualifications or testimonials</h2>
          <p>
            Vivina Reflections does not claim medical, psychiatric, or clinical licensing where none
            exists. We do not publish invented founder biographies, fabricated qualifications, or
            made-up reader testimonials. Every piece of reflective content is shared honestly as
            thoughtful encouragement, not professional clinical authority.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">3. Reflection is personal—go at your own pace</h2>
          <p>
            Self-reflection can sometimes bring up heavy memories or difficult feelings. You are
            always free to pause, close a page, skip a prompt, or seek support from a qualified
            professional or trusted person in your community. Do not force yourself through any
            exercise that feels overwhelming or unsafe.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">4. Verification standards for support listings</h2>
          <p>
            We never invent support organisations, telephone numbers, WhatsApp lines, or email
            addresses. Only entries with a documented verification source, a last-verified date, and
            a current next-review date may appear publicly in our support directory. Expired entries
            are automatically flagged for review and removed from public view until re-checked.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-3xl text-[#1F4020]">5. Protecting sensitive reflections</h2>
          <p>
            Because Vivina Reflections is not a confidential clinical service, we ask visitors not
            to send sensitive medical records, psychiatric details, or emergency messages through
            our Contact form. Notes written inside Seven Days of Reflection remain strictly in your
            browser and are never transmitted to any server.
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
          onClick={() => onNavigate('affiliate-disclosure')}
          className="text-[#1F4020] hover:underline cursor-pointer"
        >
          Affiliate Disclosure
        </button>
        <button
          type="button"
          onClick={() => onNavigate('about')}
          className="text-[#1F4020] hover:underline cursor-pointer"
        >
          About Vivina Reflections
        </button>
      </nav>
    </div>
  );
}
