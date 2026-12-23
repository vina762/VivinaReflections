import { useState, type ChangeEvent, type FormEvent } from 'react';
import { getDownloadURL, ref as storageRef, uploadBytesResumable } from 'firebase/storage';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  BlogCategory,
  ContentStatus,
  JournalItem,
  MediaAssetType,
  SiteSettings,
} from '../../types';
import { storage } from '../../firebase/config';
import {
  deleteJournal,
  deleteMediaAsset,
  deleteReflectionExercise,
  saveJournal,
  saveMediaAsset,
  saveReflectionExercise,
  saveSiteSettings,
  transitionContentStatus,
  type StoredArticle,
  type StoredAudioEpisode,
  type StoredJournal,
  type StoredMediaAsset,
  type StoredReflectionExercise,
  type StoredResourceItem,
  type StoredSupportEntry,
  type StoredVideoEntry,
  type WorkflowCollection,
} from '../../firebase/contentService';
import {
  PATTERNS,
  VALID_BLOG_CATEGORIES,
  VALID_CONTENT_STATUSES,
  VALID_JOURNAL_TIERS,
  VALID_MEDIA_TYPES,
} from '../../firebase/validators';
import {
  matchesStatusFilter,
  type ContentStatusFilter,
} from '../../utils/reviewWorkflow';
import { getSupportEffectiveStatus, needsAdminAttention } from '../../utils/supportVerification';
import { safeHttpsUrl, safeImageUrl } from '../../utils/url';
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
          className="h-8 px-2.5 rounded-lg bg-[#8B3A2B] hover:bg-[#722E21] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
        >
          {busy ? 'Deleting…' : 'Confirm'}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="h-8 px-2.5 rounded-lg border border-[#C9AF7A]/70 text-xs text-[#2B2621] cursor-pointer"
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
      className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-[#C9AF7A]/70 hover:bg-[#FDF2F0] cursor-pointer"
      aria-label={label}
    >
      <Trash2 className="w-3.5 h-3.5 text-[#8B3A2B]" aria-hidden="true" />
    </button>
  );
}

