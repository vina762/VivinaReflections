import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  FolderPlus,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  BlogCategory,
  ContentHubStatus,
  StudioSection,
} from '../../../types';
import {
  saveContentHub,
  saveStudioItem,
  type StoredContentHub,
  type StoredStudioItem,
  type StoredTopicBankItem,
} from '../../../firebase/contentService';
import {
  CALENDAR_SERIES_SUGGESTIONS,
  LIMITS,
  VALID_BLOG_CATEGORIES,
  validateContentHubInput,
  validateStudioItemInput,
} from '../../../firebase/validators';
import { emptyStudioQcChecklist } from '../../../utils/studioWorkflow';

interface TopicOutlinePanelProps {
  user: User;
  hubs: StoredContentHub[];
  topics: StoredTopicBankItem[];
  studioItems: StoredStudioItem[];
  rulesPending: boolean;
  onDataChanged: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}

const LENGTH_OPTIONS = [
  'Short (~800 words · 4–5 min read)',
  'Standard (~1,200–1,500 words · 6–8 min read)',
  'Long-form (~2,000–2,500 words · 10–12 min read)',
  'Deep Essay (~3,000+ words · 14–16 min read)',
];

interface OutlineDraftState {
  id?: string;
  version: number;
  title: string;
  summary: string;
  sections: StudioSection[];
  suggestedDuration: string;
  emotionalProgression: string;
  callToAction: string;
  relatedArticlesText: string;
  aiGenerated: boolean;
}

interface HubFormState {
  id?: string;
  title: string;
  pillar: BlogCategory;
  audienceProblem: string;
  centralMessage: string;
  series: string;
  targetPublishDate: string;
  sourceTopicId: string;
  status: ContentHubStatus;
  notes: string;
}

function emptyHubForm(): HubFormState {
  return {
    title: '',
    pillar: VALID_BLOG_CATEGORIES[0],
    audienceProblem: '',
    centralMessage: '',
    series: 'Standalone',
    targetPublishDate: '',
    sourceTopicId: '',
    status: 'active',
    notes: '',
  };
}

function compileOutlineMarkdown(
  draft: OutlineDraftState,
  category: string,
  audience: string
): string {
  const lines: string[] = [
    `# ${draft.title || 'Untitled Article Outline'}`,
    '',
    `**Category:** ${category}`,
    audience ? `**Intended Audience:** ${audience}` : '',
    draft.suggestedDuration ? `**Suggested Length:** ${draft.suggestedDuration}` : '',
    '',
    draft.summary ? `> ${draft.summary}` : '',
    '',
  ];
  draft.sections.forEach((sec, idx) => {
    lines.push(`## ${idx + 1}. ${sec.heading || 'Untitled Section'}`);
    if (sec.body) lines.push(sec.body);
    if (sec.visualCue) lines.push(`*Editorial / visual note:* ${sec.visualCue}`);
    lines.push('');
  });
  if (draft.emotionalProgression) {
    lines.push(`**Emotional Progression:** ${draft.emotionalProgression}`);
    lines.push('');
  }
  if (draft.callToAction) {
    lines.push(`**Closing Invitation:** ${draft.callToAction}`);
    lines.push('');
  }
  const related = draft.relatedArticlesText
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  if (related.length > 0) {
    lines.push('## Suggested Related Articles');
    related.forEach((r) => lines.push(`- ${r}`));
  }
  return lines.filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n').trim();
}

