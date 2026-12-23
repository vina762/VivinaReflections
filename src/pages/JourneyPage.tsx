import { ArrowRight, Calendar, Download, Printer } from 'lucide-react';
import type { JournalItem, NavigateOptions, PageId, ReflectionExercise } from '../types';
import { JOURNALS } from '../data/content';
import { COMPANION_WORKSHEETS } from '../data/worksheets';
import { ResilientImage } from '../components/ResilientImage';
import { BookmarkButton } from '../components/BookmarkButton';
import { safeHttpsUrl } from '../utils/url';
import { downloadCompanionWorksheet, downloadPrintableExerciseSheet } from '../utils/worksheets';

interface JourneyPageProps {
  journals?: JournalItem[];
  exercises?: ReflectionExercise[];
  onGetJournal: () => void;
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

export function JourneyPage({
  journals = [],
  exercises = [],
  onGetJournal,
  onNavigate,
}: JourneyPageProps) {
  const activeJournals = journals.length > 0 ? journals : JOURNALS;
  const freeJournal =
    activeJournals.find((j) => j.tier === 'free') ||
    JOURNALS.find((j) => j.id === 'jrn-free-self-reflection')!;
  const upcomingEditions = activeJournals.filter((j) => j.tier === 'upcoming_paid');
  const freeExercises =
    activeJournals.find((j) => j.tier === 'free_exercise') ||
    JOURNALS.find((j) => j.id === 'jrn-free-exercises')!;
  const guidedAudio =
    activeJournals.find((j) => j.tier === 'free_audio') ||
    JOURNALS.find((j) => j.id === 'jrn-guided-audio')!;
  const freeJournalDownloadUrl = safeHttpsUrl(freeJournal.downloadUrl);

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

          {freeJournal.prompts && freeJournal.prompts.length > 0 && (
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
            {freeJournalDownloadUrl ? (
              <a
                href={freeJournalDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 h-12 px-7 bg-[#596B55] hover:bg-[#465543] text-white text-sm tracking-wide transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Free Self-Reflection Journal</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={onGetJournal}
                className="inline-flex items-center gap-2.5 h-12 px-7 bg-[#596B55] hover:bg-[#465543] text-white text-sm tracking-wide transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Free Self-Reflection Journal</span>
              </button>
            )}
            <p className="mt-2.5 text-xs text-[#554B43]/80">
              Format: {freeJournal.formatLabel} · No account or payment required.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Free Reflection Exercises & Guided Audio Journeys */}
      <section className="py-16 border-b border-[#554B43]/15 grid lg:grid-cols-2 gap-12">
        <div className="bg-white border border-[#554B43]/15 p-8 sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs tracking-[0.16em] uppercase text-[#596B55] font-bold">
                Free Now · Practice Here
              </p>
              <h2 className="mt-3 font-serif text-3xl text-[#362F2A]">{freeExercises.title}</h2>
            </div>
            <div className="no-print flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[#C9AF7A]/70 bg-[#FAF6EE] hover:bg-white text-xs text-[#2B2621] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print page</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadPrintableExerciseSheet(
                    freeExercises.title,
                    freeExercises.description,
                    exercises.length > 0
                      ? exercises.map((ex) => `${ex.title}: ${ex.prompt}`)
                      : freeExercises.prompts || []
                  )
                }
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download printable sheet</span>
              </button>
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#554B43]">
            {freeExercises.description}
          </p>
          <div className="mt-6 space-y-5 divide-y divide-[#554B43]/10">
            {exercises.length > 0
              ? exercises.map((ex) => (
                  <div key={ex.id} className="pt-5 first:pt-0 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs uppercase tracking-wider text-[#876E44]">
                          {ex.category || 'Reflection'} · ~{ex.estimatedMinutes} min
                        </p>
                        <h3 className="font-serif text-xl text-[#362F2A]">{ex.title}</h3>
                      </div>
                      <BookmarkButton
                        compact
                        item={{
                          id: ex.id,
                          kind: 'exercise',
                          title: ex.title,
                          subtitle: `${ex.category || 'Reflection'} · ~${ex.estimatedMinutes} min`,
                          summary: ex.prompt,
                        }}
                      />
                    </div>
                    <p className="text-[15px] leading-[1.75] text-[#362F2A]">{ex.prompt}</p>
                    {ex.guidance && (
                      <p className="text-xs leading-relaxed text-[#554B43]">{ex.guidance}</p>
                    )}
                  </div>
                ))
              : freeExercises.prompts?.map((exercise, i) => (
                  <p key={i} className="pt-5 first:pt-0 text-[15px] leading-[1.75] text-[#362F2A]">
                    {exercise}
                  </p>
                ))}
          </div>
        </div>

        <div className="space-y-8">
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

          <div className="bg-[#1F4020] text-[#FBF7EE] rounded-2xl p-8 sm:p-9 space-y-4">
            <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#DDB155] font-bold">
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>Seven Days of Reflection</span>
            </p>
            <h2 className="font-serif text-3xl leading-snug text-white">
              Take one calm week at your own pace.
            </h2>
            <p className="text-sm leading-relaxed text-[#EAE5D8]">
              Seven short daily prompts with private device-only notes, linked articles, audio,
              videos, and a downloadable full workbook. No registration needed.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('seven-days')}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#C59B42] hover:bg-[#B48C38] text-[#1F2D1B] text-xs font-semibold cursor-pointer transition-colors"
            >
              <span>Begin Day 1</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 2b. Downloadable Companion Worksheets */}
      <section className="py-16 border-b border-[#554B43]/15">
        <div className="max-w-2xl mb-10">
          <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-2">
            Free Printable Companions
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1F4020]">
            Downloadable companion worksheets
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#4A423A]">
            Open any downloaded sheet in your browser to print or save as PDF. Every worksheet stays
            private on your device with no account required.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {COMPANION_WORKSHEETS.map((ws) => (
            <article
              key={ws.id}
              className="bg-white rounded-2xl border border-[#C9AF7A]/65 p-7 flex flex-col justify-between gap-5"
            >
              <div>
                <p className="text-xs text-[#7D5D1E]">
                  {ws.category} · ~{ws.estimatedMinutes} min
                </p>
                <h3 className="mt-2 font-serif text-2xl text-[#1F4020] leading-snug">
                  {ws.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4A423A]">{ws.description}</p>
              </div>
              <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E6DDC9]">
                <button
                  type="button"
                  onClick={() => downloadCompanionWorksheet(ws)}
                  className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download worksheet</span>
                </button>
                <BookmarkButton
                  compact
                  item={{
                    id: ws.id,
                    kind: 'worksheet',
                    title: ws.title,
                    subtitle: `${ws.category} · ~${ws.estimatedMinutes} min`,
                    summary: ws.description,
                  }}
                />
              </div>
            </article>
          ))}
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
