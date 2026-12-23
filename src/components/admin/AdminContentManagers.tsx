import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { getDownloadURL, ref as storageRef, uploadBytesResumable } from 'firebase/storage';
import { AlertTriangle, Check, Edit3, Flag, Plus, Trash2, Upload, X } from 'lucide-react';
import type {
  Article,
  AudioSeries,
  BlogCategory,
  ContentStatus,
  ResourceType,
  SupportPublicationStatus,
  VideoSeries,
} from '../../types';
import { ARTICLES } from '../../data/content';
import { storage } from '../../firebase/config';
import { formatSeconds, readAudioFileDuration, validateAudioFile } from '../../utils/audio';
import { safeHttpsUrl, safeYouTubeId } from '../../utils/url';
import {
  deleteArticle,
  deleteAudioEpisode,
  deleteResourceItem,
  deleteSupportEntry,
  deleteVideoEntry,
  flagSupportEntryForReview,
  saveArticle,
  saveAudioEpisode,
  saveResourceItem,
  saveSupportEntry,
  saveVideoEntry,
  transitionContentStatus,
  type PublishStatus,
  type StoredArticle,
  type StoredAudioEpisode,
  type StoredResourceItem,
  type StoredSupportEntry,
  type StoredVideoEntry,
} from '../../firebase/contentService';
import {
  VALID_AUDIO_SERIES,
  VALID_BLOG_CATEGORIES,
  VALID_CONTENT_STATUSES,
  VALID_RESOURCE_TYPES,
  VALID_SUPPORT_CATEGORIES,
  VALID_SUPPORT_STATUSES,
  VALID_VIDEO_SERIES,
  validateSupportVerification,
} from '../../firebase/validators';
import {
  addMonthsIso,
  getSupportEffectiveStatus,
  getTodayIsoDate,
  type SupportEffectiveStatus,
} from '../../utils/supportVerification';
import {
  matchesStatusFilter,
  type ContentStatusFilter,
} from '../../utils/reviewWorkflow';
import {
  ContentPreviewModal,
  StatusBadge,
  StatusFilterPills,
  WorkflowRowActions,
  type PreviewTarget,
} from './WorkflowControls';

const inputCls =
  'w-full h-10 px-3 rounded-lg bg-[#FAF6EE] border border-[#C9BFA9] text-sm text-[#2B2621] focus:outline-none focus:border-[#566B50]';
const textareaCls =
  'w-full p-3 rounded-lg bg-[#FAF6EE] border border-[#C9BFA9] text-sm text-[#2B2621] focus:outline-none focus:border-[#566B50] resize-y';
const labelCls = 'block text-xs font-medium text-[#4A423A] mb-1';
const btnPrimary =
  'inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-60';
const btnGhost =
  'inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#C9AF7A]/70 text-[#2B2621] hover:bg-[#F7F2E7] text-xs font-medium transition-colors cursor-pointer';

interface CommonProps {
  adminUid: string;
  onChanged: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}

function ConfirmDeleteButton({
  label,
  onConfirm,
}: {
  label: string;
  onConfirm: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onConfirm();
            } finally {
              setBusy(false);
              setConfirming(false);
            }
          }}
          className="h-9 px-2.5 rounded-lg bg-[#8B3A2B] hover:bg-[#722E21] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
        >
          {busy ? 'Deleting…' : 'Confirm'}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="h-9 px-2.5 rounded-lg border border-[#C9AF7A]/70 text-xs text-[#2B2621] cursor-pointer"
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className={btnGhost}
      aria-label={label}
    >
      <Trash2 className="w-3.5 h-3.5 text-[#8B3A2B]" aria-hidden="true" />
    </button>
  );
}