export function TopicOutlinePanel({
  user,
  hubs,
  topics,
  studioItems,
  rulesPending,
  onDataChanged,
  onFeedback,
}: TopicOutlinePanelProps) {
  // Active topic selection (anchors to existing Central Topics / content_hubs)
  const [selectedHubId, setSelectedHubId] = useState<string>(hubs[0]?.id || '');

  // Topic creation / edit modal state
  const [hubFormOpen, setHubFormOpen] = useState(false);
  const [hubForm, setHubForm] = useState<HubFormState>(emptyHubForm());
  const [savingHub, setSavingHub] = useState(false);

  // Generator A inputs
  const [topicInput, setTopicInput] = useState(hubs[0]?.title || '');
  const [category, setCategory] = useState<BlogCategory>(hubs[0]?.pillar || VALID_BLOG_CATEGORIES[0]);
  const [audience, setAudience] = useState(hubs[0]?.audienceProblem || '');
  const [centralIssue, setCentralIssue] = useState('');
  const [desiredOutcome, setDesiredOutcome] = useState(hubs[0]?.centralMessage || '');
  const [articleLength, setArticleLength] = useState(LENGTH_OPTIONS[1]);
  const [refinementNote, setRefinementNote] = useState('');

  // Generation & editable outline state
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [savingOutline, setSavingOutline] = useState(false);
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState<OutlineDraftState | null>(null);

  const selectedHub = useMemo(
    () => hubs.find((h) => h.id === selectedHubId) || null,
    [hubs, selectedHubId]
  );

  const savedOutlinesForHub = useMemo(
    () =>
      studioItems.filter(
        (item) => item.hubId === selectedHubId && item.contentType === 'outline'
      ),
    [studioItems, selectedHubId]
  );

  const applyHubToGenerator = (hub: StoredContentHub | null) => {
    setSelectedHubId(hub?.id || '');
    if (!hub) return;
    setTopicInput(hub.title);
    setCategory(hub.pillar);
    setAudience(hub.audienceProblem);
    setDesiredOutcome(hub.centralMessage);
    const linkedBankTopic = hub.sourceTopicId
      ? topics.find((t) => t.id === hub.sourceTopicId)
      : undefined;
    if (linkedBankTopic?.articleAngle) {
      setCentralIssue(linkedBankTopic.articleAngle);
    }
  };

  const openNewHubForm = () => {
    setHubForm(emptyHubForm());
    setHubFormOpen(true);
  };

  const openEditHubForm = () => {
    if (!selectedHub) return;
    setHubForm({
      id: selectedHub.id,
      title: selectedHub.title,
      pillar: selectedHub.pillar,
      audienceProblem: selectedHub.audienceProblem,
      centralMessage: selectedHub.centralMessage,
      series: selectedHub.series || 'Standalone',
      targetPublishDate: selectedHub.targetPublishDate,
      sourceTopicId: selectedHub.sourceTopicId,
      status: selectedHub.status,
      notes: selectedHub.notes,
    });
    setHubFormOpen(true);
  };

  const handlePrefillFromTopicBank = (topicId: string) => {
    const bankItem = topics.find((t) => t.id === topicId);
    if (!bankItem) {
      setHubForm((prev) => ({ ...prev, sourceTopicId: '' }));
      return;
    }
    setHubForm((prev) => ({
      ...prev,
      sourceTopicId: bankItem.id,
      title: bankItem.title,
      pillar: bankItem.pillar,
      audienceProblem: bankItem.audienceProblem,
      centralMessage: bankItem.centralMessage,
      notes: bankItem.articleAngle
        ? `Article angle: ${bankItem.articleAngle}`
        : prev.notes,
    }));
  };

  const handleSaveHub = async (e: FormEvent) => {
    e.preventDefault();
    const validationErr = validateContentHubInput({
      title: hubForm.title,
      pillar: hubForm.pillar,
      audienceProblem: hubForm.audienceProblem,
      centralMessage: hubForm.centralMessage,
      series: hubForm.series,
      targetPublishDate: hubForm.targetPublishDate,
      sourceTopicId: hubForm.sourceTopicId,
      status: hubForm.status,
      notes: hubForm.notes,
    });
    if (validationErr) {
      onFeedback(validationErr, true);
      return;
    }

    setSavingHub(true);
    try {
      const savedId = await saveContentHub(user.uid, {
        id: hubForm.id,
        title: hubForm.title,
        pillar: hubForm.pillar,
        audienceProblem: hubForm.audienceProblem,
        centralMessage: hubForm.centralMessage,
        series: hubForm.series,
        targetPublishDate: hubForm.targetPublishDate,
        sourceTopicId: hubForm.sourceTopicId,
        status: hubForm.status,
        notes: hubForm.notes,
      });
      await onDataChanged();
      setSelectedHubId(savedId);
      setTopicInput(hubForm.title.trim());
      setCategory(hubForm.pillar);
      setAudience(hubForm.audienceProblem.trim());
      setDesiredOutcome(hubForm.centralMessage.trim());
      const bankItem = hubForm.sourceTopicId
        ? topics.find((t) => t.id === hubForm.sourceTopicId)
        : undefined;
      if (bankItem?.articleAngle) setCentralIssue(bankItem.articleAngle);
      setHubFormOpen(false);
      onFeedback(
        hubForm.id
          ? 'Central Topic updated in Firestore.'
          : 'Central Topic created in Firestore and connected to the Article Outline Generator.'
      );
    } catch {
      onFeedback('Could not save the Central Topic. Please check your permissions.', true);
    } finally {
      setSavingHub(false);
    }
  };

  const handleGenerate = async (isRegenerate = false) => {
    if (topicInput.trim().length < 3) {
      setGenError('Please enter a main topic (at least 3 characters) before generating.');
      return;
    }
    setGenError(null);
    setGenerating(true);

    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/content-studio/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          task: 'outline',
          topic: topicInput.trim(),
          category,
          audience: audience.trim(),
          mainIssue: centralIssue.trim(),
          desiredOutcome: desiredOutcome.trim(),
          length: articleLength,
          refinementNote: isRegenerate
            ? refinementNote.trim() || 'Offer a fresh, deeper structure avoiding clichés or repetition.'
            : refinementNote.trim(),
        }),
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        error?: string;
        data?: {
          title?: string;
          summary?: string;
          sections?: StudioSection[];
          suggestedDuration?: string;
          emotionalProgression?: string;
          callToAction?: string;
          relatedArticles?: string[];
        };
      };

      if (!res.ok || !payload.ok || !payload.data) {
        setGenError(payload.error || 'Could not generate outline right now. Please try again.');
        return;
      }

      const incoming = payload.data;
      const cleanSections: StudioSection[] = (incoming.sections || []).map((s, idx) => ({
        id: s.id || `sec-${Date.now()}-${idx + 1}`,
        heading: s.heading || `Section ${idx + 1}`,
        body: s.body || '',
        visualCue: s.visualCue || '',
      }));

      setDraft({
        id: isRegenerate ? draft?.id : undefined,
        version: draft?.id ? draft.version + 1 : 1,
        title: incoming.title || topicInput.trim(),
        summary: incoming.summary || '',
        sections: cleanSections,
        suggestedDuration: incoming.suggestedDuration || '',
        emotionalProgression: incoming.emotionalProgression || '',
        callToAction: incoming.callToAction || '',
        relatedArticlesText: (incoming.relatedArticles || []).join('\n'),
        aiGenerated: true,
      });

      onFeedback(
        isRegenerate
          ? 'Outline regenerated. Review and edit before saving.'
          : 'Structured article outline generated. Every section is editable below.'
      );
    } catch {
      setGenError('Could not reach the server-side AI endpoint. Please check your connection and try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleLoadSavedOutline = (item: StoredStudioItem) => {
    let meta: {
      suggestedDuration?: string;
      emotionalProgression?: string;
      callToAction?: string;
      relatedArticles?: string[];
    } = {};
    try {
      meta = JSON.parse(item.metadataJson || '{}');
    } catch {
      meta = {};
    }
    setSelectedHubId(item.hubId);
    setTopicInput(item.topicTitle);
    setCategory(item.category);
    setDraft({
      id: item.id,
      version: item.version,
      title: item.title,
      summary: item.summary,
      sections: item.sections.length > 0 ? item.sections : [],
      suggestedDuration: meta.suggestedDuration || '',
      emotionalProgression: meta.emotionalProgression || '',
      callToAction: meta.callToAction || '',
      relatedArticlesText: Array.isArray(meta.relatedArticles) ? meta.relatedArticles.join('\n') : '',
      aiGenerated: item.aiGenerated,
    });
  };

  const handleSaveOutline = async () => {
    if (!draft) return;
    if (rulesPending) {
      onFeedback(
        'Cannot save to Firestore yet: /studio_items security rules are awaiting deployment approval. Use Copy or Download Markdown to keep a local copy.',
        true
      );
      return;
    }
    if (!selectedHub) {
      onFeedback('Please select or create a Central Topic to link this outline to.', true);
      return;
    }

    const relatedArticles = draft.relatedArticlesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);
    const metadataJson = JSON.stringify({
      suggestedDuration: draft.suggestedDuration,
      emotionalProgression: draft.emotionalProgression,
      callToAction: draft.callToAction,
      relatedArticles,
    });
    const bodyText = compileOutlineMarkdown(draft, category, audience);
    const isCreate = !draft.id;
    const nextVersion = isCreate ? 1 : draft.version + 1;

    const validationError = validateStudioItemInput({
      hubId: selectedHub.id,
      topicTitle: selectedHub.title,
      title: draft.title,
      contentType: 'outline',
      category,
      status: 'outline',
      sections: draft.sections,
      bodyText,
      metadataJson,
      scheduledDate: '',
      publishedDate: '',
      qcChecklist: emptyStudioQcChecklist(),
      approvedByUid: '',
      isCreate,
    });
    if (validationError) {
      onFeedback(validationError, true);
      return;
    }

    setSavingOutline(true);
    try {
      const savedId = await saveStudioItem(user.uid, {
        id: draft.id,
        hubId: selectedHub.id,
        topicTitle: selectedHub.title,
        contentType: 'outline',
        category,
        platform: '',
        title: draft.title.trim(),
        summary: draft.summary.trim(),
        sections: draft.sections,
        bodyText,
        metadataJson,
        sourceItemId: '',
        sourceVersionAtCreation: 0,
        status: 'outline',
        scheduledDate: '',
        publishedDate: '',
        version: nextVersion,
        qcChecklist: emptyStudioQcChecklist(),
        reviewerNote: '',
        approvedByUid: '',
        approvedAtDate: '',
        linkedCmsCollection: '',
        linkedCmsRecordId: '',
        aiGenerated: draft.aiGenerated,
      });
      setDraft((prev) => (prev ? { ...prev, id: savedId, version: nextVersion } : prev));
      await onDataChanged();
      onFeedback('Outline saved to Firestore as an editable private draft.');
    } catch {
      onFeedback('Could not save outline to Firestore. Please check your permissions.', true);
    } finally {
      setSavingOutline(false);
    }
  };

  const updateSection = (idx: number, patch: Partial<StudioSection>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = prev.sections.map((s, i) => (i === idx ? { ...s, ...patch } : s));
      return { ...prev, sections: next };
    });
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.sections.length) return prev;
      const next = [...prev.sections];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, sections: next };
    });
  };

  const removeSection = (idx: number) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, sections: prev.sections.filter((_, i) => i !== idx) };
    });
  };

  const addSection = () => {
    setDraft((prev) => {
      if (!prev || prev.sections.length >= LIMITS.studioSectionCount) return prev;
      return {
        ...prev,
        sections: [
          ...prev.sections,
          {
            id: `sec-${Date.now()}`,
            heading: 'New Section',
            body: '',
            visualCue: '',
          },
        ],
      };
    });
  };

  const handleCopyMarkdown = async () => {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(compileOutlineMarkdown(draft, category, audience));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onFeedback('Could not copy to clipboard.', true);
    }
  };

  const handleDownloadMarkdown = () => {
    if (!draft) return;
    const md = compileOutlineMarkdown(draft, category, audience);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(draft.title || 'article-outline').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60)}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Step 1: Topic Connection & Management */}
      <div className="rounded-xl bg-[#FFFFFF] border border-[#A68A5B]/40 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] font-bold text-[#A68A5B]">
              Step 1 · Topic Connection (Live Firestore)
            </p>
            <h3 className="font-serif text-2xl text-[#554B43] mt-0.5">
              Connect to a Central Topic
            </h3>
            <p className="text-xs text-[#554B43]/80 mt-1 leading-relaxed max-w-2xl">
              Select an existing Central Topic from <code>content_hubs</code>, or create a new one
              (optionally pre-filled from your <strong>Topic Bank</strong>). Topics save directly to
              Firestore right now because <code>/content_hubs</code> rules are already deployed.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            {selectedHub && (
              <button
                type="button"
                onClick={openEditHubForm}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#A68A5B]/50 text-xs font-medium text-[#554B43] hover:bg-[#F5F0E7] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit topic</span>
              </button>
            )}
            <button
              type="button"
              onClick={openNewHubForm}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#596B55] hover:bg-[#4A5A47] text-xs font-medium text-[#FFFFFF] cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Central Topic</span>
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-[1fr_auto] gap-3 items-end">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#554B43]">Active Central Topic</span>
            <select
              value={selectedHubId}
              onChange={(e) => {
                const found = hubs.find((h) => h.id === e.target.value) || null;
                applyHubToGenerator(found);
              }}
              className="w-full h-10 px-3 rounded-lg bg-[#F5F0E7]/60 border border-[#A68A5B]/45 text-sm text-[#554B43]"
            >
              <option value="">
                {hubs.length === 0
                  ? 'No Central Topics yet — click “New Central Topic”'
                  : '— Optional: choose a Central Topic to pre-fill —'}
              </option>
              {hubs.map((hub) => (
                <option key={hub.id} value={hub.id}>
                  {hub.title} ({hub.pillar})
                </option>
              ))}
            </select>
          </label>

          {selectedHub && (
            <div className="text-xs text-[#554B43]/80 bg-[#F5F0E7] border border-[#A68A5B]/30 rounded-lg px-3.5 py-2.5">
              <strong className="text-[#596B55]">{selectedHub.pillar}</strong>
              {selectedHub.targetPublishDate ? ` · Target ${selectedHub.targetPublishDate}` : ''}
              {selectedHub.sourceTopicId ? ' · Linked to Topic Bank' : ''}
            </div>
          )}
        </div>

        {savedOutlinesForHub.length > 0 && (
          <div className="pt-3 border-t border-[#F5F0E7] space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A68A5B]">
              Saved outlines for this topic ({savedOutlinesForHub.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {savedOutlinesForHub.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLoadSavedOutline(item)}
                  className="h-8 px-3 rounded-full bg-[#F5F0E7] border border-[#A68A5B]/40 hover:border-[#596B55] text-xs text-[#554B43] cursor-pointer"
                >
                  {item.title} (v{item.version})
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Step 2: Article Outline Generator (Tool A) */}
      <div className="rounded-xl bg-[#FFFFFF] border border-[#A68A5B]/40 p-5 sm:p-6 space-y-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] font-bold text-[#A68A5B]">
            Step 2 · Tool A · Powered by Gemini (Server-Side)
          </p>
          <h3 className="font-serif text-2xl text-[#554B43] mt-0.5">
            Article Outline Generator
          </h3>
          <p className="text-xs text-[#554B43]/80 mt-1 leading-relaxed">
            Describe the concern and reader outcome. Generated outlines follow the Vivina
            Reflections editorial voice: mature, compassionate, practical, non-clinical, and free
            of generic motivational slogans.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#554B43]">Main topic *</span>
            <input
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              maxLength={LIMITS.title}
              placeholder="e.g. Learning to Live With What Happened"
              className="w-full h-10 px-3 rounded-lg bg-[#F5F0E7]/50 border border-[#A68A5B]/45 text-sm text-[#554B43] focus:outline-none focus:border-[#596B55]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#554B43]">Content category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as BlogCategory)}
              className="w-full h-10 px-3 rounded-lg bg-[#F5F0E7]/50 border border-[#A68A5B]/45 text-sm text-[#554B43]"
            >
              {VALID_BLOG_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#554B43]">Intended audience</span>
            <input
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              maxLength={300}
              placeholder="e.g. Adults adjusting after an unexpected loss or life change"
              className="w-full h-10 px-3 rounded-lg bg-[#F5F0E7]/50 border border-[#A68A5B]/45 text-sm text-[#554B43] focus:outline-none focus:border-[#596B55]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#554B43]">Suggested article length</span>
            <select
              value={articleLength}
              onChange={(e) => setArticleLength(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[#F5F0E7]/50 border border-[#A68A5B]/45 text-sm text-[#554B43]"
            >
              {LENGTH_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1 md:col-span-2">
            <span className="text-xs font-medium text-[#554B43]">
              Central issue being explored
            </span>
            <textarea
              rows={2}
              value={centralIssue}
              onChange={(e) => setCentralIssue(e.target.value)}
              maxLength={600}
              placeholder="What quiet struggle, tension, or question sits at the heart of this piece?"
              className="w-full p-3 rounded-lg bg-[#F5F0E7]/50 border border-[#A68A5B]/45 text-sm text-[#554B43] focus:outline-none focus:border-[#596B55]"
            />
          </label>

          <label className="block space-y-1 md:col-span-2">
            <span className="text-xs font-medium text-[#554B43]">
              Desired outcome for the reader
            </span>
            <textarea
              rows={2}
              value={desiredOutcome}
              onChange={(e) => setDesiredOutcome(e.target.value)}
              maxLength={500}
              placeholder="What grounded understanding, shift in perspective, or practical next step should the reader leave with?"
              className="w-full p-3 rounded-lg bg-[#F5F0E7]/50 border border-[#A68A5B]/45 text-sm text-[#554B43] focus:outline-none focus:border-[#596B55]"
            />
          </label>

          <label className="block space-y-1 md:col-span-2">
            <span className="text-xs font-medium text-[#554B43]">
              Optional angle or regeneration guidance
            </span>
            <input
              type="text"
              value={refinementNote}
              onChange={(e) => setRefinementNote(e.target.value)}
              maxLength={600}
              placeholder="e.g. Include everyday workplace or family examples, keep the tone calm and unhurried…"
              className="w-full h-10 px-3 rounded-lg bg-[#F5F0E7]/50 border border-[#A68A5B]/45 text-sm text-[#554B43] focus:outline-none focus:border-[#596B55]"
            />
          </label>
        </div>

        {genError && (
          <div
            role="alert"
            className="rounded-lg border border-[#8B3A2B]/35 bg-[#FDF2F0] px-4 py-3 text-xs text-[#8B3A2B] flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{genError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={generating}
            onClick={() => void handleGenerate(false)}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#596B55] hover:bg-[#4A5A47] text-[#FFFFFF] text-xs font-medium cursor-pointer disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{generating ? 'Generating outline…' : 'Generate Article Outline'}</span>
          </button>

          {draft && (
            <button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerate(true)}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-[#A68A5B]/60 text-xs font-medium text-[#554B43] hover:bg-[#F5F0E7] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Regenerate Outline</span>
            </button>
          )}
        </div>
      </div>

      {/* Step 3: Structured Editable Outline */}
      {draft && (
        <div className="rounded-xl bg-[#FFFFFF] border border-[#596B55]/45 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-[#F5F0E7] pb-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] font-bold text-[#596B55]">
                Step 3 · Editable Outline · Status: Outline (Private) · v{draft.version}
              </p>
              <h3 className="font-serif text-2xl text-[#554B43] mt-0.5">
                Review &amp; Refine Your Outline
              </h3>
              <p className="text-xs text-[#554B43]/75 mt-1">
                Every field below is fully editable. AI-generated material is never automatically
                published.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopyMarkdown()}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#A68A5B]/50 text-xs font-medium text-[#554B43] hover:bg-[#F5F0E7] cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#596B55]" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{copied ? 'Copied' : 'Copy Markdown'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#A68A5B]/50 text-xs font-medium text-[#554B43] hover:bg-[#F5F0E7] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download .md</span>
              </button>
              <button
                type="button"
                disabled={savingOutline || rulesPending}
                onClick={() => void handleSaveOutline()}
                title={
                  rulesPending
                    ? 'Awaiting Firestore security rules deployment approval for /studio_items'
                    : 'Save outline to Firestore'
                }
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#596B55] hover:bg-[#4A5A47] text-[#FFFFFF] text-xs font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{savingOutline ? 'Saving…' : 'Save Outline'}</span>
              </button>
            </div>
          </div>

          {rulesPending && (
            <div className="rounded-lg bg-[#F5F0E7] border border-[#A68A5B]/60 px-4 py-3 text-xs text-[#554B43] flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#A68A5B] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>Firestore save is paused pending rules approval:</strong> Your outline is
                currently held in memory for editing. Once the proposed <code>/studio_items</code>{' '}
                rules are reviewed and deployed, <strong>Save Outline</strong> will persist directly
                to Firestore. You can use <strong>Copy Markdown</strong> or{' '}
                <strong>Download .md</strong> right now so nothing is lost.
              </span>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <label className="block space-y-1 md:col-span-2">
              <span className="text-xs font-medium text-[#554B43]">Proposed title</span>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                maxLength={LIMITS.title}
                className="w-full h-11 px-3.5 rounded-lg bg-[#F5F0E7]/45 border border-[#A68A5B]/45 font-serif text-xl text-[#554B43] focus:outline-none focus:border-[#596B55]"
              />
            </label>
            <label className="block space-y-1 md:col-span-2">
              <span className="text-xs font-medium text-[#554B43]">Outline summary / core angle</span>
              <textarea
                rows={2}
                value={draft.summary}
                onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                maxLength={LIMITS.studioSummary}
                className="w-full p-3 rounded-lg bg-[#F5F0E7]/45 border border-[#A68A5B]/45 text-sm text-[#554B43] focus:outline-none focus:border-[#596B55]"
              />
            </label>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-serif text-xl text-[#554B43]">
                Outline Sections ({draft.sections.length})
              </h4>
              <button
                type="button"
                onClick={addSection}
                disabled={draft.sections.length >= LIMITS.studioSectionCount}
                className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[#A68A5B]/55 text-xs font-medium text-[#554B43] hover:bg-[#F5F0E7] cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add section</span>
              </button>
            </div>

            {draft.sections.map((sec, idx) => (
              <div
                key={sec.id}
                className="rounded-xl bg-[#F5F0E7]/55 border border-[#A68A5B]/35 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#A68A5B]">
                    Section {idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveSection(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move section ${idx + 1} up`}
                      className="w-7 h-7 rounded border border-[#A68A5B]/40 bg-[#FFFFFF] flex items-center justify-center text-[#554B43] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, 1)}
                      disabled={idx === draft.sections.length - 1}
                      aria-label={`Move section ${idx + 1} down`}
                      className="w-7 h-7 rounded border border-[#A68A5B]/40 bg-[#FFFFFF] flex items-center justify-center text-[#554B43] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSection(idx)}
                      aria-label={`Remove section ${idx + 1}`}
                      className="w-7 h-7 rounded border border-[#A68A5B]/40 bg-[#FFFFFF] flex items-center justify-center text-[#8B3A2B] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={sec.heading}
                  onChange={(e) => updateSection(idx, { heading: e.target.value })}
                  maxLength={LIMITS.studioSectionHeading}
                  placeholder="Section heading"
                  className="w-full h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/40 text-sm font-medium text-[#554B43]"
                />
                <textarea
                  rows={4}
                  value={sec.body}
                  onChange={(e) => updateSection(idx, { body: e.target.value })}
                  maxLength={LIMITS.studioSectionBody}
                  placeholder="Supporting arguments, realistic examples, and practical insights…"
                  className="w-full p-3 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/40 text-sm leading-relaxed text-[#554B43]"
                />
                <input
                  type="text"
                  value={sec.visualCue}
                  onChange={(e) => updateSection(idx, { visualCue: e.target.value })}
                  maxLength={LIMITS.studioVisualCue}
                  placeholder="Optional editorial, pacing, or visual suggestion"
                  className="w-full h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/30 text-xs text-[#554B43]/85"
                />
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-4 pt-2 border-t border-[#F5F0E7]">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#554B43]">Suggested duration / length</span>
              <input
                type="text"
                value={draft.suggestedDuration}
                onChange={(e) => setDraft({ ...draft, suggestedDuration: e.target.value })}
                className="w-full h-9 px-3 rounded-lg bg-[#F5F0E7]/45 border border-[#A68A5B]/40 text-xs text-[#554B43]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#554B43]">Emotional progression</span>
              <input
                type="text"
                value={draft.emotionalProgression}
                onChange={(e) => setDraft({ ...draft, emotionalProgression: e.target.value })}
                className="w-full h-9 px-3 rounded-lg bg-[#F5F0E7]/45 border border-[#A68A5B]/40 text-xs text-[#554B43]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#554B43]">Calm closing invitation</span>
              <textarea
                rows={2}
                value={draft.callToAction}
                onChange={(e) => setDraft({ ...draft, callToAction: e.target.value })}
                className="w-full p-2.5 rounded-lg bg-[#F5F0E7]/45 border border-[#A68A5B]/40 text-xs text-[#554B43]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#554B43]">
                Suggested related articles (one per line)
              </span>
              <textarea
                rows={2}
                value={draft.relatedArticlesText}
                onChange={(e) => setDraft({ ...draft, relatedArticlesText: e.target.value })}
                className="w-full p-2.5 rounded-lg bg-[#F5F0E7]/45 border border-[#A68A5B]/40 text-xs text-[#554B43]"
              />
            </label>
          </div>
        </div>
      )}

      {/* Create / Edit Central Topic Modal */}
      {hubFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2D1B]/55"
          role="dialog"
          aria-modal="true"
          aria-label={hubForm.id ? 'Edit Central Topic' : 'Create Central Topic'}
          onClick={() => setHubFormOpen(false)}
        >
          <form
            onSubmit={handleSaveHub}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#F5F0E7] border border-[#A68A5B]/70 shadow-xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#A68A5B]/30 pb-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] font-bold text-[#A68A5B]">
                  Live Firestore · /content_hubs
                </p>
                <h3 className="font-serif text-2xl text-[#554B43]">
                  {hubForm.id ? 'Edit Central Topic' : 'New Central Topic'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHubFormOpen(false)}
                aria-label="Close topic modal"
                className="w-8 h-8 rounded-full bg-[#FFFFFF] border border-[#A68A5B]/50 flex items-center justify-center text-[#554B43] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {!hubForm.id && topics.length > 0 && (
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#554B43]">
                  Optional: pre-fill from Topic Bank ({topics.length} ideas)
                </span>
                <select
                  value={hubForm.sourceTopicId}
                  onChange={(e) => handlePrefillFromTopicBank(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/45 text-xs text-[#554B43]"
                >
                  <option value="">Start from a blank topic</option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.pillar})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#554B43]">Topic title *</span>
              <input
                type="text"
                required
                value={hubForm.title}
                onChange={(e) => setHubForm({ ...hubForm, title: e.target.value })}
                maxLength={LIMITS.title}
                className="w-full h-10 px-3 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/45 text-sm text-[#554B43]"
              />
            </label>

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#554B43]">Main pillar</span>
                <select
                  value={hubForm.pillar}
                  onChange={(e) =>
                    setHubForm({ ...hubForm, pillar: e.target.value as BlogCategory })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/45 text-sm text-[#554B43]"
                >
                  {VALID_BLOG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#554B43]">Target publish date</span>
                <input
                  type="date"
                  value={hubForm.targetPublishDate}
                  onChange={(e) => setHubForm({ ...hubForm, targetPublishDate: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/45 text-sm text-[#554B43]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#554B43]">Series</span>
              <select
                value={hubForm.series}
                onChange={(e) => setHubForm({ ...hubForm, series: e.target.value })}
                className="w-full h-10 px-3 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/45 text-sm text-[#554B43]"
              >
                {CALENDAR_SERIES_SUGGESTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#554B43]">Audience problem</span>
              <textarea
                rows={2}
                value={hubForm.audienceProblem}
                onChange={(e) => setHubForm({ ...hubForm, audienceProblem: e.target.value })}
                maxLength={LIMITS.topicProblem}
                className="w-full p-2.5 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/45 text-sm text-[#554B43]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#554B43]">Central message</span>
              <textarea
                rows={2}
                value={hubForm.centralMessage}
                onChange={(e) => setHubForm({ ...hubForm, centralMessage: e.target.value })}
                maxLength={LIMITS.topicCentralMessage}
                className="w-full p-2.5 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/45 text-sm text-[#554B43]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#554B43]">Notes</span>
              <textarea
                rows={2}
                value={hubForm.notes}
                onChange={(e) => setHubForm({ ...hubForm, notes: e.target.value })}
                maxLength={LIMITS.hubNotes}
                className="w-full p-2.5 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/45 text-xs text-[#554B43]"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setHubFormOpen(false)}
                className="h-9 px-4 rounded-lg border border-[#A68A5B]/50 text-xs font-medium text-[#554B43] bg-[#FFFFFF] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingHub}
                className="h-9 px-5 rounded-lg bg-[#596B55] hover:bg-[#4A5A47] text-xs font-medium text-[#FFFFFF] cursor-pointer disabled:opacity-60"
              >
                {savingHub ? 'Saving…' : hubForm.id ? 'Update Topic' : 'Create & Connect Topic'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
