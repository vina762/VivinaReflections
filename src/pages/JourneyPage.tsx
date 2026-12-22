import { ArrowRight, Download } from 'lucide-react';
import type { NavigateOptions, PageId } from '../types';
import { JOURNALS } from '../data/content';
import { ResilientImage } from '../components/ResilientImage';

interface JourneyPageProps {
  onGetJournal: () => void;
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

export function JourneyPage({ onGetJournal, onNavigate }: JourneyPageProps) {
  const freeJournal = JOURNALS.find((j) => j.id === 'jrn-free-self-reflection')!;
  const upcomingEditions = JOURNALS.filter((j) => j.tier === 'upcoming_paid');
  const freeExercises = JOURNALS.find((j) => j.id === 'jrn-free-exercises')!;
  const guidedAudio = JOURNALS.find((j) => j.id === 'jrn-guided-audio')!;

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <header className="max-w-3xl pb-12 border-b border-[#554B43]/15">
        <p className="text-xs tracking-[0.18em] uppercase text-[#876E44] mb-3">Your Journey</p>
        <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#362F2A]">
          Journals, quiet exercises, and guided companions.
        </h1>
        <p className="mt-5 text-[16px] leading-[1.8] text-[#554B43]">
          Everything below clearly distinguishes what is free right now from future editions that
          will be offered later. No payment processing or booking is active during launch.
        </p>
      </header>

      {/* 1. Free Self-Reflection Journal */}
      <section className="py-16 border-b border-[#554B43]/15 grid lg:grid-cols-[0.75fr_1.25fr] gap-12 items-center">
        <div className="max-w-sm mx-auto lg:mx-0 w-full aspect-[3/4] overflow-hidden bg-[#E8E0D2] border border-[#554B43]/12">
          <ResilientImage
            src={freeJournal.imageUrl}
            alt={freeJournal.title}
            fallbackTitle={freeJournal.title}
          />
        </div>

        <div>
          <p className="text-xs tracking-[0.16em] uppercase text-[#596B55] font-bold">
            Free Now · Downloadable Companion
          </p>
          <h2 className="mt-3 font-serif text-3xl sm:text-4xl text-[#362F2A]">
            {freeJournal.title}
          </h2>
          <p className="mt-4 text-[16px] leading-[1.8] text-[#554B43] max-w-xl">
            {freeJournal.description}
          </p>

          {freeJournal.prompts && (
            <div className="mt-7 bg-[#FAF7F2] border border-[#554B43]/12 p-6 space-y-3">
              <p className="text-xs tracking-[0.14em] uppercase text-[#876E44]">
                Sample prompts inside
              </p>
              <ul className="space-y-2.5 text-sm leading-relaxed text-[#362F2A]">
                {freeJournal.prompts.map((prompt, idx) => (
                  <li key={idx} className="flex gap-3">
                    <span className="text-[#A68A5B] tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{prompt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8">
            <button
              type="button"
              onClick={onGetJournal}
              className="inline-flex items-center gap-2.5 h-12 px-7 bg-[#596B55] hover:bg-[#465543] text-white text-sm tracking-wide transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download Free Self-Reflection Journal</span>
            </button>
            <p className="mt-2.5 text-xs text-[#554B43]/80">
              Format: {freeJournal.formatLabel} · No account or payment required.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Free Reflection Exercises & Guided Audio Journeys */}
      <section className="py-16 border-b border-[#554B43]/15 grid lg:grid-cols-2 gap-12">
        <div className="bg-white border border-[#554B43]/15 p-8 sm:p-10">
          <p className="text-xs tracking-[0.16em] uppercase text-[#596B55] font-bold">
            Free Now · Practice Here
          </p>
          <h2 className="mt-3 font-serif text-3xl text-[#362F2A]">{freeExercises.title}</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#554B43]">
            {freeExercises.description}
          </p>
          <div className="mt-6 space-y-5 divide-y divide-[#554B43]/10">
            {freeExercises.prompts?.map((exercise, i) => (
              <p key={i} className="pt-5 first:pt-0 text-[15px] leading-[1.75] text-[#362F2A]">
                {exercise}
              </p>
            ))}
          </div>
        </div>

        <div className="bg-[#FAF7F2] border border-[#554B43]/15 p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#596B55] font-bold">
              Free Now · Audio Companion
            </p>
            <h2 className="mt-3 font-serif text-3xl text-[#362F2A]">{guidedAudio.title}</h2>
            <p className="mt-4 text-[15px] leading-[1.75] text-[#554B43]">
              {guidedAudio.description}
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-[#362F2A]">
              <li>· Whispers to the Wounded</li>
              <li>· Letters Never Sent</li>
              <li>· Quiet Truths</li>
              <li>· Grace for Today</li>
            </ul>
          </div>
          <div className="mt-8">
            <button
              type="button"
              onClick={() => onNavigate('listen')}
              className="inline-flex items-center gap-2 text-sm text-[#596B55] hover:text-[#362F2A] border-b border-[#596B55]/40 pb-1 cursor-pointer"
            >
              <span>Open the Listen library</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 3. Upcoming Editions (clearly separated from free resources, no prices or checkout) */}
      <section className="py-16">
        <div className="max-w-2xl mb-12">
          <p className="text-xs tracking-[0.18em] uppercase text-[#876E44] mb-3">
            Future Editions · Offered Later
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#362F2A]">
            Workbooks &amp; journals in preparation.
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#554B43]">
            These editions are listed here so visitors know what is coming. They are not yet open
            for purchase, and no prices or payment links are displayed during this phase.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {upcomingEditions.map((item) => (
            <article key={item.id} className="bg-white border border-[#554B43]/15 p-8 flex flex-col justify-between">
              <div>
                <p className="text-xs tracking-wide text-[#876E44]">
                  {item.availabilityLabel}
                </p>
                <h3 className="mt-2 font-serif text-2xl sm:text-[26px] text-[#362F2A]">
                  {item.title}
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[#554B43]">
                  {item.description}
                </p>
              </div>
              <p className="mt-6 pt-4 border-t border-[#554B43]/10 text-xs text-[#554B43]/80">
                {item.formatLabel}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