// -----------------------------------------------------------------------------
// 1. Articles Manager
// -----------------------------------------------------------------------------
export function ArticlesManager({
  adminUid,
  items,
  onChanged,
  onFeedback,
}: CommonProps & { items: StoredArticle[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState<BlogCategory>('Healing and Recovery');
  const [excerpt, setExcerpt] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [pullQuote, setPullQuote] = useState('');
  const [readingTimeMinutes, setReadingTimeMinutes] = useState(5);
  const [imageUrl, setImageUrl] = useState('');
  const [publishedLabel, setPublishedLabel] = useState('Published reflection');
  const [featured, setFeatured] = useState(false);
  const [status, setStatus] = useState<PublishStatus>('draft');
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewedByUid, setReviewedByUid] = useState('');
  const [filter, setFilter] = useState<ContentStatusFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewTarget | null>(null);

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setSlug('');
    setCategory('Healing and Recovery');
    setExcerpt('');
    setBodyText('');
    setPullQuote('');
    setReadingTimeMinutes(5);
    setImageUrl('');
    setPublishedLabel('Published reflection');
    setFeatured(false);
    setStatus('draft');
    setReviewNotes('');
    setReviewedByUid('');
  };

  const startEdit = (item: StoredArticle) => {
    setEditing(item.id);
    setTitle(item.title);
    setSlug(item.slug);
    setCategory(item.category);
    setExcerpt(item.excerpt);
    setBodyText(item.body.join('\n\n'));
    setPullQuote(item.pullQuote || '');
    setReadingTimeMinutes(item.readingTimeMinutes);
    setImageUrl(item.imageUrl || '');
    setPublishedLabel(item.publishedLabel);
    setFeatured(item.featured);
    setStatus(item.status);
    setReviewNotes(item.reviewNotes || '');
    setReviewedByUid(item.reviewedByUid || '');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2 || excerpt.trim().length < 2 || !bodyText.trim()) {
      onFeedback('Title, excerpt, and at least one paragraph are required.', true);
      return;
    }
    setSaving(true);
    try {
      await saveArticle(adminUid, {
        id: editing && editing !== 'new' ? editing : undefined,
        title,
        slug: slug || title,
        category,
        excerpt,
        body: bodyText.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean),
        pullQuote,
        readingTimeMinutes,
        imageUrl,
        publishedLabel,
        featured,
        pathwayIds: [],
        isSample: false,
        status,
        reviewNotes,
        reviewedByUid,
      });
      await onChanged();
      onFeedback('Article saved successfully.');
      resetForm();
    } catch {
      onFeedback('Could not save article. Check field lengths and permissions.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleTransition = async (item: StoredArticle, next: ContentStatus, note?: string) => {
    setBusyId(item.id);
    try {
      await transitionContentStatus('articles', item.id, adminUid, next, note);
      await onChanged();
      onFeedback(`Article moved to ${next.replace('_', ' ')}.`);
    } catch {
      onFeedback('Could not update article status.', true);
    } finally {
      setBusyId(null);
    }
  };

  const filteredItems = items.filter((item) => matchesStatusFilter(item.status, filter));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-2xl text-[#1F4020]">Blog Articles ({items.length})</h2>
        {editing === null && (
          <button type="button" onClick={() => setEditing('new')} className={btnPrimary}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New article</span>
          </button>
        )}
      </div>

      <StatusFilterPills items={items} active={filter} onChange={setFilter} />

      {editing !== null && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#C9AF7A]/70 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl text-[#1F4020]">
              {editing === 'new' ? 'Create article' : 'Edit article'}
            </h3>
            <button type="button" onClick={resetForm} className={btnGhost}>
              <X className="w-3.5 h-3.5" aria-hidden="true" /> Cancel
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Title *</label>
              <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required />
            </div>
            <div>
              <label className={labelCls}>Slug (optional)</label>
              <input className={inputCls} value={slug} onChange={(e) => setSlug(e.target.value)} maxLength={120} placeholder="auto-from-title" />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as BlogCategory)}>
                {VALID_BLOG_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as PublishStatus)}>
                {VALID_CONTENT_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Image URL (https:// or /src/assets/...)</label>
              <input className={inputCls} value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} maxLength={500} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Read mins</label>
                <input type="number" min={1} max={120} className={inputCls} value={readingTimeMinutes} onChange={(e) => setReadingTimeMinutes(Number(e.target.value) || 4)} />
              </div>
              <div>
                <label className={labelCls}>Label</label>
                <input className={inputCls} value={publishedLabel} onChange={(e) => setPublishedLabel(e.target.value)} maxLength={80} />
              </div>
            </div>
          </div>
          <div>
            <label className={labelCls}>Excerpt *</label>
            <textarea rows={2} className={textareaCls} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} maxLength={500} required />
          </div>
          <div>
            <label className={labelCls}>Body paragraphs (separate with blank line) *</label>
            <textarea rows={6} className={textareaCls} value={bodyText} onChange={(e) => setBodyText(e.target.value)} required />
          </div>
          <div>
            <label className={labelCls}>Pull quote (optional)</label>
            <input className={inputCls} value={pullQuote} onChange={(e) => setPullQuote(e.target.value)} maxLength={400} />
          </div>
          <div>
            <label className={labelCls}>Review notes (internal)</label>
            <textarea rows={2} className={textareaCls} value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} maxLength={1000} />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#2B2621]">
            <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="accent-[#1F4020]" />
            Mark as featured reflection
          </label>
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className={btnPrimary}>
              <Check className="w-3.5 h-3.5" aria-hidden="true" /> {saving ? 'Saving...' : 'Save article'}
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-[#E6DDC9] bg-white rounded-xl border border-[#C9AF7A]/60">
        {filteredItems.length === 0 && (
          <p className="p-6 text-sm text-[#4A423A]">No articles match this filter.</p>
        )}
        {filteredItems.map((item) => (
          <div key={item.id} className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={item.status} />
                  <span className="text-xs text-[#7D5D1E]">{item.category}</span>
                </div>
                <h3 className="font-serif text-xl text-[#1F4020] truncate">{item.title}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <WorkflowRowActions
                  status={item.status}
                  busy={busyId === item.id}
                  onPreview={() => setPreview({ kind: 'article', item })}
                  onTransition={(next, note) => handleTransition(item, next, note)}
                />
                <button type="button" onClick={() => startEdit(item)} className={btnGhost}>
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" /> Edit
                </button>
                <ConfirmDeleteButton
                  label={`Delete ${item.title}`}
                  onConfirm={async () => {
                    try {
                      await deleteArticle(item.id);
                      await onChanged();
                      onFeedback('Article deleted.');
                    } catch {
                      onFeedback('Could not delete article. Please verify permissions and try again.', true);
                    }
                  }}
                />
              </div>
            </div>
            {item.reviewNotes && (
              <p className="text-xs text-[#554B43] bg-[#FCF5E5] rounded-lg px-3 py-2">
                <strong className="text-[#7D5D1E]">Review note:</strong> {item.reviewNotes}
              </p>
            )}
          </div>
        ))}
      </div>

      <ContentPreviewModal target={preview} onClose={() => setPreview(null)} />
    </div>
  );
}