// -----------------------------------------------------------------------------
// 1. Journals Manager
// -----------------------------------------------------------------------------
export function JournalsManager({
  adminUid,
  items,
  onChanged,
  onFeedback,
}: CommonProps & { items: StoredJournal[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<ContentStatusFilter>('all');
  const [preview, setPreview] = useState<PreviewTarget | null>(null);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [tier, setTier] = useState<JournalItem['tier']>('free');
  const [availabilityLabel, setAvailabilityLabel] = useState('Free Now');
  const [formatLabel, setFormatLabel] = useState('Digital PDF');
  const [imageUrl, setImageUrl] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [promptsText, setPromptsText] = useState('');
  const [featured, setFeatured] = useState(false);
  const [status, setStatus] = useState<ContentStatus>('draft');
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewedByUid, setReviewedByUid] = useState('');

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setSubtitle('');
    setDescription('');
    setTier('free');
    setAvailabilityLabel('Free Now');
    setFormatLabel('Digital PDF');
    setImageUrl('');
    setDownloadUrl('');
    setPromptsText('');
    setFeatured(false);
    setStatus('draft');
    setReviewNotes('');
    setReviewedByUid('');
  };

  const startEdit = (item: StoredJournal) => {
    setEditing(item.id);
    setTitle(item.title);
    setSubtitle(item.subtitle || '');
    setDescription(item.description);
    setTier(item.tier);
    setAvailabilityLabel(item.availabilityLabel);
    setFormatLabel(item.formatLabel);
    setImageUrl(item.imageUrl || '');
    setDownloadUrl(item.downloadUrl || '');
    setPromptsText((item.prompts || []).join('\n'));
    setFeatured(item.featured);
    setStatus(item.status);
    setReviewNotes(item.reviewNotes || '');
    setReviewedByUid(item.reviewedByUid || '');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2 || description.trim().length < 2) {
      onFeedback('Title and description are required.', true);
      return;
    }
    if (downloadUrl.trim() && !safeHttpsUrl(downloadUrl)) {
      onFeedback('Download URL must start with https:// or be left blank.', true);
      return;
    }
    setSaving(true);
    try {
      await saveJournal(adminUid, {
        id: editing && editing !== 'new' ? editing : undefined,
        title,
        subtitle,
        description,
        tier,
        availabilityLabel,
        formatLabel,
        imageUrl,
        downloadUrl,
        prompts: promptsText.split('\n').map((p) => p.trim()).filter(Boolean),
        featured,
        status,
        reviewNotes,
        reviewedByUid,
      });
      await onChanged();
      onFeedback('Journal saved.');
      resetForm();
    } catch {
      onFeedback('Could not save journal. Check URLs and field lengths.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleTransition = async (item: StoredJournal, next: ContentStatus, note?: string) => {
    setBusyId(item.id);
    try {
      await transitionContentStatus('journals', item.id, adminUid, next, note);
      await onChanged();
      onFeedback(`Journal moved to ${next.replace('_', ' ')}.`);
    } catch {
      onFeedback('Could not update journal status.', true);
    } finally {
      setBusyId(null);
    }
  };

  const filtered = items.filter((item) => matchesStatusFilter(item.status, filter));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-serif text-2xl text-[#1F4020]">Journals ({items.length})</h2>
        {editing === null && (
          <button type="button" onClick={() => setEditing('new')} className={btnPrimary}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" /> New journal
          </button>
        )}
      </div>

      <StatusFilterPills items={items} active={filter} onChange={setFilter} />

      {editing !== null && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#C9AF7A]/70 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl text-[#1F4020]">
              {editing === 'new' ? 'Create journal' : 'Edit journal'}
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
              <label className={labelCls}>Subtitle</label>
              <input className={inputCls} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={200} />
            </div>
            <div>
              <label className={labelCls}>Tier</label>
              <select className={inputCls} value={tier} onChange={(e) => setTier(e.target.value as JournalItem['tier'])}>
                {VALID_JOURNAL_TIERS.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Workflow status</label>
              <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as ContentStatus)}>
                {VALID_CONTENT_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Availability label</label>
              <input className={inputCls} value={availabilityLabel} onChange={(e) => setAvailabilityLabel(e.target.value)} maxLength={80} />
            </div>
            <div>
              <label className={labelCls}>Format label</label>
              <input className={inputCls} value={formatLabel} onChange={(e) => setFormatLabel(e.target.value)} maxLength={120} />
            </div>
            <div>
              <label className={labelCls}>Cover image URL (https:// or /assets/...)</label>
              <input className={inputCls} value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} maxLength={500} />
            </div>
            <div>
              <label className={labelCls}>Download URL (optional https://)</label>
              <input className={inputCls} value={downloadUrl} onChange={(e) => setDownloadUrl(e.target.value)} maxLength={500} placeholder="https://..." />
            </div>
          </div>
          <div>
            <label className={labelCls}>Description *</label>
            <textarea rows={3} className={textareaCls} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={600} required />
          </div>
          <div>
            <label className={labelCls}>Sample prompts (one per line, up to 20)</label>
            <textarea rows={4} className={textareaCls} value={promptsText} onChange={(e) => setPromptsText(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Review notes (internal)</label>
            <textarea rows={2} className={textareaCls} value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} maxLength={1000} />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#2B2621]">
            <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="accent-[#1F4020]" />
            Mark as featured journal
          </label>
          <button type="submit" disabled={saving} className={btnPrimary}>
            <Check className="w-3.5 h-3.5" aria-hidden="true" /> {saving ? 'Saving…' : 'Save journal'}
          </button>
        </form>
      )}

      <div className="divide-y divide-[#E6DDC9] bg-white rounded-xl border border-[#C9AF7A]/60">
        {filtered.length === 0 && (
          <p className="p-6 text-sm text-[#4A423A]">No journals match this filter.</p>
        )}
        {filtered.map((item) => (
          <div key={item.id} className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={item.status} />
                  <span className="text-xs text-[#7D5D1E]">
                    {item.availabilityLabel} · {item.formatLabel}
                  </span>
                </div>
                <h3 className="font-serif text-xl text-[#1F4020] truncate">{item.title}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <WorkflowRowActions
                  status={item.status}
                  busy={busyId === item.id}
                  onPreview={() => setPreview({ kind: 'journal', item })}
                  onTransition={(next, note) => handleTransition(item, next, note)}
                />
                <button type="button" onClick={() => startEdit(item)} className={btnGhost}>
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" /> Edit
                </button>
                <ConfirmDeleteButton
                  label={`Delete ${item.title}`}
                  onConfirm={async () => {
                    try {
                      await deleteJournal(item.id);
                      await onChanged();
                      onFeedback('Journal deleted.');
                    } catch {
                      onFeedback('Could not delete journal.', true);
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
// 2. Reflection Exercises Manager
// -----------------------------------------------------------------------------
export function ReflectionExercisesManager({
  adminUid,
  items,
  onChanged,
  onFeedback,
}: CommonProps & { items: StoredReflectionExercise[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<ContentStatusFilter>('all');
  const [preview, setPreview] = useState<PreviewTarget | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BlogCategory | ''>('Understanding Yourself');
  const [prompt, setPrompt] = useState('');
  const [guidance, setGuidance] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(10);
  const [status, setStatus] = useState<ContentStatus>('draft');
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewedByUid, setReviewedByUid] = useState('');

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setCategory('Understanding Yourself');
    setPrompt('');
    setGuidance('');
    setEstimatedMinutes(10);
    setStatus('draft');
    setReviewNotes('');
    setReviewedByUid('');
  };

  const startEdit = (item: StoredReflectionExercise) => {
    setEditing(item.id);
    setTitle(item.title);
    setCategory(item.category || '');
    setPrompt(item.prompt);
    setGuidance(item.guidance);
    setEstimatedMinutes(item.estimatedMinutes);
    setStatus(item.status);
    setReviewNotes(item.reviewNotes || '');
    setReviewedByUid(item.reviewedByUid || '');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2 || prompt.trim().length < 5) {
      onFeedback('Title and reflection prompt are required.', true);
      return;
    }
    setSaving(true);
    try {
      await saveReflectionExercise(adminUid, {
        id: editing && editing !== 'new' ? editing : undefined,
        title,
        category: category || undefined,
        prompt,
        guidance,
        estimatedMinutes,
        pathwayIds: [],
        status,
        reviewNotes,
        reviewedByUid,
      });
      await onChanged();
      onFeedback('Reflection exercise saved.');
      resetForm();
    } catch {
      onFeedback('Could not save reflection exercise. Check field lengths.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleTransition = async (item: StoredReflectionExercise, next: ContentStatus, note?: string) => {
    setBusyId(item.id);
    try {
      await transitionContentStatus('reflection_exercises', item.id, adminUid, next, note);
      await onChanged();
      onFeedback(`Exercise moved to ${next.replace('_', ' ')}.`);
    } catch {
      onFeedback('Could not update exercise status.', true);
    } finally {
      setBusyId(null);
    }
  };

  const filtered = items.filter((item) => matchesStatusFilter(item.status, filter));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-serif text-2xl text-[#1F4020]">Reflection Exercises ({items.length})</h2>
        {editing === null && (
          <button type="button" onClick={() => setEditing('new')} className={btnPrimary}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" /> New exercise
          </button>
        )}
      </div>

      <StatusFilterPills items={items} active={filter} onChange={setFilter} />

      {editing !== null && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#C9AF7A]/70 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl text-[#1F4020]">
              {editing === 'new' ? 'Create reflection exercise' : 'Edit reflection exercise'}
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
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as BlogCategory | '')}>
                <option value="">General</option>
                {VALID_BLOG_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Estimated minutes</label>
              <input type="number" min={1} max={60} className={inputCls} value={estimatedMinutes} onChange={(e) => setEstimatedMinutes(Number(e.target.value) || 10)} />
            </div>
            <div>
              <label className={labelCls}>Workflow status</label>
              <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as ContentStatus)}>
                {VALID_CONTENT_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Reflection prompt *</label>
            <textarea rows={3} className={textareaCls} value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={800} required />
          </div>
          <div>
            <label className={labelCls}>Gentle guidance (optional)</label>
            <textarea rows={3} className={textareaCls} value={guidance} onChange={(e) => setGuidance(e.target.value)} maxLength={1500} />
          </div>
          <div>
            <label className={labelCls}>Review notes (internal)</label>
            <textarea rows={2} className={textareaCls} value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} maxLength={1000} />
          </div>
          <button type="submit" disabled={saving} className={btnPrimary}>
            <Check className="w-3.5 h-3.5" aria-hidden="true" /> {saving ? 'Saving…' : 'Save exercise'}
          </button>
        </form>
      )}

      <div className="divide-y divide-[#E6DDC9] bg-white rounded-xl border border-[#C9AF7A]/60">
        {filtered.length === 0 && (
          <p className="p-6 text-sm text-[#4A423A]">No reflection exercises match this filter.</p>
        )}
        {filtered.map((item) => (
          <div key={item.id} className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={item.status} />
                  <span className="text-xs text-[#7D5D1E]">
                    {item.category || 'General'} · ~{item.estimatedMinutes} min
                  </span>
                </div>
                <h3 className="font-serif text-xl text-[#1F4020] truncate">{item.title}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <WorkflowRowActions
                  status={item.status}
                  busy={busyId === item.id}
                  onPreview={() => setPreview({ kind: 'exercise', item })}
                  onTransition={(next, note) => handleTransition(item, next, note)}
                />
                <button type="button" onClick={() => startEdit(item)} className={btnGhost}>
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" /> Edit
                </button>
                <ConfirmDeleteButton
                  label={`Delete ${item.title}`}
                  onConfirm={async () => {
                    try {
                      await deleteReflectionExercise(item.id);
                      await onChanged();
                      onFeedback('Reflection exercise deleted.');
                    } catch {
                      onFeedback('Could not delete reflection exercise.', true);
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
// 3. Media Library Manager (Admin-only records + Firebase Storage upload)
// -----------------------------------------------------------------------------
export function MediaLibraryManager({
  adminUid,
  items,
  onChanged,
  onFeedback,
}: CommonProps & { items: StoredMediaAsset[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [assetType, setAssetType] = useState<MediaAssetType>('image');
  const [url, setUrl] = useState('');
  const [storagePath, setStoragePath] = useState('');
  const [altText, setAltText] = useState('');
  const [caption, setCaption] = useState('');
  const [mimeType, setMimeType] = useState('');
  const [sizeBytes, setSizeBytes] = useState(0);
  const [status, setStatus] = useState<'draft' | 'published' | 'archived'>('published');
  const [filterType, setFilterType] = useState<'all' | MediaAssetType | 'archived'>('all');

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setAssetType('image');
    setUrl('');
    setStoragePath('');
    setAltText('');
    setCaption('');
    setMimeType('');
    setSizeBytes(0);
    setStatus('published');
    setUploading(false);
    setUploadPct(0);
    setUploadError(null);
  };

  const startEdit = (item: StoredMediaAsset) => {
    setEditing(item.id);
    setTitle(item.title);
    setAssetType(item.assetType);
    setUrl(item.url);
    setStoragePath(item.storagePath || '');
    setAltText(item.altText);
    setCaption(item.caption);
    setMimeType(item.mimeType);
    setSizeBytes(item.sizeBytes);
    setStatus(item.status);
    setUploadError(null);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    if (file.size > 50 * 1024 * 1024) {
      setUploadError('File exceeds the 50 MB upload limit.');
      e.target.value = '';
      return;
    }

    const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]/g, '-').slice(0, 80);
    const path = `media_library/${Date.now()}-${safeName}`;
    const targetRef = storageRef(storage, path);

    if (file.type.startsWith('image/')) setAssetType('image');
    else if (file.type.startsWith('audio/')) setAssetType('audio');
    else setAssetType('document');

    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 120));
    }
    setMimeType(file.type || 'application/octet-stream');
    setSizeBytes(file.size);
    setStoragePath(path);

    setUploading(true);
    setUploadPct(0);
    try {
      const task = uploadBytesResumable(targetRef, file, {
        contentType: file.type || 'application/octet-stream',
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
              resolve(await getDownloadURL(task.snapshot.ref));
            } catch (urlErr) {
              reject(urlErr);
            }
          }
        );
      });
      setUrl(downloadUrl);
      onFeedback('File uploaded. Review metadata and click Save asset.');
    } catch {
      setUploadError(
        'Direct upload requires Firebase Storage rules to be enabled for admins in the Firebase Console. You can also register an existing HTTPS URL below.'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validUrl = safeImageUrl(url) || safeHttpsUrl(url);
    if (title.trim().length < 2 || !validUrl) {
      onFeedback('Title and a valid https:// or /assets/ URL are required.', true);
      return;
    }
    setSaving(true);
    try {
      await saveMediaAsset(adminUid, {
        id: editing && editing !== 'new' ? editing : undefined,
        title,
        assetType,
        url: validUrl,
        storagePath,
        altText,
        caption,
        mimeType,
        sizeBytes,
        status,
      });
      await onChanged();
      onFeedback('Media asset saved.');
      resetForm();
    } catch {
      onFeedback('Could not save media asset. Check URL format and permissions.', true);
    } finally {
      setSaving(false);
    }
  };

  const filtered = items.filter((item) => {
    if (filterType === 'all') return true;
    if (filterType === 'archived') return item.status === 'archived';
    return item.assetType === filterType && item.status !== 'archived';
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl text-[#1F4020]">Media Library ({items.length})</h2>
          <p className="text-xs text-[#4A423A] mt-0.5">
            Private administrator catalogue of images, audio recordings, and documents.
          </p>
        </div>
        {editing === null && (
          <button type="button" onClick={() => setEditing('new')} className={btnPrimary}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add media asset
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', 'image', 'audio', 'document', 'archived'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={`h-8 px-3 rounded-full text-xs font-medium border cursor-pointer capitalize ${
              filterType === t
                ? 'bg-[#1F4020] text-white border-[#1F4020]'
                : 'bg-[#FAF6EE] text-[#2B2621] border-[#C9AF7A]/60 hover:bg-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {editing !== null && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#C9AF7A]/70 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl text-[#1F4020]">
              {editing === 'new' ? 'Add media asset' : 'Edit media asset'}
            </h3>
            <button type="button" onClick={resetForm} className={btnGhost}>
              <X className="w-3.5 h-3.5" aria-hidden="true" /> Cancel
            </button>
          </div>

          <div className="rounded-xl bg-[#FAF6EE] border border-[#C9AF7A]/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#1F4020]">Upload to Firebase Storage</p>
                <p className="text-[11px] text-[#4A423A]">Images, audio, or PDF documents up to 50 MB.</p>
              </div>
              <label className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium cursor-pointer">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{uploading ? `Uploading ${uploadPct}%…` : 'Choose file'}</span>
                <input type="file" onChange={handleFileUpload} disabled={uploading} className="sr-only" />
              </label>
            </div>
            {uploading && (
              <div className="h-1.5 rounded-full bg-[#E6DDC9] overflow-hidden">
                <div className="h-full bg-[#1F4020] transition-all" style={{ width: `${uploadPct}%` }} />
              </div>
            )}
            {uploadError && <p role="alert" className="text-xs text-[#8B3A2B]">{uploadError}</p>}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Title *</label>
              <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required />
            </div>
            <div>
              <label className={labelCls}>Asset type</label>
              <select className={inputCls} value={assetType} onChange={(e) => setAssetType(e.target.value as MediaAssetType)}>
                {VALID_MEDIA_TYPES.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>HTTPS or /assets/ URL *</label>
              <input className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} maxLength={500} required placeholder="https://..." />
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as 'draft' | 'published' | 'archived')}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Alt text (for accessibility)</label>
              <input className={inputCls} value={altText} onChange={(e) => setAltText(e.target.value)} maxLength={300} />
            </div>
            <div>
              <label className={labelCls}>Caption (optional)</label>
              <input className={inputCls} value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={400} />
            </div>
          </div>

          <button type="submit" disabled={saving || uploading} className={btnPrimary}>
            <Check className="w-3.5 h-3.5" aria-hidden="true" /> {saving ? 'Saving…' : 'Save asset'}
          </button>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#C9AF7A]/60 p-6 text-sm text-[#4A423A]">
          No media assets recorded for this filter yet.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const imgSrc = item.assetType === 'image' ? safeImageUrl(item.url) : null;
            const audioSrc = item.assetType === 'audio' ? safeHttpsUrl(item.url) : null;
            return (
              <article key={item.id} className="bg-white rounded-xl border border-[#C9AF7A]/60 overflow-hidden flex flex-col">
                {imgSrc ? (
                  <img src={imgSrc} alt={item.altText || item.title} className="w-full h-40 object-cover bg-[#FAF6EE]" />
                ) : (
                  <div className="p-4 bg-[#FAF6EE] border-b border-[#E6DDC9]">
                    <p className="text-xs uppercase tracking-wider text-[#7D5D1E] font-bold mb-2">
                      {item.assetType}
                    </p>
                    {audioSrc && <audio controls src={audioSrc} className="w-full" />}
                  </div>
                )}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#7D5D1E]">
                      {item.assetType} · {item.status}
                    </p>
                    <h3 className="font-serif text-lg text-[#1F4020] leading-snug mt-0.5">{item.title}</h3>
                    {item.caption && <p className="text-xs text-[#4A423A] mt-1">{item.caption}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E6DDC9]">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(item.url);
                          setCopiedId(item.id);
                          window.setTimeout(() => setCopiedId(null), 2000);
                        } catch {
                          onFeedback('Could not copy URL automatically.', true);
                        }
                      }}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#C9AF7A]/70 text-xs text-[#2B2621] hover:bg-[#F7F2E7] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copiedId === item.id ? 'Copied' : 'Copy URL'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#C9AF7A]/70 text-xs text-[#2B2621] hover:bg-[#F7F2E7] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" /> Edit
                    </button>
                    <ConfirmDeleteButton
                      label={`Delete ${item.title}`}
                      onConfirm={async () => {
                        try {
                          await deleteMediaAsset(item.id);
                          await onChanged();
                          onFeedback('Media asset removed.');
                        } catch {
                          onFeedback('Could not remove media asset.', true);
                        }
                      }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

// -----------------------------------------------------------------------------
// 4. Website Settings Manager
// -----------------------------------------------------------------------------
export function WebsiteSettingsManager({
  adminUid,
  initialSettings,
  onChanged,
  onFeedback,
}: CommonProps & { initialSettings: SiteSettings }) {
  const [form, setForm] = useState<SiteSettings>(initialSettings);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.contactEmail.trim() && !PATTERNS.email.test(form.contactEmail.trim())) {
      onFeedback('Contact email must be a valid email address or left blank.', true);
      return;
    }
    for (const [label, value] of [
      ['Instagram URL', form.instagramUrl],
      ['YouTube URL', form.youtubeUrl],
      ['Podcast URL', form.podcastUrl],
    ] as const) {
      if (value.trim() && !safeHttpsUrl(value)) {
        onFeedback(`${label} must start with https:// or be left blank.`, true);
        return;
      }
    }
    setSaving(true);
    try {
      await saveSiteSettings(adminUid, form);
      await onChanged();
      onFeedback('Website settings saved and applied.');
    } catch {
      onFeedback('Could not save website settings. Check field lengths and URLs.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#C9AF7A]/70 p-6 sm:p-8 space-y-6 max-w-4xl">
      <div>
        <h2 className="font-serif text-2xl text-[#1F4020]">Website Settings</h2>
        <p className="text-xs text-[#4A423A] mt-1">
          Changes apply publicly across the footer, announcement bar, and support guidance header. Leave contact email and social links blank until ready.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Site title *</label>
          <input className={inputCls} value={form.siteTitle} onChange={(e) => setForm({ ...form, siteTitle: e.target.value })} maxLength={100} required />
        </div>
        <div>
          <label className={labelCls}>Public contact email (optional)</label>
          <input type="email" className={inputCls} value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} maxLength={254} placeholder="hello@example.com" />
        </div>
      </div>

      <div>
        <label className={labelCls}>Tagline</label>
        <input className={inputCls} value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} maxLength={200} />
      </div>

      <div>
        <label className={labelCls}>Central footer message</label>
        <textarea rows={2} className={textareaCls} value={form.centralMessage} onChange={(e) => setForm({ ...form, centralMessage: e.target.value })} maxLength={400} />
      </div>

      <div>
        <label className={labelCls}>Default SEO description</label>
        <textarea rows={2} className={textareaCls} value={form.seoDescription} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} maxLength={320} />
      </div>

      <div className="rounded-xl bg-[#FAF6EE] border border-[#C9AF7A]/60 p-4 space-y-3">
        <label className="flex items-center gap-2 text-xs font-semibold text-[#1F4020]">
          <input
            type="checkbox"
            checked={form.announcementEnabled}
            onChange={(e) => setForm({ ...form, announcementEnabled: e.target.checked })}
            className="accent-[#1F4020]"
          />
          Show calm announcement banner (never displayed on crisis support page)
        </label>
        <input
          className={inputCls}
          value={form.announcementText}
          onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
          maxLength={300}
          placeholder="Optional announcement message…"
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Support emergency heading</label>
          <input className={inputCls} value={form.emergencyBannerHeading} onChange={(e) => setForm({ ...form, emergencyBannerHeading: e.target.value })} maxLength={120} />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>Support emergency note</label>
          <textarea rows={2} className={textareaCls} value={form.emergencyBannerNote} onChange={(e) => setForm({ ...form, emergencyBannerNote: e.target.value })} maxLength={600} />
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className={labelCls}>Instagram URL (https://)</label>
          <input className={inputCls} value={form.instagramUrl} onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })} maxLength={500} placeholder="https://..." />
        </div>
        <div>
          <label className={labelCls}>YouTube URL (https://)</label>
          <input className={inputCls} value={form.youtubeUrl} onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })} maxLength={500} placeholder="https://..." />
        </div>
        <div>
          <label className={labelCls}>Podcast URL (https://)</label>
          <input className={inputCls} value={form.podcastUrl} onChange={(e) => setForm({ ...form, podcastUrl: e.target.value })} maxLength={500} placeholder="https://..." />
        </div>
      </div>

      <button type="submit" disabled={saving} className={btnPrimary}>
        <Check className="w-3.5 h-3.5" aria-hidden="true" /> {saving ? 'Saving…' : 'Save website settings'}
      </button>
    </form>
  );
}

// -----------------------------------------------------------------------------
// 5. Consolidated Review Queue Panel
// -----------------------------------------------------------------------------
export function ReviewQueuePanel({
  adminUid,
  articles,
  audio,
  videos,
  journals,
  exercises,
  resources,
  support,
  onOpenSupport,
  onChanged,
  onFeedback,
}: CommonProps & {
  articles: StoredArticle[];
  audio: StoredAudioEpisode[];
  videos: StoredVideoEntry[];
  journals: StoredJournal[];
  exercises: StoredReflectionExercise[];
  resources: StoredResourceItem[];
  support: StoredSupportEntry[];
  onOpenSupport: () => void;
}) {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [returningKey, setReturningKey] = useState<string | null>(null);
  const [returnNote, setReturnNote] = useState('');
  const [preview, setPreview] = useState<PreviewTarget | null>(null);

  const editorialQueue: {
    key: string;
    collection: WorkflowCollection;
    id: string;
    typeLabel: string;
    title: string;
    reviewNotes?: string;
    previewTarget: PreviewTarget;
  }[] = [
    ...articles.filter((i) => i.status === 'in_review').map((item) => ({
      key: `articles:${item.id}`,
      collection: 'articles' as WorkflowCollection,
      id: item.id,
      typeLabel: 'Article',
      title: item.title,
      reviewNotes: item.reviewNotes,
      previewTarget: { kind: 'article', item } as PreviewTarget,
    })),
    ...audio.filter((i) => i.status === 'in_review').map((item) => ({
      key: `audio_episodes:${item.id}`,
      collection: 'audio_episodes' as WorkflowCollection,
      id: item.id,
      typeLabel: 'Audio episode',
      title: item.title,
      reviewNotes: item.reviewNotes,
      previewTarget: { kind: 'audio', item } as PreviewTarget,
    })),
    ...videos.filter((i) => i.status === 'in_review').map((item) => ({
      key: `videos:${item.id}`,
      collection: 'videos' as WorkflowCollection,
      id: item.id,
      typeLabel: 'Video',
      title: item.title,
      reviewNotes: item.reviewNotes,
      previewTarget: { kind: 'video', item } as PreviewTarget,
    })),
    ...journals.filter((i) => i.status === 'in_review').map((item) => ({
      key: `journals:${item.id}`,
      collection: 'journals' as WorkflowCollection,
      id: item.id,
      typeLabel: 'Journal',
      title: item.title,
      reviewNotes: item.reviewNotes,
      previewTarget: { kind: 'journal', item } as PreviewTarget,
    })),
    ...exercises.filter((i) => i.status === 'in_review').map((item) => ({
      key: `reflection_exercises:${item.id}`,
      collection: 'reflection_exercises' as WorkflowCollection,
      id: item.id,
      typeLabel: 'Reflection exercise',
      title: item.title,
      reviewNotes: item.reviewNotes,
      previewTarget: { kind: 'exercise', item } as PreviewTarget,
    })),
    ...resources.filter((i) => i.status === 'in_review').map((item) => ({
      key: `resources:${item.id}`,
      collection: 'resources' as WorkflowCollection,
      id: item.id,
      typeLabel: 'Resource',
      title: item.title,
      reviewNotes: item.reviewNotes,
      previewTarget: { kind: 'resource', item } as PreviewTarget,
    })),
  ];

  const supportQueue = support.filter((entry) => needsAdminAttention(entry));

  const runTransition = async (
    key: string,
    collectionName: WorkflowCollection,
    id: string,
    next: ContentStatus,
    note?: string
  ) => {
    setBusyKey(key);
    try {
      await transitionContentStatus(collectionName, id, adminUid, next, note);
      await onChanged();
      onFeedback(next === 'published' ? 'Approved and published.' : 'Returned to draft with review note.');
      setReturningKey(null);
      setReturnNote('');
    } catch {
      onFeedback('Could not update review item.', true);
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-2xl text-[#1F4020]">Content Review Queue</h2>
        <p className="text-xs text-[#4A423A] mt-1">
          Approve editorial submissions awaiting publication and review support directory records flagged for re-verification.
        </p>
      </div>

      <section className="space-y-3">
        <h3 className="font-serif text-xl text-[#1F4020]">
          Editorial items in review ({editorialQueue.length})
        </h3>
        <div className="divide-y divide-[#E6DDC9] bg-white rounded-xl border border-[#C9AF7A]/60">
          {editorialQueue.length === 0 && (
            <p className="p-6 text-sm text-[#4A423A]">Nothing is currently awaiting editorial review.</p>
          )}
          {editorialQueue.map((entry) => (
            <div key={entry.key} className="p-4 sm:p-5 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status="in_review" />
                    <span className="text-xs text-[#7D5D1E] font-medium">{entry.typeLabel}</span>
                  </div>
                  <p className="font-serif text-xl text-[#1F4020] truncate">{entry.title}</p>
                </div>

                {returningKey === entry.key ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={returnNote}
                      onChange={(e) => setReturnNote(e.target.value)}
                      maxLength={300}
                      placeholder="Note for revision…"
                      aria-label="Revision note"
                      className="h-8 px-2.5 rounded-lg bg-[#FAF6EE] border border-[#C9BFA9] text-xs w-52"
                    />
                    <button
                      type="button"
                      disabled={busyKey === entry.key}
                      onClick={() => void runTransition(entry.key, entry.collection, entry.id, 'draft', returnNote)}
                      className="h-8 px-3 rounded-lg bg-[#7D5D1E] text-white text-xs font-medium cursor-pointer"
                    >
                      Send to draft
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReturningKey(null);
                        setReturnNote('');
                      }}
                      className="h-8 px-2.5 rounded-lg border border-[#C9AF7A]/70 text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreview(entry.previewTarget)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#C9AF7A]/70 text-xs text-[#2B2621] hover:bg-[#F7F2E7] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" /> Preview
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === entry.key}
                      onClick={() => void runTransition(entry.key, entry.collection, entry.id, 'published')}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Approve &amp; publish
                    </button>
                    <button
                      type="button"
                      onClick={() => setReturningKey(entry.key)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#C9AF7A]/70 text-xs text-[#2B2621] hover:bg-[#F7F2E7] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#7D5D1E]" aria-hidden="true" /> Return to draft
                    </button>
                  </div>
                )}
              </div>
              {entry.reviewNotes && (
                <p className="text-xs text-[#554B43] bg-[#FCF5E5] rounded-lg px-3 py-2">
                  <strong className="text-[#7D5D1E]">Prior note:</strong> {entry.reviewNotes}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-xl text-[#1F4020]">
            Support directory records needing attention ({supportQueue.length})
          </h3>
          {supportQueue.length > 0 && (
            <button type="button" onClick={onOpenSupport} className={btnGhost}>
              Open Support Directory
            </button>
          )}
        </div>
        <div className="divide-y divide-[#E6DDC9] bg-white rounded-xl border border-[#C9AF7A]/60">
          {supportQueue.length === 0 && (
            <p className="p-6 text-sm text-[#4A423A]">All verified support directory records are current.</p>
          )}
          {supportQueue.map((entry) => {
            const eff = getSupportEffectiveStatus(entry);
            return (
              <div key={entry.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-[#8B3A2B] shrink-0 mt-1" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#8B3A2B] capitalize">
                      {eff.replace(/_/g, ' ')} · Next review: {entry.nextReviewDate || 'Unset'}
                    </p>
                    <p className="font-serif text-xl text-[#1F4020] truncate">
                      {entry.organisation || 'Unnamed organisation'}
                    </p>
                  </div>
                </div>
                <button type="button" onClick={onOpenSupport} className={btnGhost}>
                  Review record
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <ContentPreviewModal target={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
