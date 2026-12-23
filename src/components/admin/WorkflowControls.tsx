import { useEffect, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import type { ContentStatus } from '../../types';
import {
  countByStatus,
  getContentStatusMeta,
  type ContentStatusFilter,
} from '../../utils/reviewWorkflow';
import { safeHttpsUrl, safeImageUrl, safeYouTubeId } from '../../utils/url';
import type {
  StoredArticle,
  StoredAudioEpisode,
  StoredJournal,
  StoredReflectionExercise,
  StoredResourceItem,
  StoredVideoEntry,
} from '../../firebase/contentService';

export function StatusBadge({ status }: { status: ContentStatus }) {
  const meta = getContentStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${meta.badgeClass}`}
    >
      {meta.shortLabel}
    </span>
  );
}

export function StatusFilterPills({
  items,
  active,
  onChange,
}: {
  items: { status: ContentStatus }[];
  active: ContentStatusFilter;
  onChange: (next: ContentStatusFilter) => void;
}) {
  const counts = countByStatus(items);
  const options: { id: ContentStatusFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: items.length },
    { id: 'draft', label: 'Drafts', count: counts.draft },
    { id: 'in_review', label: 'In review', count: counts.in_review },
    { id: 'published', label: 'Published', count: counts.published },
    { id: 'archived', label: 'Archived', count: counts.archived },
  ];

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by workflow status">
      {options.map((opt) => {
        const selected = active === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={selected}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium transition-colors cursor-pointer border ${
              selected
                ? 'bg-[#1F4020] text-white border-[#1F4020]'
                : 'bg-[#FAF6EE] text-[#2B2621] border-[#C9AF7A]/60 hover:bg-white'
            }`}
          >
            <span>{opt.label}</span>
            <span className={`tabular-nums text-[11px] ${selected ? 'text-white/85' : 'text-[#7D5D1E]'}`}>
              {opt.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const actionBtnCls =
  'inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#C9AF7A]/70 text-[#2B2621] hover:bg-[#F7F2E7] text-xs font-medium transition-colors cursor-pointer disabled:opacity-60';

export function WorkflowRowActions({
  status,
  busy,
  onPreview,
  onTransition,
}: {
  status: ContentStatus;
  busy?: boolean;
  onPreview: () => void;
  onTransition: (nextStatus: ContentStatus, reviewNotes?: string) => Promise<void>;
}) {
  const [returnOpen, setReturnOpen] = useState(false);
  const [note, setNote] = useState('');

  if (returnOpen) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
          placeholder="Optional review note…"
          aria-label="Review note"
          className="h-8 px-2.5 rounded-lg bg-[#FAF6EE] border border-[#C9BFA9] text-xs text-[#2B2621] w-48 focus:outline-none focus:border-[#566B50]"
        />
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            await onTransition('draft', note);
            setNote('');
            setReturnOpen(false);
          }}
          className="h-8 px-2.5 rounded-lg bg-[#7D5D1E] hover:bg-[#654A17] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
        >
          Send to draft
        </button>
        <button
          type="button"
          onClick={() => {
            setNote('');
            setReturnOpen(false);
          }}
          className={actionBtnCls}
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button type="button" onClick={onPreview} className={actionBtnCls}>
        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Preview</span>
      </button>

      {status === 'draft' && (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onTransition('in_review')}
            className={actionBtnCls}
          >
            <Send className="w-3.5 h-3.5 text-[#7D5D1E]" aria-hidden="true" />
            <span>Submit review</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onTransition('published')}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Publish</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onTransition('archived')}
            className={actionBtnCls}
          >
            <Archive className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Archive</span>
          </button>
        </>
      )}

      {status === 'in_review' && (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onTransition('published')}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Approve &amp; publish</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => setReturnOpen(true)}
            className={actionBtnCls}
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#7D5D1E]" aria-hidden="true" />
            <span>Return to draft</span>
          </button>
        </>
      )}

      {status === 'published' && (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onTransition('draft')}
            className={actionBtnCls}
          >
            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Unpublish</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onTransition('archived')}
            className={actionBtnCls}
          >
            <Archive className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Archive</span>
          </button>
        </>
      )}

      {status === 'archived' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void onTransition('draft')}
          className={actionBtnCls}
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Restore to draft</span>
        </button>
      )}
    </div>
  );
}