// -----------------------------------------------------------------------------
// 2. Audio Manager (real HTTPS URLs + Firebase Storage upload + transcripts)
// -----------------------------------------------------------------------------
export function AudioManager({
  adminUid,
  items,
  articles,
  onChanged,
  onFeedback,
}: CommonProps & { items: StoredAudioEpisode[]; articles?: Article[] }) {
  const articleOptions = articles && articles.length > 0 ? articles : ARTICLES;

  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [series, setSeries] = useState<AudioSeries>('Conversations with Vivina');
  const [category, setCategory] = useState<BlogCategory | ''>('Healing and Recovery');
  const [episodeNumber, setEpisodeNumber] = useState('Episode 01');
  const [description, setDescription] = useState('');
  const [transcriptSummary, setTranscriptSummary] = useState('');
  const [transcript, setTranscript] = useState('');
  const [exercisePrompt, setExercisePrompt] = useState('');
  const [relatedArticleIds, setRelatedArticleIds] = useState<string[]>([]);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [durationLabel, setDurationLabel] = useState('00:00');
  const [audioUrl, setAudioUrl] = useState('');
  const [status, setStatus] = useState<PublishStatus>('draft');
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewedByUid, setReviewedByUid] = useState('');
  const [filter, setFilter] = useState<ContentStatusFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewTarget | null>(null);

  // Upload & local preview state
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  const clearLocalPreview = () => {
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setLocalPreviewUrl(null);
  };

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setSeries('Conversations with Vivina');
    setCategory('Healing and Recovery');
    setEpisodeNumber('Episode 01');
    setDescription('');
    setTranscriptSummary('');
    setTranscript('');
    setExercisePrompt('');
    setRelatedArticleIds([]);
    setDurationSeconds(0);
    setDurationLabel('00:00');
    setAudioUrl('');
    setStatus('draft');
    setReviewNotes('');
    setReviewedByUid('');
    setUploading(false);
    setUploadPct(0);
    setUploadError(null);
    clearLocalPreview();
  };

  const startEdit = (item: StoredAudioEpisode) => {
    setEditing(item.id);
    setTitle(item.title);
    setSeries(item.series);
    setCategory(item.category || '');
    setEpisodeNumber(item.episodeNumber);
    setDescription(item.description);
    setTranscriptSummary(item.transcriptSummary);
    setTranscript(item.transcript || '');
    setExercisePrompt(item.exercisePrompt || '');
    setRelatedArticleIds(item.relatedArticleIds || []);
    setDurationSeconds(item.durationSeconds);
    setDurationLabel(item.durationLabel);
    setAudioUrl(item.audioUrl || '');
    setStatus(item.status);
    setReviewNotes(item.reviewNotes || '');
    setReviewedByUid(item.reviewedByUid || '');
    setUploadError(null);
    clearLocalPreview();
  };

  const toggleRelatedArticle = (id: string) => {
    setRelatedArticleIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 6) return prev;
      return [...prev, id];
    });
  };

  const handleAudioFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    const validationErr = validateAudioFile(file);
    if (validationErr) {
      setUploadError(validationErr);
      e.target.value = '';
      return;
    }

    clearLocalPreview();
    const objectUrl = URL.createObjectURL(file);
    setLocalPreviewUrl(objectUrl);

    const detectedSeconds = await readAudioFileDuration(file);
    if (detectedSeconds > 0) {
      setDurationSeconds(detectedSeconds);
      setDurationLabel(formatSeconds(detectedSeconds));
    }

    const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]/g, '-').slice(0, 80);
    const targetRef = storageRef(storage, `audio_episodes/${Date.now()}-${safeName}`);

    setUploading(true);
    setUploadPct(0);

    try {
      const task = uploadBytesResumable(targetRef, file, {
        contentType: file.type || 'audio/mpeg',
      });

      const downloadUrl = await new Promise<string>((resolve, reject) => {
        task.on(
          'state_changed',
          (snapshot) => {
            if (snapshot.totalBytes > 0) {
              setUploadPct(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
            }
          },
          (err) => reject(err),
          async () => {
            try {
              const url = await getDownloadURL(task.snapshot.ref);
              resolve(url);
            } catch (urlErr) {
              reject(urlErr);
            }
          }
        );
      });

      setAudioUrl(downloadUrl);
      onFeedback('Audio uploaded successfully. Preview it below before saving.');
    } catch {
      setUploadError(
        'Could not upload directly to Firebase Storage yet. Ensure Storage is enabled and rules allow admin uploads, or paste a hosted HTTPS audio URL below.'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2 || description.trim().length < 2) {
      onFeedback('Title and description are required.', true);
      return;
    }
    if (audioUrl.trim() && !safeHttpsUrl(audioUrl)) {
      onFeedback('Audio URL must start with https:// or be left blank.', true);
      return;
    }
    setSaving(true);
    try {
      await saveAudioEpisode(adminUid, {
        id: editing && editing !== 'new' ? editing : undefined,
        title,
        series,
        category: category || undefined,
        episodeNumber,
        description,
        transcriptSummary,
        transcript,
        exercisePrompt,
        relatedArticleIds,
        durationSeconds,
        durationLabel,
        audioUrl,
        featured: false,
        pathwayIds: [],
        isSample: false,
        status,
        reviewNotes,
        reviewedByUid,
      });
      await onChanged();
      onFeedback('Audio episode saved.');
      resetForm();
    } catch {
      onFeedback('Could not save audio episode. Check field lengths, HTTPS URL, and permissions.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleTransition = async (item: StoredAudioEpisode, next: ContentStatus, note?: string) => {
    setBusyId(item.id);
    try {
      await transitionContentStatus('audio_episodes', item.id, adminUid, next, note);
      await onChanged();
      onFeedback(`Audio episode moved to ${next.replace('_', ' ')}.`);
    } catch {
      onFeedback('Could not update audio episode status.', true);
    } finally {
      setBusyId(null);
    }
  };

  const previewSrc = safeHttpsUrl(audioUrl) || localPreviewUrl;
  const filteredItems = items.filter((item) => matchesStatusFilter(item.status, filter));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-2xl text-[#1F4020]">Audio Episodes ({items.length})</h2>
        {editing === null && (
          <button type="button" onClick={() => setEditing('new')} className={btnPrimary}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" /> New episode
          </button>
        )}
      </div>

      <StatusFilterPills items={items} active={filter} onChange={setFilter} />

      {editing !== null && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#C9AF7A]/70 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl text-[#1F4020]">{editing === 'new' ? 'Create audio episode' : 'Edit audio episode'}</h3>
            <button type="button" onClick={resetForm} className={btnGhost}><X className="w-3.5 h-3.5" /> Cancel</button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={labelCls}>Title *</label><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required /></div>
            <div><label className={labelCls}>Series</label><select className={inputCls} value={series} onChange={(e) => setSeries(e.target.value as AudioSeries)}>{VALID_AUDIO_SERIES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as BlogCategory | '')}>
                <option value="">None selected</option>
                {VALID_BLOG_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div><label className={labelCls}>Status</label><select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as PublishStatus)}>{VALID_CONTENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
            <div><label className={labelCls}>Episode number</label><input className={inputCls} value={episodeNumber} onChange={(e) => setEpisodeNumber(e.target.value)} maxLength={40} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={labelCls}>Duration label</label><input className={inputCls} value={durationLabel} onChange={(e) => setDurationLabel(e.target.value)} maxLength={20} placeholder="08:30" /></div>
              <div><label className={labelCls}>Duration seconds</label><input type="number" min={0} max={14400} className={inputCls} value={durationSeconds} onChange={(e) => setDurationSeconds(Number(e.target.value) || 0)} /></div>
            </div>
          </div>

          {/* Audio Upload or Direct HTTPS URL */}
          <div className="rounded-xl bg-[#FAF6EE] border border-[#C9AF7A]/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#1F4020]">Real audio recording</p>
                <p className="text-[11px] text-[#4A423A]">Upload MP3/M4A/WAV/OGG/AAC/WebM (max 50 MB) or paste an HTTPS audio URL.</p>
              </div>
              <label className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium cursor-pointer">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{uploading ? `Uploading ${uploadPct}%...` : 'Upload audio file'}</span>
                <input
                  type="file"
                  accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.webm"
                  onChange={handleAudioFileChange}
                  disabled={uploading}
                  className="sr-only"
                />
              </label>
            </div>

            {uploading && (
              <div className="h-1.5 rounded-full bg-[#E6DDC9] overflow-hidden">
                <div className="h-full bg-[#1F4020] transition-all" style={{ width: `${uploadPct}%` }} />
              </div>
            )}

            {uploadError && (
              <p role="alert" className="text-xs text-[#8B3A2B]">{uploadError}</p>
            )}

            <div>
              <label className={labelCls}>HTTPS audio URL (populated automatically after upload, or paste manually)</label>
              <input className={inputCls} value={audioUrl} onChange={(e) => setAudioUrl(e.target.value)} maxLength={500} placeholder="https://..." />
            </div>

            {previewSrc && (
              <div className="pt-1 space-y-1.5">
                <p className="text-[11px] text-[#566B50] font-medium">
                  {safeHttpsUrl(audioUrl) ? 'Live recording preview:' : 'Local file preview (not yet saved to cloud URL):'}
                </p>
                <audio
                  controls
                  src={previewSrc}
                  className="w-full"
                  onLoadedMetadata={(e) => {
                    if (Number.isFinite(e.currentTarget.duration) && durationSeconds === 0) {
                      const secs = Math.round(e.currentTarget.duration);
                      setDurationSeconds(secs);
                      setDurationLabel(formatSeconds(secs));
                    }
                  }}
                />
              </div>
            )}
          </div>

          <div><label className={labelCls}>Description *</label><textarea rows={2} className={textareaCls} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={600} required /></div>
          <div><label className={labelCls}>Episode notes / summary</label><textarea rows={2} className={textareaCls} value={transcriptSummary} onChange={(e) => setTranscriptSummary(e.target.value)} maxLength={2500} /></div>
          <div><label className={labelCls}>Full transcript (optional)</label><textarea rows={5} className={textareaCls} value={transcript} onChange={(e) => setTranscript(e.target.value)} maxLength={12000} placeholder="Paste the full episode transcript for accessibility and reading..." /></div>
          <div><label className={labelCls}>Companion reflection exercise prompt (optional)</label><textarea rows={2} className={textareaCls} value={exercisePrompt} onChange={(e) => setExercisePrompt(e.target.value)} maxLength={600} placeholder="One concrete prompt listeners can write down after listening..." /></div>

          <div>
            <p className={labelCls}>Related articles (select up to 6)</p>
            <div className="grid sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto rounded-lg border border-[#C9BFA9] bg-[#FAF6EE] p-3">
              {articleOptions.map((art) => {
                const checked = relatedArticleIds.includes(art.id);
                return (
                  <label key={art.id} className="flex items-start gap-2 text-xs text-[#2B2621] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRelatedArticle(art.id)}
                      className="mt-0.5 accent-[#1F4020]"
                    />
                    <span className="leading-snug">{art.title}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div><label className={labelCls}>Review notes (internal)</label><textarea rows={2} className={textareaCls} value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} maxLength={1000} /></div>

          <button type="submit" disabled={saving || uploading} className={btnPrimary}><Check className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save episode'}</button>
        </form>
      )}

      <div className="divide-y divide-[#E6DDC9] bg-white rounded-xl border border-[#C9AF7A]/60">
        {filteredItems.length === 0 && <p className="p-6 text-sm text-[#4A423A]">No audio episodes match this filter.</p>}
        {filteredItems.map((item) => {
          const hasAudio = Boolean(safeHttpsUrl(item.audioUrl));
          return (
            <div key={item.id} className="p-4 sm:p-5 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={item.status} />
                    <span className="text-xs text-[#7D5D1E]">
                      {item.series}
                      {item.category ? ` · ${item.category}` : ''} · {item.durationLabel} ·{' '}
                      <span className={hasAudio ? 'text-[#1F4020] font-semibold' : 'text-[#8B3A2B]'}>
                        {hasAudio ? 'Audio ready' : 'No audio URL'}
                      </span>
                    </span>
                  </div>
                  <h3 className="font-serif text-xl text-[#1F4020] truncate">{item.title}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <WorkflowRowActions
                    status={item.status}
                    busy={busyId === item.id}
                    onPreview={() => setPreview({ kind: 'audio', item })}
                    onTransition={(next, note) => handleTransition(item, next, note)}
                  />
                  <button type="button" onClick={() => startEdit(item)} className={btnGhost}><Edit3 className="w-3.5 h-3.5" /> Edit</button>
                  <ConfirmDeleteButton
                    label={`Delete ${item.title}`}
                    onConfirm={async () => {
                      try {
                        await deleteAudioEpisode(item.id);
                        await onChanged();
                        onFeedback('Audio episode deleted.');
                      } catch {
                        onFeedback('Could not delete audio episode.', true);
                      }
                    }}
                  />
                </div>
              </div>
              {item.reviewNotes && (
                <p className="text-xs text-[#554B43] bg-[#FCF5E5] rounded-lg px-3 py-2">
                  <strong className="text-[#7D5D1E]">Review note:</strong> {item.reviewNotes}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <ContentPreviewModal target={preview} onClose={() => setPreview(null)} />
    </div>
  );
}

// -----------------------------------------------------------------------------
// 3. Videos Manager (YouTube embed parsing + accessible description & transcript)
// -----------------------------------------------------------------------------
export function VideosManager({
  adminUid,
  items,
  articles,
  onChanged,
  onFeedback,
}: CommonProps & { items: StoredVideoEntry[]; articles?: Article[] }) {
  const articleOptions = articles && articles.length > 0 ? articles : ARTICLES;

  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [series, setSeries] = useState<VideoSeries>('Illustrated Life Stories');
  const [category, setCategory] = useState<BlogCategory | ''>('Healing and Recovery');
  const [description, setDescription] = useState('');
  const [videoDescription, setVideoDescription] = useState('');
  const [transcript, setTranscript] = useState('');
  const [relatedArticleIds, setRelatedArticleIds] = useState<string[]>([]);
  const [youtubeId, setYoutubeId] = useState('');
  const [durationLabel, setDurationLabel] = useState('08:00');
  const [imageUrl, setImageUrl] = useState('');
  const [status, setStatus] = useState<PublishStatus>('draft');
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewedByUid, setReviewedByUid] = useState('');
  const [filter, setFilter] = useState<ContentStatusFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewTarget | null>(null);

  const parsedYoutubeId = safeYouTubeId(youtubeId);

  const resetForm = () => {
    setEditing(null); setTitle(''); setSeries('Illustrated Life Stories'); setCategory('Healing and Recovery');
    setDescription(''); setVideoDescription(''); setTranscript(''); setRelatedArticleIds([]);
    setYoutubeId(''); setDurationLabel('08:00'); setImageUrl(''); setStatus('draft');
    setReviewNotes(''); setReviewedByUid('');
  };

  const startEdit = (item: StoredVideoEntry) => {
    setEditing(item.id); setTitle(item.title); setSeries(item.series); setCategory(item.category || '');
    setDescription(item.description); setVideoDescription(item.videoDescription || '');
    setTranscript(item.transcript || ''); setRelatedArticleIds(item.relatedArticleIds || []);
    setYoutubeId(item.youtubeId || ''); setDurationLabel(item.durationLabel);
    setImageUrl(item.imageUrl || ''); setStatus(item.status);
    setReviewNotes(item.reviewNotes || ''); setReviewedByUid(item.reviewedByUid || '');
  };

  const toggleRelatedArticle = (id: string) => {
    setRelatedArticleIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 6) return prev;
      return [...prev, id];
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2 || description.trim().length < 2) {
      onFeedback('Title and description are required.', true); return;
    }
    if (youtubeId.trim() && !parsedYoutubeId) {
      onFeedback('Enter a valid 11-character YouTube video ID or YouTube URL.', true); return;
    }
    setSaving(true);
    try {
      await saveVideoEntry(adminUid, {
        id: editing && editing !== 'new' ? editing : undefined,
        title,
        series,
        category: category || undefined,
        description,
        videoDescription,
        transcript,
        relatedArticleIds,
        youtubeId: parsedYoutubeId || '',
        durationLabel,
        imageUrl,
        featured: false,
        pathwayIds: [],
        isSample: false,
        status,
        reviewNotes,
        reviewedByUid,
      });
      await onChanged();
      onFeedback('Video saved.');
      resetForm();
    } catch {
      onFeedback('Could not save video. Check YouTube ID and image URL.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleTransition = async (item: StoredVideoEntry, next: ContentStatus, note?: string) => {
    setBusyId(item.id);
    try {
      await transitionContentStatus('videos', item.id, adminUid, next, note);
      await onChanged();
      onFeedback(`Video moved to ${next.replace('_', ' ')}.`);
    } catch {
      onFeedback('Could not update video status.', true);
    } finally {
      setBusyId(null);
    }
  };

  const filteredItems = items.filter((item) => matchesStatusFilter(item.status, filter));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-2xl text-[#1F4020]">Videos ({items.length})</h2>
        {editing === null && (
          <button type="button" onClick={() => setEditing('new')} className={btnPrimary}><Plus className="w-3.5 h-3.5" /> New video</button>
        )}
      </div>

      <StatusFilterPills items={items} active={filter} onChange={setFilter} />

      {editing !== null && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#C9AF7A]/70 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl text-[#1F4020]">{editing === 'new' ? 'Create video' : 'Edit video'}</h3>
            <button type="button" onClick={resetForm} className={btnGhost}><X className="w-3.5 h-3.5" /> Cancel</button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={labelCls}>Title *</label><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required /></div>
            <div><label className={labelCls}>Series</label><select className={inputCls} value={series} onChange={(e) => setSeries(e.target.value as VideoSeries)}>{VALID_VIDEO_SERIES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as BlogCategory | '')}>
                <option value="">None selected</option>
                {VALID_BLOG_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div><label className={labelCls}>Status</label><select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as PublishStatus)}>{VALID_CONTENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
            <div>
              <label className={labelCls}>YouTube URL or 11-char ID</label>
              <input className={inputCls} value={youtubeId} onChange={(e) => setYoutubeId(e.target.value)} maxLength={150} placeholder="https://youtu.be/... or dQw4w9WgXcQ" />
              {youtubeId.trim() && (
                <p className={`mt-1 text-[11px] ${parsedYoutubeId ? 'text-[#1F4020]' : 'text-[#8B3A2B]'}`}>
                  {parsedYoutubeId ? `Verified YouTube ID: ${parsedYoutubeId}` : 'Unrecognised YouTube URL or ID.'}
                </p>
              )}
            </div>
            <div><label className={labelCls}>Duration label</label><input className={inputCls} value={durationLabel} onChange={(e) => setDurationLabel(e.target.value)} maxLength={20} /></div>
          </div>
          <div><label className={labelCls}>Thumbnail URL (optional)</label><input className={inputCls} value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} maxLength={500} /></div>
          <div><label className={labelCls}>Summary description *</label><textarea rows={2} className={textareaCls} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={600} required /></div>
          <div><label className={labelCls}>Accessible video description (for screen readers &amp; visual context)</label><textarea rows={3} className={textareaCls} value={videoDescription} onChange={(e) => setVideoDescription(e.target.value)} maxLength={2500} placeholder="Describe key visual scenes and spoken themes for accessibility..." /></div>
          <div><label className={labelCls}>Full transcript (optional)</label><textarea rows={4} className={textareaCls} value={transcript} onChange={(e) => setTranscript(e.target.value)} maxLength={12000} /></div>

          <div>
            <p className={labelCls}>Related articles (select up to 6)</p>
            <div className="grid sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto rounded-lg border border-[#C9BFA9] bg-[#FAF6EE] p-3">
              {articleOptions.map((art) => (
                <label key={art.id} className="flex items-start gap-2 text-xs text-[#2B2621] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={relatedArticleIds.includes(art.id)}
                    onChange={() => toggleRelatedArticle(art.id)}
                    className="mt-0.5 accent-[#1F4020]"
                  />
                  <span className="leading-snug">{art.title}</span>
                </label>
              ))}
            </div>
          </div>

          <div><label className={labelCls}>Review notes (internal)</label><textarea rows={2} className={textareaCls} value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} maxLength={1000} /></div>

          <button type="submit" disabled={saving} className={btnPrimary}><Check className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save video'}</button>
        </form>
      )}

      <div className="divide-y divide-[#E6DDC9] bg-white rounded-xl border border-[#C9AF7A]/60">
        {filteredItems.length === 0 && <p className="p-6 text-sm text-[#4A423A]">No videos match this filter.</p>}
        {filteredItems.map((item) => {
          const hasEmbed = Boolean(safeYouTubeId(item.youtubeId));
          return (
            <div key={item.id} className="p-4 sm:p-5 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={item.status} />
                    <span className="text-xs text-[#7D5D1E]">
                      {item.series}
                      {item.category ? ` · ${item.category}` : ''} · {item.durationLabel} ·{' '}
                      <span className={hasEmbed ? 'text-[#1F4020] font-semibold' : 'text-[#8B3A2B]'}>
                        {hasEmbed ? 'YouTube linked' : 'No video link'}
                      </span>
                    </span>
                  </div>
                  <h3 className="font-serif text-xl text-[#1F4020] truncate">{item.title}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <WorkflowRowActions
                    status={item.status}
                    busy={busyId === item.id}
                    onPreview={() => setPreview({ kind: 'video', item })}
                    onTransition={(next, note) => handleTransition(item, next, note)}
                  />
                  <button type="button" onClick={() => startEdit(item)} className={btnGhost}><Edit3 className="w-3.5 h-3.5" /> Edit</button>
                  <ConfirmDeleteButton
                    label={`Delete ${item.title}`}
                    onConfirm={async () => {
                      try {
                        await deleteVideoEntry(item.id);
                        await onChanged();
                        onFeedback('Video deleted.');
                      } catch {
                        onFeedback('Could not delete video.', true);
                      }
                    }}
                  />
                </div>
              </div>
              {item.reviewNotes && (
                <p className="text-xs text-[#554B43] bg-[#FCF5E5] rounded-lg px-3 py-2">
                  <strong className="text-[#7D5D1E]">Review note:</strong> {item.reviewNotes}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <ContentPreviewModal target={preview} onClose={() => setPreview(null)} />
    </div>
  );
}

// -----------------------------------------------------------------------------
// 4. Resources Manager
// -----------------------------------------------------------------------------
export function ResourcesManager({
  adminUid,
  items,
  onChanged,
  onFeedback,
}: CommonProps & { items: StoredResourceItem[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ResourceType>('Books');
  const [description, setDescription] = useState('');
  const [availabilityLabel, setAvailabilityLabel] = useState('Free resource');
  const [externalUrl, setExternalUrl] = useState('');
  const [isFree, setIsFree] = useState(true);
  const [pendingVerification, setPendingVerification] = useState(false);
  const [status, setStatus] = useState<PublishStatus>('draft');
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewedByUid, setReviewedByUid] = useState('');
  const [filter, setFilter] = useState<ContentStatusFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewTarget | null>(null);

  const resetForm = () => {
    setEditing(null); setTitle(''); setType('Books'); setDescription('');
    setAvailabilityLabel('Free resource'); setExternalUrl(''); setIsFree(true);
    setPendingVerification(false); setStatus('draft'); setReviewNotes(''); setReviewedByUid('');
  };

  const startEdit = (item: StoredResourceItem) => {
    setEditing(item.id); setTitle(item.title); setType(item.type); setDescription(item.description);
    setAvailabilityLabel(item.availabilityLabel); setExternalUrl(item.externalUrl || '');
    setIsFree(item.isFree); setPendingVerification(item.pendingVerification); setStatus(item.status);
    setReviewNotes(item.reviewNotes || ''); setReviewedByUid(item.reviewedByUid || '');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2 || description.trim().length < 2) {
      onFeedback('Title and description are required.', true); return;
    }
    setSaving(true);
    try {
      await saveResourceItem(adminUid, {
        id: editing && editing !== 'new' ? editing : undefined,
        title, type, description, availabilityLabel, externalUrl,
        isFree, pendingVerification, pathwayIds: [], status, reviewNotes, reviewedByUid,
      });
      await onChanged();
      onFeedback('Resource saved.');
      resetForm();
    } catch {
      onFeedback('Could not save resource. External URL must start with https:// or be blank.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleTransition = async (item: StoredResourceItem, next: ContentStatus, note?: string) => {
    setBusyId(item.id);
    try {
      await transitionContentStatus('resources', item.id, adminUid, next, note);
      await onChanged();
      onFeedback(`Resource moved to ${next.replace('_', ' ')}.`);
    } catch {
      onFeedback('Could not update resource status.', true);
    } finally {
      setBusyId(null);
    }
  };

  const filteredItems = items.filter((item) => matchesStatusFilter(item.status, filter));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-2xl text-[#1F4020]">Resources ({items.length})</h2>
        {editing === null && (
          <button type="button" onClick={() => setEditing('new')} className={btnPrimary}><Plus className="w-3.5 h-3.5" /> New resource</button>
        )}
      </div>

      <StatusFilterPills items={items} active={filter} onChange={setFilter} />

      {editing !== null && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#C9AF7A]/70 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl text-[#1F4020]">{editing === 'new' ? 'Create resource' : 'Edit resource'}</h3>
            <button type="button" onClick={resetForm} className={btnGhost}><X className="w-3.5 h-3.5" /> Cancel</button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={labelCls}>Title *</label><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required /></div>
            <div><label className={labelCls}>Type</label><select className={inputCls} value={type} onChange={(e) => setType(e.target.value as ResourceType)}>{VALID_RESOURCE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
            <div><label className={labelCls}>Availability label</label><input className={inputCls} value={availabilityLabel} onChange={(e) => setAvailabilityLabel(e.target.value)} maxLength={80} /></div>
            <div><label className={labelCls}>Status</label><select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as PublishStatus)}>{VALID_CONTENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
          </div>
          <div><label className={labelCls}>Verified HTTPS external URL (optional)</label><input className={inputCls} value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} maxLength={500} placeholder="https://..." /></div>
          <div><label className={labelCls}>Description *</label><textarea rows={2} className={textareaCls} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={600} required /></div>
          <div className="flex flex-wrap gap-6 text-xs text-[#2B2621]">
            <label className="flex items-center gap-2"><input type="checkbox" checked={isFree} onChange={(e) => setIsFree(e.target.checked)} className="accent-[#1F4020]" /> Free resource</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={pendingVerification} onChange={(e) => setPendingVerification(e.target.checked)} className="accent-[#1F4020]" /> Pending verification</label>
          </div>
          <div><label className={labelCls}>Review notes (internal)</label><textarea rows={2} className={textareaCls} value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} maxLength={1000} /></div>
          <button type="submit" disabled={saving} className={btnPrimary}><Check className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save resource'}</button>
        </form>
      )}

      <div className="divide-y divide-[#E6DDC9] bg-white rounded-xl border border-[#C9AF7A]/60">
        {filteredItems.length === 0 && <p className="p-6 text-sm text-[#4A423A]">No resources match this filter.</p>}
        {filteredItems.map((item) => (
          <div key={item.id} className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={item.status} />
                  <span className="text-xs text-[#7D5D1E]">{item.type}</span>
                </div>
                <h3 className="font-serif text-xl text-[#1F4020] truncate">{item.title}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <WorkflowRowActions
                  status={item.status}
                  busy={busyId === item.id}
                  onPreview={() => setPreview({ kind: 'resource', item })}
                  onTransition={(next, note) => handleTransition(item, next, note)}
                />
                <button type="button" onClick={() => startEdit(item)} className={btnGhost}><Edit3 className="w-3.5 h-3.5" /> Edit</button>
                <ConfirmDeleteButton
                  label={`Delete ${item.title}`}
                  onConfirm={async () => {
                    try {
                      await deleteResourceItem(item.id);
                      await onChanged();
                      onFeedback('Resource deleted.');
                    } catch {
                      onFeedback('Could not delete resource.', true);
                    }
                  }}
                />
              </div>
            </div>
            {item.reviewNotes && (
              <p className="text-xs text-[#554B43] bg-[#FCF5E5] rounded-lg px-3 py-2">
                <strong className="text-[#7D5D1E]">Review note:</strong> {item.reviewNotes}
              </p>
            )}
          </div>
        ))}
      </div>

      <ContentPreviewModal target={preview} onClose={() => setPreview(null)} />
    </div>
  );
}

// -----------------------------------------------------------------------------
// 5. Support Directory Manager (all 17 fields + automatic expiry flagging)
// -----------------------------------------------------------------------------
type SupportFilterMode = 'all' | 'attention' | 'current' | 'draft_archived';

function statusBadgeProps(status: SupportEffectiveStatus): { label: string; className: string } {
  switch (status) {
    case 'expired_review_required':
      return {
        label: 'Expired — review required',
        className: 'text-[#8B3A2B] font-bold',
      };
    case 'needs_review':
      return {
        label: 'Needs review (hidden)',
        className: 'text-[#8B3A2B] font-semibold',
      };
    case 'published_due_soon':
      return {
        label: 'Published · review due within 30 days',
        className: 'text-[#7D5D1E] font-bold',
      };
    case 'published_current':
      return {
        label: 'Published · verified & current',
        className: 'text-[#1F4020] font-bold',
      };
    case 'archived':
      return {
        label: 'Archived (hidden)',
        className: 'text-[#4A423A]',
      };
    default:
      return {
        label: 'Draft (private)',
        className: 'text-[#7D5D1E]',
      };
  }
}

export function SupportManager({
  adminUid,
  items,
  onChanged,
  onFeedback,
}: CommonProps & { items: StoredSupportEntry[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [flaggingId, setFlaggingId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<SupportFilterMode>('all');

  const [organisation, setOrganisation] = useState('');
  const [country, setCountry] = useState('Kenya');
  const [category, setCategory] = useState<string>(VALID_SUPPORT_CATEGORIES[0]);
  const [serviceDescription, setServiceDescription] = useState('');
  const [telephone, setTelephone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [operatingHours, setOperatingHours] = useState('');
  const [eligibility, setEligibility] = useState('');
  const [languages, setLanguages] = useState('');
  const [cost, setCost] = useState('');
  const [tollFree, setTollFree] = useState<boolean | null>(null);
  const [verificationSource, setVerificationSource] = useState('');
  const [lastVerifiedDate, setLastVerifiedDate] = useState('');
  const [nextReviewDate, setNextReviewDate] = useState('');
  const [publicationStatus, setPublicationStatus] = useState<SupportPublicationStatus>('draft');
  const [verified, setVerified] = useState(false);
  const [notes, setNotes] = useState('');

  const resetForm = () => {
    setEditing(null);
    setOrganisation('');
    setCountry('Kenya');
    setCategory(VALID_SUPPORT_CATEGORIES[0]);
    setServiceDescription('');
    setTelephone('');
    setWhatsapp('');
    setEmail('');
    setWebsite('');
    setOperatingHours('');
    setEligibility('');
    setLanguages('');
    setCost('');
    setTollFree(null);
    setVerificationSource('');
    setLastVerifiedDate('');
    setNextReviewDate('');
    setPublicationStatus('draft');
    setVerified(false);
    setNotes('');
  };

  const startEdit = (item: StoredSupportEntry) => {
    setEditing(item.id);
    setOrganisation(item.organisation);
    setCountry(item.country);
    setCategory(item.category);
    setServiceDescription(item.serviceDescription);
    setTelephone(item.telephone);
    setWhatsapp(item.whatsapp);
    setEmail(item.email);
    setWebsite(item.website);
    setOperatingHours(item.operatingHours);
    setEligibility(item.eligibility);
    setLanguages(item.languages);
    setCost(item.cost);
    setTollFree(item.tollFree);
    setVerificationSource(item.verificationSource);
    setLastVerifiedDate(item.lastVerifiedDate);
    setNextReviewDate(item.nextReviewDate);
    setPublicationStatus(item.publicationStatus);
    setVerified(item.verified);
    setNotes(item.notes);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errMsg = validateSupportVerification({
      organisation,
      serviceDescription,
      telephone,
      whatsapp,
      email,
      website,
      verificationSource,
      lastVerifiedDate,
      nextReviewDate,
      publicationStatus,
      verified,
    });
    if (errMsg) {
      onFeedback(errMsg, true);
      return;
    }
    setSaving(true);
    try {
      await saveSupportEntry(adminUid, {
        id: editing && editing !== 'new' ? editing : undefined,
        organisation,
        country,
        category,
        serviceDescription,
        telephone,
        whatsapp,
        email,
        website,
        operatingHours,
        eligibility,
        languages,
        cost,
        tollFree,
        verificationSource,
        lastVerifiedDate,
        nextReviewDate,
        publicationStatus,
        verified,
        notes,
      });
      await onChanged();
      onFeedback(
        publicationStatus === 'published' && verified
          ? 'Verified and current support organisation published.'
          : 'Support entry saved privately.'
      );
      resetForm();
    } catch {
      onFeedback(
        'Could not save support entry. Ensure published entries include organisation, description, verification source, valid YYYY-MM-DD dates, and contact details.',
        true
      );
    } finally {
      setSaving(false);
    }
  };

  const enriched = items.map((item) => ({
    item,
    effective: getSupportEffectiveStatus(item),
  }));

  const expiredCount = enriched.filter((x) => x.effective === 'expired_review_required').length;
  const needsReviewCount = enriched.filter((x) => x.effective === 'needs_review').length;
  const dueSoonCount = enriched.filter((x) => x.effective === 'published_due_soon').length;
  const currentCount = enriched.filter(
    (x) => x.effective === 'published_current' || x.effective === 'published_due_soon'
  ).length;
  const attentionCount = expiredCount + needsReviewCount + dueSoonCount;

  const filteredItems = enriched.filter(({ effective }) => {
    if (filterMode === 'attention') {
      return (
        effective === 'expired_review_required' ||
        effective === 'needs_review' ||
        effective === 'published_due_soon'
      );
    }
    if (filterMode === 'current') {
      return effective === 'published_current' || effective === 'published_due_soon';
    }
    if (filterMode === 'draft_archived') {
      return effective === 'draft' || effective === 'archived';
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl text-[#1F4020]">Support Directory ({items.length})</h2>
          <p className="text-xs text-[#4A423A] mt-0.5">
            Only verified, published records with an active next review date appear publicly.
          </p>
        </div>
        {editing === null && (
          <button type="button" onClick={() => setEditing('new')} className={btnPrimary}>
            <Plus className="w-3.5 h-3.5" /> Add entry
          </button>
        )}
      </div>

      {(expiredCount > 0 || needsReviewCount > 0 || dueSoonCount > 0) && (
        <div
          role="alert"
          className="rounded-xl border border-[#8B3A2B]/40 bg-[#FDF2F0] px-5 py-4 flex items-start gap-3 text-sm text-[#6E2D21]"
        >
          <AlertTriangle className="w-5 h-5 text-[#8B3A2B] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-bold">Verification review alert</p>
            <p className="text-xs leading-relaxed">
              {expiredCount > 0 && (
                <span>
                  {expiredCount} {expiredCount === 1 ? 'entry has' : 'entries have'} expired and{' '}
                  {expiredCount === 1 ? 'is' : 'are'} automatically hidden from public display.{' '}
                </span>
              )}
              {needsReviewCount > 0 && (
                <span>
                  {needsReviewCount} {needsReviewCount === 1 ? 'entry is' : 'entries are'} flagged as
                  needs review.{' '}
                </span>
              )}
              {dueSoonCount > 0 && (
                <span>
                  {dueSoonCount} {dueSoonCount === 1 ? 'entry is' : 'entries are'} due for review
                  within 30 days.
                </span>
              )}
            </p>
          </div>
        </div>
      )}

      {editing !== null && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#C9AF7A]/70 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl text-[#1F4020]">
              {editing === 'new' ? 'Add support organisation' : 'Edit support organisation'}
            </h3>
            <button type="button" onClick={resetForm} className={btnGhost}>
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
          </div>

          <fieldset className="space-y-4">
            <legend className="text-xs uppercase tracking-[0.12em] text-[#7D5D1E] font-bold">
              Identity &amp; service
            </legend>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Organisation</label>
                <input
                  className={inputCls}
                  value={organisation}
                  onChange={(e) => setOrganisation(e.target.value)}
                  maxLength={200}
                />
              </div>
              <div>
                <label className={labelCls}>Country *</label>
                <input
                  className={inputCls}
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  maxLength={80}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>Category</label>
                <select
                  className={inputCls}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {VALID_SUPPORT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>Service description (required to publish)</label>
              <textarea
                rows={2}
                className={textareaCls}
                value={serviceDescription}
                onChange={(e) => setServiceDescription(e.target.value)}
                maxLength={600}
                placeholder="Briefly describe the support provided, who delivers it, and what callers can expect."
              />
            </div>
          </fieldset>

          <fieldset className="space-y-4 pt-4 border-t border-[#E6DDC9]">
            <legend className="text-xs uppercase tracking-[0.12em] text-[#7D5D1E] font-bold">
              Verified contact channels
            </legend>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Telephone</label>
                <input
                  className={inputCls}
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                  maxLength={60}
                />
              </div>
              <div>
                <label className={labelCls}>WhatsApp</label>
                <input
                  className={inputCls}
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  maxLength={60}
                />
              </div>
              <div>
                <label className={labelCls}>Email</label>
                <input
                  type="email"
                  className={inputCls}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={254}
                />
              </div>
              <div>
                <label className={labelCls}>Official Website (https://...)</label>
                <input
                  className={inputCls}
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  maxLength={500}
                  placeholder="https://..."
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-4 pt-4 border-t border-[#E6DDC9]">
            <legend className="text-xs uppercase tracking-[0.12em] text-[#7D5D1E] font-bold">
              Access, languages &amp; cost
            </legend>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Opening hours</label>
                <input
                  className={inputCls}
                  value={operatingHours}
                  onChange={(e) => setOperatingHours(e.target.value)}
                  maxLength={200}
                />
              </div>
              <div>
                <label className={labelCls}>Eligibility</label>
                <input
                  className={inputCls}
                  value={eligibility}
                  onChange={(e) => setEligibility(e.target.value)}
                  maxLength={300}
                />
              </div>
              <div>
                <label className={labelCls}>Languages</label>
                <input
                  className={inputCls}
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                  maxLength={200}
                  placeholder="e.g. English, Kiswahili"
                />
              </div>
              <div>
                <label className={labelCls}>Cost where known</label>
                <input
                  className={inputCls}
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  maxLength={160}
                  placeholder="e.g. Free, low-cost, or standard network rates"
                />
              </div>
              <div>
                <label className={labelCls}>Toll-free status (where verified)</label>
                <select
                  className={inputCls}
                  value={tollFree === true ? 'yes' : tollFree === false ? 'no' : 'unknown'}
                  onChange={(e) =>
                    setTollFree(
                      e.target.value === 'yes' ? true : e.target.value === 'no' ? false : null
                    )
                  }
                >
                  <option value="unknown">Not confirmed</option>
                  <option value="yes">Toll-free (verified)</option>
                  <option value="no">Standard charges may apply</option>
                </select>
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-4 pt-4 border-t border-[#E6DDC9]">
            <legend className="text-xs uppercase tracking-[0.12em] text-[#7D5D1E] font-bold">
              Verification &amp; publication status
            </legend>
            <div>
              <label className={labelCls}>Source of verification (required to publish)</label>
              <input
                className={inputCls}
                value={verificationSource}
                onChange={(e) => setVerificationSource(e.target.value)}
                maxLength={300}
                placeholder="Official https:// URL or direct confirmation record"
              />
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#4A423A]">Date last verified</label>
                  <button
                    type="button"
                    onClick={() => setLastVerifiedDate(getTodayIsoDate())}
                    className="text-[11px] text-[#1F4020] underline cursor-pointer"
                  >
                    Today
                  </button>
                </div>
                <input
                  type="date"
                  className={inputCls}
                  value={lastVerifiedDate}
                  onChange={(e) => setLastVerifiedDate(e.target.value)}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#4A423A]">Next review date</label>
                  <span className="inline-flex gap-2">
                    <button
                      type="button"
                      onClick={() => setNextReviewDate(addMonthsIso(lastVerifiedDate, 6))}
                      className="text-[11px] text-[#1F4020] underline cursor-pointer"
                    >
                      +6 mo
                    </button>
                    <button
                      type="button"
                      onClick={() => setNextReviewDate(addMonthsIso(lastVerifiedDate, 12))}
                      className="text-[11px] text-[#1F4020] underline cursor-pointer"
                    >
                      +1 yr
                    </button>
                  </span>
                </div>
                <input
                  type="date"
                  className={inputCls}
                  value={nextReviewDate}
                  onChange={(e) => setNextReviewDate(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Publication status</label>
                <select
                  className={inputCls}
                  value={publicationStatus}
                  onChange={(e) =>
                    setPublicationStatus(e.target.value as SupportPublicationStatus)
                  }
                >
                  {VALID_SUPPORT_STATUSES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>Notes (optional)</label>
              <textarea
                rows={2}
                className={textareaCls}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={600}
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-[#1F4020]">
              <input
                type="checkbox"
                checked={verified}
                onChange={(e) => setVerified(e.target.checked)}
                className="accent-[#1F4020]"
              />
              I have directly verified this organisation&apos;s contact details, source, and review
              schedule.
            </label>
          </fieldset>

          <button type="submit" disabled={saving} className={btnPrimary}>
            <Check className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save support entry'}
          </button>
        </form>
      )}

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['all', `All (${items.length})`],
            ['attention', `Review needed (${attentionCount})`],
            ['current', `Published & current (${currentCount})`],
            [
              'draft_archived',
              `Draft / Archived (${items.length - currentCount - expiredCount - needsReviewCount})`,
            ],
          ] as [SupportFilterMode, string][]
        ).map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            onClick={() => setFilterMode(mode)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              filterMode === mode
                ? 'bg-[#566B50] text-white'
                : 'bg-[#F7F2E7] text-[#2B2621] border border-[#C9AF7A]/60 hover:bg-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="divide-y divide-[#E6DDC9] bg-white rounded-xl border border-[#C9AF7A]/60">
        {filteredItems.length === 0 && (
          <p className="p-6 text-sm text-[#4A423A]">
            {items.length === 0
              ? 'No support entries recorded yet. No unverified numbers are published.'
              : 'No support entries match the selected filter.'}
          </p>
        )}
        {filteredItems.map(({ item, effective }) => {
          const badge = statusBadgeProps(effective);
          const canFlag =
            item.publicationStatus === 'published' || effective === 'expired_review_required';
          return (
            <div
              key={item.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-xs text-[#4A423A]">
                  <span className={badge.className}>{badge.label}</span> · {item.country} ·{' '}
                  {item.category}
                </p>
                <h3 className="font-serif text-xl text-[#1F4020] truncate">
                  {item.organisation || 'Unnamed draft entry'}
                </h3>
                <p className="text-[11px] text-[#4A423A]/85 tabular-nums">
                  Last verified: {item.lastVerifiedDate || '—'} · Next review:{' '}
                  {item.nextReviewDate || '—'}
                  {item.verificationSource ? ` · Source recorded` : ' · Source missing'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {canFlag && item.publicationStatus !== 'needs_review' && (
                  <button
                    type="button"
                    disabled={flaggingId === item.id}
                    onClick={async () => {
                      setFlaggingId(item.id);
                      try {
                        await flagSupportEntryForReview(adminUid, item);
                        await onChanged();
                        onFeedback(
                          'Entry flagged for review and immediately removed from public display.'
                        );
                      } catch {
                        onFeedback('Could not flag entry for review.', true);
                      } finally {
                        setFlaggingId(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#8B3A2B]/40 text-[#8B3A2B] hover:bg-[#FDF2F0] text-xs font-medium cursor-pointer disabled:opacity-60"
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{flaggingId === item.id ? 'Flagging...' : 'Flag for review'}</span>
                  </button>
                )}
                <button type="button" onClick={() => startEdit(item)} className={btnGhost}>
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <ConfirmDeleteButton
                  label={`Delete ${item.organisation || 'entry'}`}
                  onConfirm={async () => {
                    try {
                      await deleteSupportEntry(item.id);
                      await onChanged();
                      onFeedback('Support entry deleted.');
                    } catch {
                      onFeedback('Could not delete support entry.', true);
                    }
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
