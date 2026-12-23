import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BlogCategory,
  ContentHubStatus,
  DeliverableCompletionStatus,
  DeliverableType,
  LinkedContentCollection,
} from '../../types';
import {
  deleteContentHub,
  deleteHubDeliverable,
  saveContentHub,
  saveHubDeliverable,
  updateHubDeliverableStatus,
  type StoredArticle,
  type StoredAudioEpisode,
  type StoredContentHub,
  type StoredHubDeliverable,
  type StoredJournal,
  type StoredReflectionExercise,
  type StoredResourceItem,
  type StoredTopicBankItem,
  type StoredVideoEntry,
} from '../../firebase/contentService';
import {
  CALENDAR_SERIES_SUGGESTIONS,
  LIMITS,
  VALID_BLOG_CATEGORIES,
  VALID_DELIVERABLE_STATUSES,
  VALID_DELIVERABLE_TYPES,
  VALID_HUB_STATUSES,
  validateContentHubInput,
  validateHubDeliverableInput,
} from '../../firebase/validators';
import { safeHttpsUrl } from '../../utils/url';

interface ContentHubManagerProps {
  adminUid: string;
  hubs: StoredContentHub[];
  deliverables: StoredHubDeliverable[];
  topics: StoredTopicBankItem[];
  articles: StoredArticle[];
  audio: StoredAudioEpisode[];
  videos: StoredVideoEntry[];
  exercises: StoredReflectionExercise[];
  journals: StoredJournal[];
  resources: StoredResourceItem[];
  onChanged: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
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

interface DeliverableFormState {
  id?: string;
  hubId: string;
  deliverableType: DeliverableType;
  title: string;
  completionStatus: DeliverableCompletionStatus;
  dueDate: string;
  linkedCollection: LinkedContentCollection;
  linkedRecordId: string;
  externalUrl: string;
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

function hubToForm(hub: StoredContentHub): HubFormState {
  return {
    id: hub.id,
    title: hub.title,
    pillar: hub.pillar,
    audienceProblem: hub.audienceProblem,
    centralMessage: hub.centralMessage,
    series: hub.series || 'Standalone',
    targetPublishDate: hub.targetPublishDate,
    sourceTopicId: hub.sourceTopicId,
    status: hub.status,
    notes: hub.notes,
  };
}

function emptyDeliverableForm(
  hubId: string,
  deliverableType: DeliverableType,
  suggestedTitle = ''
): DeliverableFormState {
  const typeMeta = VALID_DELIVERABLE_TYPES.find((t) => t.value === deliverableType);
  return {
    hubId,
    deliverableType,
    title: suggestedTitle,
    completionStatus: 'not_started',
    dueDate: '',
    linkedCollection: typeMeta?.linkedCollection || '',
    linkedRecordId: '',
    externalUrl: '',
    notes: '',
  };
}

function deliverableToForm(d: StoredHubDeliverable): DeliverableFormState {
  return {
    id: d.id,
    hubId: d.hubId,
    deliverableType: d.deliverableType,
    title: d.title,
    completionStatus: d.completionStatus,
    dueDate: d.dueDate,
    linkedCollection: d.linkedCollection,
    linkedRecordId: d.linkedRecordId,
    externalUrl: d.externalUrl,
    notes: d.notes,
  };
}

function getDeliverableStatusMeta(status: DeliverableCompletionStatus) {
  return VALID_DELIVERABLE_STATUSES.find((s) => s.value === status) || VALID_DELIVERABLE_STATUSES[0];
}

function getHubStatusMeta(status: ContentHubStatus) {
  return VALID_HUB_STATUSES.find((s) => s.value === status) || VALID_HUB_STATUSES[0];
}

export function ContentHubManager({
  adminUid,
  hubs,
  deliverables,
  topics,
  articles,
  audio,
  videos,
  exercises,
  journals,
  resources,
  onChanged,
  onFeedback,
}: ContentHubManagerProps) {
  const [selectedHubId, setSelectedHubId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPillar, setFilterPillar] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  // Hub modal
  const [hubModalOpen, setHubModalOpen] = useState(false);
  const [hubForm, setHubForm] = useState<HubFormState>(() => emptyHubForm());
  const [hubFormError, setHubFormError] = useState<string | null>(null);
  const [savingHub, setSavingHub] = useState(false);
  const [confirmDeleteHubId, setConfirmDeleteHubId] = useState<string | null>(null);

  // Deliverable modal
  const [delModalOpen, setDelModalOpen] = useState(false);
  const [delForm, setDelForm] = useState<DeliverableFormState | null>(null);
  const [delFormError, setDelFormError] = useState<string | null>(null);
  const [savingDel, setSavingDel] = useState(false);
  const [confirmDeleteDelId, setConfirmDeleteDelId] = useState<string | null>(null);
  const [updatingDelId, setUpdatingDelId] = useState<string | null>(null);

  useEffect(() => {
    if (!hubModalOpen && !delModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHubModalOpen(false);
        setDelModalOpen(false);
        setConfirmDeleteHubId(null);
        setConfirmDeleteDelId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [hubModalOpen, delModalOpen]);

  // Clear selection if deleted
  useEffect(() => {
    if (selectedHubId && !hubs.some((h) => h.id === selectedHubId)) {
      setSelectedHubId(null);
    }
  }, [selectedHubId, hubs]);

  const deliverablesByHub = useMemo(() => {
    const map = new Map<string, StoredHubDeliverable[]>();
    deliverables.forEach((d) => {
      const list = map.get(d.hubId) || [];
      list.push(d);
      map.set(d.hubId, list);
    });
    return map;
  }, [deliverables]);

  const recordOptionsByCollection = useMemo(() => {
    return {
      articles: articles.map((a) => ({ id: a.id, label: `${a.title} (${a.status})` })),
      audio_episodes: audio.map((a) => ({ id: a.id, label: `${a.title} (${a.status})` })),
      videos: videos.map((v) => ({ id: v.id, label: `${v.title} (${v.status})` })),
      reflection_exercises: exercises.map((e) => ({ id: e.id, label: `${e.title} (${e.status})` })),
      journals: journals.map((j) => ({ id: j.id, label: `${j.title} (${j.status})` })),
      resources: resources.map((r) => ({ id: r.id, label: `${r.title} (${r.status})` })),
    };
  }, [articles, audio, videos, exercises, journals, resources]);

  const resolveLinkedRecordLabel = (col: LinkedContentCollection, recordId: string): string | null => {
    if (!col || !recordId) return null;
    const list = recordOptionsByCollection[col] || [];
    return list.find((item) => item.id === recordId)?.label || null;
  };

  const summary = useMemo(() => {
    const totalDel = deliverables.length;
    const completed = deliverables.filter((d) => d.completionStatus === 'completed').length;
    const active = deliverables.filter(
      (d) => d.completionStatus === 'in_progress' || d.completionStatus === 'in_review'
    ).length;
    const pct = totalDel > 0 ? Math.round((completed / totalDel) * 100) : 0;
    return { hubsCount: hubs.length, totalDel, completed, active, pct };
  }, [hubs, deliverables]);

  const filteredHubs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hubs.filter((hub) => {
      if (filterPillar !== 'all' && hub.pillar !== filterPillar) return false;
      if (filterStatus !== 'all' && hub.status !== filterStatus) return false;
      if (q) {
        const delText = (deliverablesByHub.get(hub.id) || [])
          .map((d) => `${d.title} ${d.notes}`)
          .join(' ');
        const hay = `${hub.title} ${hub.pillar} ${hub.series} ${hub.centralMessage} ${hub.audienceProblem} ${delText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [hubs, deliverablesByHub, searchQuery, filterPillar, filterStatus]);

  const selectedHub = useMemo(
    () => hubs.find((h) => h.id === selectedHubId) || null,
    [hubs, selectedHubId]
  );

  const openCreateHub = () => {
    setHubForm(emptyHubForm());
    setHubFormError(null);
    setConfirmDeleteHubId(null);
    setHubModalOpen(true);
  };

  const openEditHub = (hub: StoredContentHub) => {
    setHubForm(hubToForm(hub));
    setHubFormError(null);
    setConfirmDeleteHubId(null);
    setHubModalOpen(true);
  };

  const handleApplyTopicBankSeed = (topicId: string) => {
    if (!topicId) {
      setHubForm((prev) => ({ ...prev, sourceTopicId: '' }));
      return;
    }
    const found = topics.find((t) => t.id === topicId);
    if (!found) return;
    setHubForm((prev) => ({
      ...prev,
      sourceTopicId: found.id,
      title: found.title,
      pillar: found.pillar,
      audienceProblem: found.audienceProblem,
      centralMessage: found.centralMessage,
    }));
  };

  const handleSaveHub = async (e: FormEvent) => {
    e.preventDefault();
    setHubFormError(null);

    const err = validateContentHubInput({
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
    if (err) {
      setHubFormError(err);
      return;
    }

    setSavingHub(true);
    try {
      const savedId = await saveContentHub(adminUid, {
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
      setHubModalOpen(false);
      await onChanged();
      if (!hubForm.id && savedId) {
        setSelectedHubId(savedId);
      }
      onFeedback(hubForm.id ? 'Central content record updated.' : 'Central content record created.');
    } catch {
      setHubFormError('Could not save central content record. Please verify your permissions.');
    } finally {
      setSavingHub(false);
    }
  };

  const handleDeleteHub = async (hubId: string) => {
    const linkedIds = (deliverablesByHub.get(hubId) || []).map((d) => d.id);
    try {
      await deleteContentHub(hubId, linkedIds);
      setConfirmDeleteHubId(null);
      if (hubModalOpen && hubForm.id === hubId) setHubModalOpen(false);
      if (selectedHubId === hubId) setSelectedHubId(null);
      await onChanged();
      onFeedback('Central content record and its linked deliverables were removed.');
    } catch {
      onFeedback('Could not delete central content record.', true);
    }
  };

  const openAddDeliverable = (hubId: string, type: DeliverableType, hubTitle: string) => {
    const typeMeta = VALID_DELIVERABLE_TYPES.find((t) => t.value === type);
    const suggestion = typeMeta ? `${hubTitle} — ${typeMeta.shortLabel}` : hubTitle;
    setDelForm(emptyDeliverableForm(hubId, type, suggestion.slice(0, LIMITS.title)));
    setDelFormError(null);
    setConfirmDeleteDelId(null);
    setDelModalOpen(true);
  };

  const openEditDeliverable = (del: StoredHubDeliverable) => {
    setDelForm(deliverableToForm(del));
    setDelFormError(null);
    setConfirmDeleteDelId(null);
    setDelModalOpen(true);
  };

  const handleSaveDeliverable = async (e: FormEvent) => {
    e.preventDefault();
    if (!delForm) return;
    setDelFormError(null);

    const err = validateHubDeliverableInput({
      title: delForm.title,
      deliverableType: delForm.deliverableType,
      completionStatus: delForm.completionStatus,
      dueDate: delForm.dueDate,
      linkedCollection: delForm.linkedCollection,
      linkedRecordId: delForm.linkedRecordId,
      externalUrl: delForm.externalUrl,
      notes: delForm.notes,
    });
    if (err) {
      setDelFormError(err);
      return;
    }

    setSavingDel(true);
    try {
      await saveHubDeliverable(adminUid, {
        id: delForm.id,
        hubId: delForm.hubId,
        deliverableType: delForm.deliverableType,
        title: delForm.title,
        completionStatus: delForm.completionStatus,
        dueDate: delForm.dueDate,
        linkedCollection: delForm.linkedCollection,
        linkedRecordId: delForm.linkedCollection ? delForm.linkedRecordId : '',
        externalUrl: delForm.externalUrl,
        notes: delForm.notes,
      });
      setDelModalOpen(false);
      await onChanged();
      onFeedback(delForm.id ? 'Deliverable updated.' : 'Deliverable linked to topic.');
    } catch {
      setDelFormError('Could not save deliverable. Please check your permissions and try again.');
    } finally {
      setSavingDel(false);
    }
  };

  const handleInlineDeliverableStatus = async (
    id: string,
    nextStatus: DeliverableCompletionStatus
  ) => {
    setUpdatingDelId(id);
    try {
      await updateHubDeliverableStatus(id, nextStatus);
      await onChanged();
      onFeedback(`Deliverable marked ${getDeliverableStatusMeta(nextStatus).label}.`);
    } catch {
      onFeedback('Could not update deliverable status.', true);
    } finally {
      setUpdatingDelId(null);
    }
  };

  const handleDeleteDeliverable = async (id: string) => {
    try {
      await deleteHubDeliverable(id);
      setConfirmDeleteDelId(null);
      if (delModalOpen && delForm?.id === id) setDelModalOpen(false);
      await onChanged();
      onFeedback('Deliverable removed.');
    } catch {
      onFeedback('Could not remove deliverable.', true);
    }
  };

  // DETAIL WORKSPACE FOR ONE CENTRAL TOPIC
  const renderDetailView = (hub: StoredContentHub) => {
    const hubItems = deliverablesByHub.get(hub.id) || [];
    const completedCount = hubItems.filter((d) => d.completionStatus === 'completed').length;
    const pct = hubItems.length > 0 ? Math.round((completedCount / hubItems.length) * 100) : 0;
    const hubStatusMeta = getHubStatusMeta(hub.status);

    const missingTypes = VALID_DELIVERABLE_TYPES.filter(
      (t) => !hubItems.some((d) => d.deliverableType === t.value)
    );

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setSelectedHubId(null)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F4020] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to all central topics</span>
        </button>

        <section className="bg-white rounded-2xl border border-[#C9AF7A]/70 p-6 sm:p-8 space-y-5">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#7D5D1E]">
                  {hub.pillar}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${hubStatusMeta.badgeClass}`}
                >
                  {hubStatusMeta.label}
                </span>
                {hub.series && (
                  <span className="text-xs text-[#6B6256]">· {hub.series}</span>
                )}
                {hub.targetPublishDate && (
                  <span className="text-xs text-[#6B6256] tabular-nums">
                    · Target: {hub.targetPublishDate}
                  </span>
                )}
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#1F4020]">{hub.title}</h2>
              {hub.centralMessage && (
                <p className="text-sm leading-relaxed text-[#2B2621]">
                  <strong>Central message:</strong> {hub.centralMessage}
                </p>
              )}
              {hub.audienceProblem && (
                <p className="text-sm leading-relaxed text-[#4A423A]">
                  <strong>Audience problem:</strong> {hub.audienceProblem}
                </p>
              )}
              {hub.notes && (
                <p className="text-xs leading-relaxed text-[#6B6256] whitespace-pre-wrap pt-1">
                  {hub.notes}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openEditHub(hub)}
                className="h-9 px-3.5 rounded-lg border border-[#C9AF7A]/70 text-xs font-medium text-[#1F4020] hover:bg-[#F3EDE0] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit topic</span>
              </button>
              {confirmDeleteHubId === hub.id ? (
                <span className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleDeleteHub(hub.id)}
                    className="h-9 px-3 rounded-lg bg-[#8B3A2B] text-white text-xs font-medium cursor-pointer"
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteHubId(null)}
                    className="h-9 px-2.5 rounded-lg border border-[#C9AF7A]/70 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteHubId(hub.id)}
                  aria-label={`Delete ${hub.title}`}
                  className="w-9 h-9 rounded-lg border border-[#C9AF7A]/70 hover:bg-[#FDF2F0] flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 text-[#8B3A2B]" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Completion bar */}
          <div className="pt-4 border-t border-[#E6DDC9] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#1F4020]">
                Overall deliverable completion
              </span>
              <span className="tabular-nums text-[#4A423A]">
                <strong>{completedCount}</strong> / {hubItems.length} completed ({pct}%)
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#F3EDE0] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1F4020] transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* One-click quick-add chips for missing deliverable types */}
          {missingTypes.length > 0 && (
            <div className="pt-2 flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase tracking-wider font-bold text-[#7D5D1E] mr-1">
                Quick add missing:
              </span>
              {missingTypes.map((typeMeta) => (
                <button
                  key={typeMeta.value}
                  type="button"
                  onClick={() => openAddDeliverable(hub.id, typeMeta.value, hub.title)}
                  className="inline-flex items-center gap-1 h-7 px-3 rounded-full bg-[#FAF6EE] border border-dashed border-[#C9AF7A] hover:border-[#1F4020] text-[11px] text-[#2B2621] cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-[#7D5D1E]" aria-hidden="true" />
                  <span>{typeMeta.label}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Grouped deliverables across all 8 required formats */}
        <div className="grid lg:grid-cols-2 gap-4">
          {VALID_DELIVERABLE_TYPES.map((typeMeta) => {
            const typeItems = hubItems.filter((d) => d.deliverableType === typeMeta.value);
            const typeDone = typeItems.filter((d) => d.completionStatus === 'completed').length;
            return (
              <section
                key={typeMeta.value}
                className="bg-white rounded-2xl border border-[#C9AF7A]/60 overflow-hidden flex flex-col"
              >
                <div className="px-5 py-3.5 bg-[#F3EDE0]/75 border-b border-[#E6DDC9] flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-xl text-[#1F4020]">{typeMeta.label}</h3>
                    <p className="text-[11px] text-[#6B6256] tabular-nums">
                      {typeItems.length === 0
                        ? 'None added yet'
                        : `${typeDone} of ${typeItems.length} completed`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAddDeliverable(hub.id, typeMeta.value, hub.title)}
                    className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-white border border-[#C9AF7A]/80 hover:border-[#1F4020] text-xs font-medium text-[#1F4020] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>

                <div className="divide-y divide-[#E6DDC9] flex-1">
                  {typeItems.length === 0 ? (
                    <p className="px-5 py-5 text-xs text-[#8E8272] italic">
                      No {typeMeta.label.toLowerCase()} linked yet. Click Add to create one or link multiple.
                    </p>
                  ) : (
                    typeItems.map((del) => {
                      const sMeta = getDeliverableStatusMeta(del.completionStatus);
                      const linkedLabel = resolveLinkedRecordLabel(
                        del.linkedCollection,
                        del.linkedRecordId
                      );
                      const extUrl = safeHttpsUrl(del.externalUrl);
                      return (
                        <div key={del.id} className="p-4 space-y-2.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${sMeta.dotClass}`}
                                  aria-hidden="true"
                                />
                                <p className="text-sm font-medium text-[#1F4020] break-words">
                                  {del.title}
                                </p>
                              </div>
                              {del.dueDate && (
                                <p className="mt-1 text-[11px] text-[#6B6256] tabular-nums">
                                  Due: {del.dueDate}
                                </p>
                              )}
                              {linkedLabel && (
                                <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#566B50]">
                                  <Link2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  <span className="truncate">{linkedLabel}</span>
                                </p>
                              )}
                              {extUrl && (
                                <a
                                  href={extUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#7D5D1E] hover:underline"
                                >
                                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  <span>Open link</span>
                                </a>
                              )}
                              {del.notes && (
                                <p className="mt-1.5 text-xs text-[#4A423A] whitespace-pre-wrap">
                                  {del.notes}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditDeliverable(del)}
                                aria-label={`Edit ${del.title}`}
                                className="w-7 h-7 rounded-lg border border-[#C9AF7A]/70 hover:bg-[#F3EDE0] flex items-center justify-center cursor-pointer"
                              >
                                <Pencil className="w-3 h-3 text-[#1F4020]" aria-hidden="true" />
                              </button>
                              {confirmDeleteDelId === del.id ? (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteDeliverable(del.id)}
                                  className="h-7 px-2 rounded-lg bg-[#8B3A2B] text-white text-[10px] cursor-pointer"
                                >
                                  Delete
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteDelId(del.id)}
                                  aria-label={`Delete ${del.title}`}
                                  className="w-7 h-7 rounded-lg border border-[#C9AF7A]/70 hover:bg-[#FDF2F0] flex items-center justify-center cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3 text-[#8B3A2B]" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <select
                              aria-label={`Completion status for ${del.title}`}
                              value={del.completionStatus}
                              disabled={updatingDelId === del.id}
                              onChange={(e) =>
                                void handleInlineDeliverableStatus(
                                  del.id,
                                  e.target.value as DeliverableCompletionStatus
                                )
                              }
                              className="h-8 px-2.5 rounded-lg border border-[#C9BFA9] bg-[#FAF6EE] text-xs text-[#2B2621]"
                            >
                              {VALID_DELIVERABLE_STATUSES.map((st) => (
                                <option key={st.value} value={st.value}>
                                  {st.label}
                                </option>
                              ))}
                            </select>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${sMeta.badgeClass}`}
                            >
                              {sMeta.label}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {selectedHub ? (
        renderDetailView(selectedHub)
      ) : (
        <>
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-3xl text-[#1F4020]">Central Topics &amp; Deliverables</h2>
              <p className="mt-1 text-sm text-[#4A423A]">
                One central content record per main topic, linking multiple deliverables across blog,
                audio, video, short videos, Facebook posts, exercises, newsletter, and downloads.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateHub}
              className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium tracking-wide cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New central topic</span>
            </button>
          </div>

          {/* KPI strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: 'Central topics', value: `${summary.hubsCount}` },
              { label: 'Linked deliverables', value: `${summary.totalDel}` },
              { label: 'Completed', value: `${summary.completed}` },
              { label: 'In progress / review', value: `${summary.active}` },
              { label: 'Completion rate', value: `${summary.pct}%` },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-[#C9AF7A]/60 bg-white px-4 py-3"
              >
                <p className="text-[11px] uppercase tracking-wider font-medium text-[#7D5D1E]">
                  {stat.label}
                </p>
                <p className="mt-1 font-serif text-2xl text-[#1F4020] tabular-nums">{stat.value}</p>
              </div>
            ))}
          </div>

          {/* Filter bar */}
          <div className="bg-[#FAF6EE] rounded-2xl border border-[#C9AF7A]/60 p-4 grid sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr] gap-2.5">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#6B6256] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search central topics or deliverables…"
                aria-label="Search central topics"
                className="w-full h-9 pl-8 pr-3 rounded-lg bg-white border border-[#C9BFA9] text-xs text-[#2B2621]"
              />
            </div>

            <select
              aria-label="Filter central topics by pillar"
              value={filterPillar}
              onChange={(e) => setFilterPillar(e.target.value)}
              className="h-9 px-2.5 rounded-lg bg-white border border-[#C9BFA9] text-xs text-[#2B2621]"
            >
              <option value="all">All pillars</option>
              {VALID_BLOG_CATEGORIES.map((pillar) => (
                <option key={pillar} value={pillar}>
                  {pillar}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter central topics by status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="h-9 px-2.5 rounded-lg bg-white border border-[#C9BFA9] text-xs text-[#2B2621]"
            >
              <option value="all">All statuses</option>
              {VALID_HUB_STATUSES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          {/* Hub Cards Grid */}
          {filteredHubs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-[#C9AF7A]/80 p-10 text-center space-y-3">
              <p className="font-serif text-2xl text-[#1F4020]">
                {hubs.length === 0
                  ? 'No central content records yet.'
                  : 'No central topics match your filters.'}
              </p>
              <p className="text-sm text-[#4A423A]">
                Create a central topic (or pull one from your Topic Bank) to track all 8 deliverable
                formats from one place.
              </p>
              {hubs.length === 0 && (
                <button
                  type="button"
                  onClick={openCreateHub}
                  className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-[#1F4020] text-white text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Create first central topic</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredHubs.map((hub) => {
                const hubItems = deliverablesByHub.get(hub.id) || [];
                const completedCount = hubItems.filter(
                  (d) => d.completionStatus === 'completed'
                ).length;
                const pct =
                  hubItems.length > 0 ? Math.round((completedCount / hubItems.length) * 100) : 0;
                const statusMeta = getHubStatusMeta(hub.status);

                return (
                  <article
                    key={hub.id}
                    className="bg-white rounded-2xl border border-[#C9AF7A]/60 p-6 space-y-4 hover:border-[#1F4020]/50 transition-colors"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] uppercase tracking-[0.12em] font-bold text-[#7D5D1E]">
                            {hub.pillar}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                          {hub.series && (
                            <span className="text-xs text-[#6B6256]">· {hub.series}</span>
                          )}
                          {hub.targetPublishDate && (
                            <span className="text-xs text-[#6B6256] tabular-nums">
                              · Target {hub.targetPublishDate}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedHubId(hub.id)}
                          className="text-left font-serif text-2xl sm:text-3xl text-[#1F4020] hover:underline cursor-pointer"
                        >
                          {hub.title}
                        </button>
                        {hub.centralMessage && (
                          <p className="text-sm text-[#4A423A] max-w-3xl line-clamp-2">
                            {hub.centralMessage}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedHubId(hub.id)}
                          className="h-9 px-4 rounded-full bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium cursor-pointer"
                        >
                          Manage deliverables
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditHub(hub)}
                          aria-label={`Edit ${hub.title}`}
                          className="w-9 h-9 rounded-lg border border-[#C9AF7A]/70 hover:bg-[#F3EDE0] flex items-center justify-center cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5 text-[#1F4020]" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#4A423A]">
                        <span>Deliverables completed</span>
                        <span className="tabular-nums font-medium text-[#1F4020]">
                          {completedCount} / {hubItems.length} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#F3EDE0] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#1F4020] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {/* 8-Deliverable status matrix */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-1">
                      {VALID_DELIVERABLE_TYPES.map((typeMeta) => {
                        const tItems = hubItems.filter(
                          (d) => d.deliverableType === typeMeta.value
                        );
                        const done = tItems.filter((d) => d.completionStatus === 'completed').length;
                        const hasActive = tItems.some(
                          (d) =>
                            d.completionStatus === 'in_progress' ||
                            d.completionStatus === 'in_review' ||
                            d.completionStatus === 'ready'
                        );
                        const allDone = tItems.length > 0 && done === tItems.length;

                        return (
                          <button
                            key={typeMeta.value}
                            type="button"
                            onClick={() => setSelectedHubId(hub.id)}
                            className={`rounded-xl border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                              allDone
                                ? 'bg-[#EDF3EB] border-[#566B50]/50 text-[#1F4020]'
                                : hasActive
                                ? 'bg-[#FCF5E5] border-[#C59B42]/60 text-[#7D5D1E]'
                                : tItems.length > 0
                                ? 'bg-[#FBF7EE] border-[#C9AF7A]/70 text-[#4A423A]'
                                : 'bg-white border-dashed border-[#D8D0C2] text-[#8E8272]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-bold truncate">
                                {typeMeta.shortLabel}
                              </span>
                              {allDone && (
                                <CheckCircle2
                                  className="w-3 h-3 text-[#1F4020] shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] tabular-nums">
                              {tItems.length === 0 ? '—' : `${done}/${tItems.length}`}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Central Topic Modal */}
      {hubModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2D1B]/55"
          role="dialog"
          aria-modal="true"
          aria-label={hubForm.id ? 'Edit central content record' : 'Create central content record'}
          onClick={() => setHubModalOpen(false)}
        >
          <form
            onSubmit={handleSaveHub}
            noValidate
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#FBF7EE] rounded-2xl border border-[#C59B42]/75 shadow-xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E6DDC9] pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#7D5D1E] font-bold">
                  Central Content Record
                </p>
                <h3 className="mt-1 font-serif text-3xl text-[#1F4020]">
                  {hubForm.id ? 'Edit main topic' : 'Create main topic hub'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHubModalOpen(false)}
                aria-label="Close topic hub editor"
                className="w-9 h-9 rounded-full border border-[#C9AF7A]/70 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {!hubForm.id && topics.length > 0 && (
              <div>
                <label htmlFor="hub-source-topic" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Optional: Pre-fill from Topic Bank
                </label>
                <select
                  id="hub-source-topic"
                  value={hubForm.sourceTopicId}
                  onChange={(e) => handleApplyTopicBankSeed(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm"
                >
                  <option value="">Start from scratch…</option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.pillar})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="hub-title" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                Main topic title <span className="text-[#7D5D1E]">*</span>
              </label>
              <input
                id="hub-title"
                type="text"
                required
                maxLength={LIMITS.title}
                value={hubForm.title}
                onChange={(e) => setHubForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g., Making peace with chapters that ended without closure"
                className="w-full h-11 px-4 rounded-lg bg-white border border-[#C9BFA9] text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="hub-pillar" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Content pillar
                </label>
                <select
                  id="hub-pillar"
                  value={hubForm.pillar}
                  onChange={(e) =>
                    setHubForm((p) => ({ ...p, pillar: e.target.value as BlogCategory }))
                  }
                  className="w-full h-11 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm"
                >
                  {VALID_BLOG_CATEGORIES.map((pillar) => (
                    <option key={pillar} value={pillar}>
                      {pillar}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="hub-status" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Overall topic status
                </label>
                <select
                  id="hub-status"
                  value={hubForm.status}
                  onChange={(e) =>
                    setHubForm((p) => ({ ...p, status: e.target.value as ContentHubStatus }))
                  }
                  className="w-full h-11 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm"
                >
                  {VALID_HUB_STATUSES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="hub-series" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Series
                </label>
                <select
                  id="hub-series"
                  value={
                    CALENDAR_SERIES_SUGGESTIONS.includes(hubForm.series)
                      ? hubForm.series
                      : 'Standalone'
                  }
                  onChange={(e) => setHubForm((p) => ({ ...p, series: e.target.value }))}
                  className="w-full h-11 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm"
                >
                  {CALENDAR_SERIES_SUGGESTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="hub-date" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Target publication date (optional)
                </label>
                <input
                  id="hub-date"
                  type="date"
                  value={hubForm.targetPublishDate}
                  onChange={(e) =>
                    setHubForm((p) => ({ ...p, targetPublishDate: e.target.value }))
                  }
                  className="w-full h-11 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="hub-message" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                Central message
              </label>
              <textarea
                id="hub-message"
                rows={2}
                maxLength={LIMITS.topicCentralMessage}
                value={hubForm.centralMessage}
                onChange={(e) => setHubForm((p) => ({ ...p, centralMessage: e.target.value }))}
                className="w-full p-3 rounded-lg bg-white border border-[#C9BFA9] text-sm resize-y"
              />
            </div>

            <div>
              <label htmlFor="hub-problem" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                Audience problem
              </label>
              <textarea
                id="hub-problem"
                rows={2}
                maxLength={LIMITS.topicProblem}
                value={hubForm.audienceProblem}
                onChange={(e) => setHubForm((p) => ({ ...p, audienceProblem: e.target.value }))}
                className="w-full p-3 rounded-lg bg-white border border-[#C9BFA9] text-sm resize-y"
              />
            </div>

            <div>
              <label htmlFor="hub-notes" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                Production notes
              </label>
              <textarea
                id="hub-notes"
                rows={3}
                maxLength={LIMITS.hubNotes}
                value={hubForm.notes}
                onChange={(e) => setHubForm((p) => ({ ...p, notes: e.target.value }))}
                className="w-full p-3 rounded-lg bg-white border border-[#C9BFA9] text-sm resize-y"
              />
            </div>

            {hubFormError && (
              <p role="alert" className="text-sm text-[#8B3A2B]">
                {hubFormError}
              </p>
            )}

            <div className="pt-4 border-t border-[#E6DDC9] flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setHubModalOpen(false)}
                className="h-10 px-5 rounded-full border border-[#C9AF7A]/70 bg-white text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingHub}
                className="h-10 px-6 rounded-full bg-[#1F4020] hover:bg-[#173218] disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
              >
                {savingHub ? 'Saving…' : hubForm.id ? 'Save changes' : 'Create topic hub'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Deliverable Modal */}
      {delModalOpen && delForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2D1B]/55"
          role="dialog"
          aria-modal="true"
          aria-label={delForm.id ? 'Edit deliverable' : 'Add linked deliverable'}
          onClick={() => setDelModalOpen(false)}
        >
          <form
            onSubmit={handleSaveDeliverable}
            noValidate
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-[#FBF7EE] rounded-2xl border border-[#C59B42]/75 shadow-xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E6DDC9] pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#7D5D1E] font-bold">
                  Linked Deliverable
                </p>
                <h3 className="mt-1 font-serif text-2xl text-[#1F4020]">
                  {delForm.id ? 'Edit deliverable' : 'Add linked deliverable'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDelModalOpen(false)}
                aria-label="Close deliverable editor"
                className="w-8 h-8 rounded-full border border-[#C9AF7A]/70 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="del-type" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Deliverable type
                </label>
                <select
                  id="del-type"
                  value={delForm.deliverableType}
                  onChange={(e) => {
                    const nextType = e.target.value as DeliverableType;
                    const meta = VALID_DELIVERABLE_TYPES.find((t) => t.value === nextType);
                    setDelForm((p) =>
                      p
                        ? {
                            ...p,
                            deliverableType: nextType,
                            linkedCollection: meta?.linkedCollection || '',
                            linkedRecordId: '',
                          }
                        : p
                    );
                  }}
                  className="w-full h-10 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm"
                >
                  {VALID_DELIVERABLE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="del-status" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Completion status
                </label>
                <select
                  id="del-status"
                  value={delForm.completionStatus}
                  onChange={(e) =>
                    setDelForm((p) =>
                      p
                        ? {
                            ...p,
                            completionStatus: e.target.value as DeliverableCompletionStatus,
                          }
                        : p
                    )
                  }
                  className="w-full h-10 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm"
                >
                  {VALID_DELIVERABLE_STATUSES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="del-title" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                Deliverable title <span className="text-[#7D5D1E]">*</span>
              </label>
              <input
                id="del-title"
                type="text"
                required
                maxLength={LIMITS.title}
                value={delForm.title}
                onChange={(e) => setDelForm((p) => (p ? { ...p, title: e.target.value } : p))}
                placeholder="e.g., Short video 1: Three quiet signs of burnout"
                className="w-full h-10 px-3.5 rounded-lg bg-white border border-[#C9BFA9] text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="del-due" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Due date (optional)
                </label>
                <input
                  id="del-due"
                  type="date"
                  value={delForm.dueDate}
                  onChange={(e) => setDelForm((p) => (p ? { ...p, dueDate: e.target.value } : p))}
                  className="w-full h-10 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm"
                />
              </div>

              <div>
                <label htmlFor="del-col" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Link existing CMS record (optional)
                </label>
                <select
                  id="del-col"
                  value={delForm.linkedCollection}
                  onChange={(e) =>
                    setDelForm((p) =>
                      p
                        ? {
                            ...p,
                            linkedCollection: e.target.value as LinkedContentCollection,
                            linkedRecordId: '',
                          }
                        : p
                    )
                  }
                  className="w-full h-10 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm"
                >
                  <option value="">None</option>
                  <option value="articles">Articles</option>
                  <option value="audio_episodes">Audio episodes</option>
                  <option value="videos">Videos</option>
                  <option value="reflection_exercises">Reflection exercises</option>
                  <option value="journals">Journals</option>
                  <option value="resources">Resources</option>
                </select>
              </div>
            </div>

            {delForm.linkedCollection && (
              <div>
                <label htmlFor="del-rec" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Select record
                </label>
                <select
                  id="del-rec"
                  value={delForm.linkedRecordId}
                  onChange={(e) =>
                    setDelForm((p) => (p ? { ...p, linkedRecordId: e.target.value } : p))
                  }
                  className="w-full h-10 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm"
                >
                  <option value="">— No specific record selected —</option>
                  {(recordOptionsByCollection[delForm.linkedCollection] || []).map((rec) => (
                    <option key={rec.id} value={rec.id}>
                      {rec.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="del-url" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                External URL (https://, optional)
              </label>
              <input
                id="del-url"
                type="url"
                maxLength={LIMITS.url}
                value={delForm.externalUrl}
                onChange={(e) =>
                  setDelForm((p) => (p ? { ...p, externalUrl: e.target.value } : p))
                }
                placeholder="https://..."
                className="w-full h-10 px-3.5 rounded-lg bg-white border border-[#C9BFA9] text-sm"
              />
            </div>

            <div>
              <label htmlFor="del-notes" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                Notes / draft copy / checklist
              </label>
              <textarea
                id="del-notes"
                rows={3}
                maxLength={LIMITS.deliverableNotes}
                value={delForm.notes}
                onChange={(e) => setDelForm((p) => (p ? { ...p, notes: e.target.value } : p))}
                placeholder="Draft Facebook caption, newsletter hook, recording reminders, or download link notes…"
                className="w-full p-3 rounded-lg bg-white border border-[#C9BFA9] text-sm resize-y"
              />
            </div>

            {delFormError && (
              <p role="alert" className="text-sm text-[#8B3A2B]">
                {delFormError}
              </p>
            )}

            <div className="pt-4 border-t border-[#E6DDC9] flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDelModalOpen(false)}
                className="h-10 px-5 rounded-full border border-[#C9AF7A]/70 bg-white text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingDel}
                className="h-10 px-6 rounded-full bg-[#1F4020] hover:bg-[#173218] disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
              >
                {savingDel ? 'Saving…' : delForm.id ? 'Save deliverable' : 'Add deliverable'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