export type PreviewTarget =
  | { kind: 'article'; item: StoredArticle }
  | { kind: 'audio'; item: StoredAudioEpisode }
  | { kind: 'video'; item: StoredVideoEntry }
  | { kind: 'journal'; item: StoredJournal }
  | { kind: 'exercise'; item: StoredReflectionExercise }
  | { kind: 'resource'; item: StoredResourceItem };

export function ContentPreviewModal({
  target,
  onClose,
}: {
  target: PreviewTarget | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  if (!target) return null;

  const status = target.item.status;
  const reviewNotes = target.item.reviewNotes || '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2D1B]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Content preview"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-[#FBF7EE] rounded-2xl border border-[#C59B42]/70 shadow-xl p-6 sm:p-8 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E6DDC9] pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#7D5D1E] font-bold">
                Preview · {target.kind}
              </span>
              <StatusBadge status={status} />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#1F4020]">{target.item.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="w-9 h-9 rounded-full border border-[#C9AF7A]/70 flex items-center justify-center text-[#2B2621] hover:bg-white shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {reviewNotes && (
          <div className="rounded-xl bg-[#FCF5E5] border border-[#C59B42]/45 px-4 py-3 text-xs text-[#554B43]">
            <p className="font-bold text-[#7D5D1E] uppercase tracking-wider mb-1">Review note</p>
            <p className="whitespace-pre-wrap leading-relaxed">{reviewNotes}</p>
          </div>
        )}

        {target.kind === 'article' && (
          <div className="space-y-4">
            <p className="text-xs text-[#7D5D1E]">
              {target.item.category} · {target.item.readingTimeMinutes} min read · {target.item.publishedLabel}
            </p>
            {safeImageUrl(target.item.imageUrl) && (
              <img
                src={safeImageUrl(target.item.imageUrl)!}
                alt={target.item.title}
                className="w-full max-h-60 object-cover rounded-xl border border-[#E6DDC9]"
              />
            )}
            <p className="text-sm font-medium text-[#2B2621] leading-relaxed">{target.item.excerpt}</p>
            {target.item.pullQuote && (
              <blockquote className="pl-4 border-l-2 border-[#C59B42] font-serif italic text-xl text-[#1F4020]">
                “{target.item.pullQuote}”
              </blockquote>
            )}
            <div className="space-y-3 text-sm leading-[1.8] text-[#4A423A]">
              {target.item.body.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </div>
        )}

        {target.kind === 'audio' && (
          <div className="space-y-4">
            <p className="text-xs text-[#7D5D1E]">
              {target.item.series} · {target.item.episodeNumber} · {target.item.durationLabel}
            </p>
            <p className="text-sm leading-relaxed text-[#2B2621]">{target.item.description}</p>
            {safeHttpsUrl(target.item.audioUrl) ? (
              <audio controls src={safeHttpsUrl(target.item.audioUrl)!} className="w-full" />
            ) : (
              <p className="text-xs text-[#8B3A2B] bg-[#FDF2F0] border border-[#8B3A2B]/30 rounded-lg px-3 py-2">
                No verified HTTPS audio URL is attached yet.
              </p>
            )}
            {target.item.transcriptSummary && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#7D5D1E] mb-1">Summary</p>
                <p className="text-sm leading-relaxed text-[#4A423A] whitespace-pre-wrap">{target.item.transcriptSummary}</p>
              </div>
            )}
            {target.item.exercisePrompt && (
              <div className="rounded-xl bg-white border border-[#E6DDC9] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#566B50] mb-1">Companion exercise</p>
                <p className="text-sm text-[#2B2621]">{target.item.exercisePrompt}</p>
              </div>
            )}
            {target.item.transcript && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#7D5D1E] mb-1">Transcript</p>
                <p className="text-xs leading-relaxed text-[#4A423A] whitespace-pre-wrap max-h-60 overflow-y-auto bg-white rounded-lg border border-[#E6DDC9] p-3">
                  {target.item.transcript}
                </p>
              </div>
            )}
          </div>
        )}

        {target.kind === 'video' && (
          <div className="space-y-4">
            <p className="text-xs text-[#7D5D1E]">
              {target.item.series} · {target.item.durationLabel}
            </p>
            {safeYouTubeId(target.item.youtubeId) ? (
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-[#E6DDC9] bg-black">
                <iframe
                  title={target.item.title}
                  src={`https://www.youtube-nocookie.com/embed/${safeYouTubeId(target.item.youtubeId)}`}
                  className="w-full h-full"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <p className="text-xs text-[#8B3A2B] bg-[#FDF2F0] border border-[#8B3A2B]/30 rounded-lg px-3 py-2">
                No verified YouTube ID is attached yet.
              </p>
            )}
            <p className="text-sm leading-relaxed text-[#2B2621]">{target.item.description}</p>
            {target.item.videoDescription && (
              <div className="rounded-xl bg-white border border-[#E6DDC9] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#566B50] mb-1">Accessible video description</p>
                <p className="text-sm text-[#4A423A] whitespace-pre-wrap">{target.item.videoDescription}</p>
              </div>
            )}
          </div>
        )}

        {target.kind === 'journal' && (
          <div className="space-y-4">
            <p className="text-xs text-[#7D5D1E]">
              {target.item.subtitle || target.item.tier} · {target.item.availabilityLabel} · {target.item.formatLabel}
            </p>
            {safeImageUrl(target.item.imageUrl) && (
              <img
                src={safeImageUrl(target.item.imageUrl)!}
                alt={target.item.title}
                className="w-48 max-h-64 object-cover rounded-xl border border-[#E6DDC9]"
              />
            )}
            <p className="text-sm leading-relaxed text-[#2B2621]">{target.item.description}</p>
            {target.item.prompts && target.item.prompts.length > 0 && (
              <div className="rounded-xl bg-white border border-[#E6DDC9] p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#7D5D1E]">Prompts</p>
                <ul className="space-y-1.5 text-sm text-[#2B2621] list-disc pl-5">
                  {target.item.prompts.map((p, idx) => (
                    <li key={idx}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {target.kind === 'exercise' && (
          <div className="space-y-4">
            <p className="text-xs text-[#7D5D1E]">
              {target.item.category || 'General reflection'} · ~{target.item.estimatedMinutes} minutes
            </p>
            <div className="rounded-xl bg-white border border-[#E6DDC9] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#566B50] mb-1">Prompt</p>
              <p className="text-base font-serif text-[#1F4020] leading-relaxed">{target.item.prompt}</p>
            </div>
            {target.item.guidance && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#7D5D1E] mb-1">Guidance</p>
                <p className="text-sm leading-relaxed text-[#4A423A] whitespace-pre-wrap">{target.item.guidance}</p>
              </div>
            )}
          </div>
        )}

        {target.kind === 'resource' && (
          <div className="space-y-4">
            <p className="text-xs text-[#7D5D1E]">
              {target.item.type} · {target.item.availabilityLabel} · {target.item.isFree ? 'Free' : 'Paid/External'}
            </p>
            <p className="text-sm leading-relaxed text-[#2B2621]">{target.item.description}</p>
            {safeHttpsUrl(target.item.externalUrl) && (
              <p className="text-xs text-[#566B50] break-all">
                Verified link: {safeHttpsUrl(target.item.externalUrl)}
              </p>
            )}
            {target.item.pendingVerification && (
              <p className="text-xs text-[#7D5D1E] font-medium">Marked as pending verification.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
