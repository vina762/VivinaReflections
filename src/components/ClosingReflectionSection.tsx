import { ArrowRight, Compass, Headphones, ListChecks, MessageSquareQuote } from 'lucide-react';
import type { Article, AudioEpisode, NavigateOptions, PageId } from '../types';
import type { PracticalClosingData } from '../data/closingReflections';

interface ClosingReflectionSectionProps {
  data: PracticalClosingData;
  heading?: string;
  relatedArticles?: Article[];
  relatedAudio?: AudioEpisode[];
  onOpenArticle?: (article: Article) => void;
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
}

export function ClosingReflectionSection({
  data,
  heading = 'Take this further',
  relatedArticles = [],
  relatedAudio = [],
  onOpenArticle,
  onNavigate,
}: ClosingReflectionSectionProps) {
  const hasRelatedContent =
    relatedArticles.length > 0 || relatedAudio.length > 0 || Boolean(data.compassTopic) || Boolean(data.suggestedAction);

  return (
    <section
      aria-label={heading}
      className="mt-16 pt-12 border-t-2 border-[#C9AF7A]/55 space-y-10"
    >
      <div className="max-w-2xl">
        <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold">
          Practical Closing Reflection
        </p>
        <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-[#1F4020] leading-tight">
          {heading}
        </h2>
      </div>

      {/* 1. What you may be experiencing + 2. Helpful insight */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-[#FAF6EE] border border-[#C9AF7A]/60 rounded-2xl p-6 sm:p-7">
          <h3 className="font-sans text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold mb-2.5">
            What you may be experiencing
          </h3>
          <p className="text-[15px] leading-[1.75] text-[#2B2621]">{data.experiencing}</p>
        </div>

        <div className="bg-[#F3EDE0]/80 border border-[#566B50]/30 rounded-2xl p-6 sm:p-7">
          <h3 className="font-sans text-xs uppercase tracking-[0.14em] text-[#566B50] font-bold mb-2.5">
            A helpful insight
          </h3>
          <p className="font-serif italic text-[20px] leading-[1.55] text-[#1F4020]">
            {data.insight}
          </p>
        </div>
      </div>

      {/* 3. Questions for reflection + 4. Practical next steps */}
      <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
        <div>
          <h3 className="flex items-center gap-2 font-sans text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold mb-4">
            <MessageSquareQuote className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
            <span>Questions for reflection</span>
          </h3>
          <ol className="space-y-4">
            {data.reflectionQuestions.map((question, idx) => (
              <li
                key={idx}
                className="flex gap-3.5 text-[15px] leading-[1.7] text-[#2B2621] border-b border-[#E6DDC9] pb-3.5 last:border-b-0"
              >
                <span className="text-xs font-bold tabular-nums text-[#7D5D1E] mt-1 shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{question}</span>
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h3 className="flex items-center gap-2 font-sans text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold mb-4">
            <ListChecks className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
            <span>Practical next steps</span>
          </h3>
          <ul className="space-y-4">
            {data.nextSteps.map((step, idx) => (
              <li key={idx} className="bg-white border border-[#C9AF7A]/55 rounded-xl p-4">
                <p className="font-serif text-lg text-[#1F4020] font-semibold">{step.label}</p>
                <p className="mt-1 text-sm leading-relaxed text-[#4A423A]">{step.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 5. Related content */}
      {hasRelatedContent && (
        <div className="pt-8 border-t border-[#E6DDC9] space-y-6">
          <h3 className="font-sans text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold">
            Related content
          </h3>

          {relatedArticles.length > 0 && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedArticles.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (onOpenArticle) onOpenArticle(item);
                    else onNavigate('blog', { articleId: item.id, slug: item.slug });
                  }}
                  className="text-left group cursor-pointer bg-[#FBF7EE] hover:bg-[#F3EDE0] border border-[#C9AF7A]/55 rounded-xl p-5 transition-colors"
                >
                  <p className="text-xs text-[#7D5D1E]">
                    {item.category} · {item.readingTimeMinutes} min read
                  </p>
                  <p className="mt-1.5 font-serif text-xl text-[#1F4020] group-hover:text-[#566B50] transition-colors leading-snug">
                    {item.title}
                  </p>
                  <p className="mt-1.5 text-sm text-[#4A423A] leading-relaxed">{item.excerpt}</p>
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-1">
            {relatedAudio.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('listen', { filter: relatedAudio[0].series })}
                className="inline-flex items-center gap-2 text-sm text-[#1F4020] hover:text-[#566B50] bg-[#FAF6EE] border border-[#C9AF7A]/70 rounded-full px-4 py-2 transition-colors cursor-pointer"
              >
                <Headphones className="w-4 h-4 text-[#566B50]" aria-hidden="true" />
                <span>Listen: {relatedAudio[0].series}</span>
              </button>
            )}

            {data.compassTopic && (
              <button
                type="button"
                onClick={() => onNavigate('compass', { topic: data.compassTopic })}
                className="inline-flex items-center gap-2 text-sm text-white bg-[#1F4020] hover:bg-[#173218] rounded-full px-5 py-2 transition-colors cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#DDB155]" aria-hidden="true" />
                <span>Explore this topic in Reflection Compass</span>
              </button>
            )}

            {data.suggestedAction && (
              <button
                type="button"
                onClick={() =>
                  onNavigate(data.suggestedAction!.page, data.suggestedAction!.options)
                }
                className="inline-flex items-center gap-1.5 text-sm text-[#566B50] hover:text-[#1F4020] border-b border-[#C59B42] pb-0.5 transition-colors cursor-pointer"
              >
                <span>{data.suggestedAction.label}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
