import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Download,
  Headphones,
  Printer,
  ShieldCheck,
  Video,
} from 'lucide-react';
import type { Article, AudioEpisode, NavigateOptions, PageId, VideoEntry } from '../types';
import { ARTICLES, AUDIO_EPISODES, VIDEO_ENTRIES } from '../data/content';
import { SEVEN_DAYS } from '../data/sevenDays';
import { useReader } from '../context/ReaderContext';
import { BookmarkButton } from '../components/BookmarkButton';
import { downloadPrintableExerciseSheet, downloadSevenDaysWorkbook } from '../utils/worksheets';

interface SevenDaysPageProps {
  initialDay?: number;
  articles?: Article[];
  audioEpisodes?: AudioEpisode[];
  videos?: VideoEntry[];
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

export function SevenDaysPage({
  initialDay,
  articles,
  audioEpisodes,
  videos,
  onNavigate,
}: SevenDaysPageProps) {
  const { sevenDays, prefs, copy, toggleDayComplete, setDayNote } = useReader();
  const [activeDayNum, setActiveDayNum] = useState<number>(
    initialDay && initialDay >= 1 && initialDay <= 7 ? initialDay : 1
  );

  useEffect(() => {
    if (initialDay && initialDay >= 1 && initialDay <= 7) {
      setActiveDayNum(initialDay);
    }
  }, [initialDay]);

  const current = useMemo(
    () => SEVEN_DAYS.find((d) => d.day === activeDayNum) || SEVEN_DAYS[0],
    [activeDayNum]
  );

  const isCompleted = sevenDays.completedDays.includes(current.day);
  const currentNote = sevenDays.notes[current.day] || '';

  const articlePool = articles && articles.length > 0 ? articles : ARTICLES;
  const audioPool = audioEpisodes && audioEpisodes.length > 0 ? audioEpisodes : AUDIO_EPISODES;
  const videoPool = videos && videos.length > 0 ? videos : VIDEO_ENTRIES;

  const matchedArticle = useMemo(
    () =>
      articlePool.find((a) => a.category === current.category) ||
      articlePool.find((a) => a.pathwayIds.includes(current.pathwayId)) ||
      articlePool[0],
    [articlePool, current]
  );

  const matchedAudio = useMemo(
    () =>
      audioPool.find((ep) => ep.series === current.audioSeries) ||
      audioPool.find((ep) => ep.pathwayIds.includes(current.pathwayId)) ||
      audioPool[0],
    [audioPool, current]
  );

  const matchedVideo = useMemo(
    () =>
      videoPool.find((v) => v.series === current.videoSeries) ||
      videoPool.find((v) => v.pathwayIds.includes(current.pathwayId)) ||
      videoPool[0],
    [videoPool, current]
  );

  return (
    <div className="max-w-5xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
      <header className="pb-10 border-b border-[#C9AF7A]/45 space-y-4">
        <p className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold">
          <Calendar className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
          <span>{copy.sevenDays.title}</span>
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] text-[#1F4020]">
              {copy.sevenDays.title}
            </h1>
            <p className="mt-3 text-[16px] leading-[1.75] text-[#4A423A]">
              {copy.sevenDays.subtitle}
            </p>
          </div>
          <div className="no-print flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => downloadSevenDaysWorkbook(SEVEN_DAYS, sevenDays.notes)}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download full 7-day workbook</span>
            </button>
          </div>
        </div>
        <p className="inline-flex items-center gap-1.5 text-xs text-[#566B50]">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            No registration needed. Progress ({sevenDays.completedDays.length} of 7 days) and notes
            stay solely on this device.
          </span>
        </p>
      </header>

      {/* Day Selector */}
      <div
        role="tablist"
        aria-label="Choose a day"
        className="no-print py-6 border-b border-[#E6DDC9] grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2"
      >
        {SEVEN_DAYS.map((entry) => {
          const active = entry.day === current.day;
          const done = sevenDays.completedDays.includes(entry.day);
          return (
            <button
              key={entry.day}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveDayNum(entry.day)}
              className={`rounded-xl px-3 py-3 text-left border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1F4020] text-white border-[#1F4020]'
                  : done
                  ? 'bg-[#EBF2E8] text-[#1F4020] border-[#566B50]/45 hover:bg-white'
                  : 'bg-[#FAF6EE] text-[#2B2621] border-[#C9AF7A]/60 hover:bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[11px] tabular-nums">
                <span className={active ? 'text-[#DDB155]' : 'text-[#7D5D1E]'}>
                  Day {entry.day}
                </span>
                {done && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
              </div>
              <p className={`mt-1 text-xs font-medium line-clamp-2 leading-snug ${active ? 'text-white' : 'text-[#2B2621]'}`}>
                {entry.title}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Day Reading & Practice */}
      <article className="mt-10 bg-white rounded-3xl border border-[#C9AF7A]/65 p-7 sm:p-10 lg:p-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E6DDC9] pb-6">
          <div>
            <p className="text-xs text-[#7D5D1E] tracking-wide">
              Day {current.day} of 7 · {current.category} · {current.readingMinutes} min
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-[#1F4020] leading-tight">
              {current.title}
            </h2>
            <p className="mt-2 text-base italic font-serif text-[#4A423A]">{current.focus}</p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            <BookmarkButton
              compact
              item={{
                id: `seven-day-${current.day}`,
                kind: 'exercise',
                title: `Day ${current.day}: ${current.title}`,
                subtitle: 'Seven Days of Reflection',
                summary: current.prompt,
              }}
            />
            <button
              type="button"
              onClick={() =>
                downloadPrintableExerciseSheet(
                  `Day ${current.day}: ${current.title}`,
                  current.focus,
                  [current.prompt, `One small step for today: ${current.nextStep}`]
                )
              }
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[#C9AF7A]/70 bg-[#FAF6EE] hover:bg-white text-xs text-[#2B2621] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print sheet</span>
            </button>
          </div>
        </div>

        <p className="text-[17px] leading-[1.85] text-[#2B2621] max-w-3xl">
          {current.reflection}
        </p>

        <div className="rounded-2xl bg-[#FAF6EE] border border-[#C9AF7A]/60 p-6 space-y-4">
          <p className="text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold">
            Reflection prompt
          </p>
          <p className="font-serif text-2xl text-[#1F4020] leading-snug">{current.prompt}</p>
          <div className="pt-2 space-y-2">
            <label htmlFor={`day-note-${current.day}`} className="block text-xs font-medium text-[#4A423A]">
              {copy.sevenDays.privateNoteLabel}
            </label>
            <textarea
              id={`day-note-${current.day}`}
              rows={4}
              value={currentNote}
              onChange={(e) => setDayNote(current.day, e.target.value)}
              disabled={!prefs.allowLocalStorage}
              placeholder={
                prefs.allowLocalStorage
                  ? 'Write freely here—nothing you type leaves this device...'
                  : 'Enable local saving in Privacy Controls to keep written notes on this device.'
              }
              className="w-full p-3.5 rounded-xl bg-white border border-[#C9BFA9] text-sm text-[#2B2621] leading-relaxed focus:outline-none focus:border-[#566B50] resize-y disabled:opacity-60"
            />
            <p className="text-[11px] text-[#4A423A]/85">{copy.sevenDays.privateNoteHint}</p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F3EDE0]/75 border border-[#566B50]/25 p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-[#1F4020] font-bold mb-1.5">
            One small step for today
          </p>
          <p className="text-sm leading-relaxed text-[#2B2621]">{current.nextStep}</p>
        </div>

        {/* Companion Read / Listen / Watch */}
        <div className="no-print pt-6 border-t border-[#E6DDC9] space-y-4">
          <p className="text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold">
            Explore today&apos;s theme by format
          </p>
          <div className="grid md:grid-cols-3 gap-4">
            {matchedArticle && (
              <button
                type="button"
                onClick={() =>
                  onNavigate('blog', { articleId: matchedArticle.id, slug: matchedArticle.slug })
                }
                className="text-left rounded-xl bg-[#FAF6EE] hover:bg-[#F3EDE0] border border-[#C9AF7A]/55 p-4 transition-colors cursor-pointer"
              >
                <p className="inline-flex items-center gap-1.5 text-xs text-[#566B50] font-medium">
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Read</span>
                </p>
                <p className="mt-1.5 font-serif text-xl text-[#1F4020] leading-snug">
                  {matchedArticle.title}
                </p>
              </button>
            )}
            {matchedAudio && (
              <button
                type="button"
                onClick={() => onNavigate('listen', { filter: matchedAudio.series })}
                className="text-left rounded-xl bg-[#FAF6EE] hover:bg-[#F3EDE0] border border-[#C9AF7A]/55 p-4 transition-colors cursor-pointer"
              >
                <p className="inline-flex items-center gap-1.5 text-xs text-[#566B50] font-medium">
                  <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Listen</span>
                </p>
                <p className="mt-1.5 font-serif text-xl text-[#1F4020] leading-snug">
                  {matchedAudio.title}
                </p>
              </button>
            )}
            {matchedVideo && (
              <button
                type="button"
                onClick={() => onNavigate('watch', { filter: matchedVideo.series })}
                className="text-left rounded-xl bg-[#FAF6EE] hover:bg-[#F3EDE0] border border-[#C9AF7A]/55 p-4 transition-colors cursor-pointer"
              >
                <p className="inline-flex items-center gap-1.5 text-xs text-[#566B50] font-medium">
                  <Video className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Watch</span>
                </p>
                <p className="mt-1.5 font-serif text-xl text-[#1F4020] leading-snug">
                  {matchedVideo.title}
                </p>
              </button>
            )}
          </div>
        </div>

        {/* Bottom controls */}
        <div className="no-print pt-6 border-t border-[#E6DDC9] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={current.day <= 1}
              onClick={() => setActiveDayNum((d) => Math.max(1, d - 1))}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full border border-[#C9AF7A]/70 text-xs font-medium text-[#2B2621] hover:bg-[#F7F2E7] disabled:opacity-45 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Previous day</span>
            </button>
            <button
              type="button"
              disabled={current.day >= 7}
              onClick={() => setActiveDayNum((d) => Math.min(7, d + 1))}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full border border-[#C9AF7A]/70 text-xs font-medium text-[#2B2621] hover:bg-[#F7F2E7] disabled:opacity-45 cursor-pointer"
            >
              <span>Next day</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => toggleDayComplete(current.day)}
            aria-pressed={isCompleted}
            className={`inline-flex items-center gap-2 h-10 px-5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              isCompleted
                ? 'bg-[#EBF2E8] text-[#1F4020] border border-[#566B50]/45'
                : 'bg-[#1F4020] hover:bg-[#173218] text-white'
            }`}
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>{isCompleted ? copy.sevenDays.completed : copy.sevenDays.markComplete}</span>
          </button>
        </div>
      </article>
    </div>
  );
}
