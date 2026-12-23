import { ArrowRight } from 'lucide-react';
import type { NavigateOptions, PageId } from '../types';
import { CENTRAL_MESSAGE, IMAGES } from '../data/content';
import { ResilientImage } from '../components/ResilientImage';

interface AboutPageProps {
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

const VALUES = [
  {
    number: '01',
    title: 'Honesty without harshness',
    text: 'We speak plainly about grief, disappointment, regret, and difficult truths—without pretending pain disappears overnight or shaming people for feeling tired.',
  },
  {
    number: '02',
    title: 'Emotional safety and dignity',
    text: 'Every essay, episode, and prompt is written with respect for mature, thinking adults navigating real responsibilities and complex relationships.',
  },
  {
    number: '03',
    title: 'Practical gentleness',
    text: 'Reflection should meet ordinary mornings. Alongside comfort, we aim to offer clear questions and realistic steps that help people move forward steadily.',
  },
  {
    number: '04',
    title: 'Integrity and transparency',
    text: 'We distinguish reflective writing from clinical counselling or emergency care, and we refuse to publish unverified support numbers, invented biographies, or fabricated testimonials.',
  },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <header className="grid lg:grid-cols-[1.15fr_0.85fr] gap-12 items-center pb-16 border-b border-[#554B43]/15">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#876E44] mb-3">About</p>
          <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#362F2A]">
            {CENTRAL_MESSAGE}
          </h1>
          <p className="mt-6 text-[16px] leading-[1.85] text-[#554B43] max-w-2xl">
            Vivina Reflections was created as a calm digital sanctuary for people passing through
            unexpected turns—seasons of loss, shifting relationships, quiet regret, hard choices,
            and the slow work of starting again. Rather than loud motivation or clinical jargon, it
            gathers thoughtful reading, listening, watching, and journaling tools in one steady
            place.
          </p>
        </div>

        <div className="aspect-[4/3] overflow-hidden bg-[#E8E0D2] border border-[#554B43]/12">
          <ResilientImage
            src={IMAGES.relationships}
            alt="Two mature adults sharing a quiet honest conversation over tea on a shaded veranda"
            fallbackTitle="Vivina Reflections"
          />
        </div>
      </header>

      {/* Core Values */}
      <section className="py-16 border-b border-[#554B43]/15">
        <div className="max-w-2xl mb-12">
          <p className="text-xs tracking-[0.18em] uppercase text-[#876E44] mb-3">
            Guiding Values
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#362F2A]">
            What shapes everything published here.
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-x-12 gap-y-10">
          {VALUES.map((val) => (
            <div key={val.number} className="border-t border-[#554B43]/15 pt-6">
              <span className="text-xs tabular-nums tracking-[0.16em] text-[#876E44]">
                {val.number}
              </span>
              <h3 className="mt-2 font-serif text-2xl sm:text-[26px] text-[#362F2A]">
                {val.title}
              </h3>
              <p className="mt-3 text-[15px] leading-[1.8] text-[#554B43]">{val.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Scope note — honest boundary */}
      <section className="py-16 max-w-3xl">
        <h2 className="font-serif text-3xl text-[#362F2A]">What this platform is—and is not</h2>
        <p className="mt-4 text-[16px] leading-[1.85] text-[#554B43]">
          Vivina Reflections is a place for reflective essays, storytelling, audio companions, and
          self-reflection journals. It is not a medical, psychiatric, clinical counselling, or
          emergency service, and it does not claim to diagnose, treat, or cure mental health
          conditions. When life calls for direct professional or emergency support, we encourage
          visitors to use verified local services and trusted people in their community.
        </p>

        <div className="mt-9 flex flex-wrap items-center gap-6">
          <button
            type="button"
            onClick={() => onNavigate('start-here')}
            className="inline-flex items-center gap-2 h-11 px-6 bg-[#596B55] hover:bg-[#465543] text-white text-sm tracking-wide transition-colors cursor-pointer"
          >
            <span>Explore Start Here</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="text-sm text-[#596B55] hover:text-[#362F2A] border-b border-[#596B55]/40 pb-1 cursor-pointer"
          >
            Get in touch
          </button>
        </div>

        <nav
          aria-label="Trust and legal pages"
          className="mt-10 pt-6 border-t border-[#554B43]/15 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#554B43]"
        >
          <button
            type="button"
            onClick={() => onNavigate('disclaimer')}
            className="hover:text-[#1F4020] hover:underline cursor-pointer"
          >
            Non-Clinical Disclaimer
          </button>
          <button
            type="button"
            onClick={() => onNavigate('privacy')}
            className="hover:text-[#1F4020] hover:underline cursor-pointer"
          >
            Privacy Policy &amp; Data Controls
          </button>
          <button
            type="button"
            onClick={() => onNavigate('terms')}
            className="hover:text-[#1F4020] hover:underline cursor-pointer"
          >
            Terms of Use
          </button>
          <button
            type="button"
            onClick={() => onNavigate('affiliate-disclosure')}
            className="hover:text-[#1F4020] hover:underline cursor-pointer"
          >
            Affiliate Disclosure
          </button>
        </nav>
      </section>
    </div>
  );
}
