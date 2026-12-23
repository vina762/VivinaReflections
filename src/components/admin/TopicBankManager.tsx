import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CalendarPlus,
  Copy,
  Download,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BlogCategory,
  CalendarChannel,
  TopicDevelopmentStatus,
  TopicPriority,
} from '../../types';
import {
  deleteTopicBankItem,
  saveCalendarItem,
  saveTopicBankItem,
  updateTopicBankStatus,
  type StoredTopicBankItem,
} from '../../firebase/contentService';
import {
  CALENDAR_SERIES_SUGGESTIONS,
  LIMITS,
  sanitizeCsvCell,
  VALID_BLOG_CATEGORIES,
  VALID_CALENDAR_CHANNELS,
  VALID_TOPIC_PRIORITIES,
  VALID_TOPIC_STATUSES,
  validateTopicBankInput,
} from '../../firebase/validators';

interface TopicBankManagerProps {
  adminUid: string;
  items: StoredTopicBankItem[];
  onChanged: (refreshCalendarAlso?: boolean) => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}

type DisplayMode = 'cards' | 'table';
type SortMode = 'priority' | 'title' | 'status';

interface FormState {
  id?: string;
  title: string;
  pillar: BlogCategory;
  audienceProblem: string;
  centralMessage: string;
  articleAngle: string;
  audioAngle: string;
  videoAngle: string;
  reflectionExercise: string;
  relatedTopicsText: string;
  priority: TopicPriority;
  developmentStatus: TopicDevelopmentStatus;
}

interface ScheduleModalState {
  topic: StoredTopicBankItem;
  publicationDate: string;
  deadlineDate: string;
  channels: CalendarChannel[];
  series: string;
}

const NINETY_DAY_TARGET = 90;
const PRIORITY_RANK: Record<TopicPriority, number> = { high: 0, medium: 1, low: 2 };
const STATUS_RANK: Record<TopicDevelopmentStatus, number> = {
  ready: 0,
  outlined: 1,
  researching: 2,
  backlog: 3,
  scheduled: 4,
  published: 5,
  archived: 6,
};

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function emptyForm(): FormState {
  return {
    title: '',
    pillar: VALID_BLOG_CATEGORIES[0],
    audienceProblem: '',
    centralMessage: '',
    articleAngle: '',
    audioAngle: '',
    videoAngle: '',
    reflectionExercise: '',
    relatedTopicsText: '',
    priority: 'medium',
    developmentStatus: 'backlog',
  };
}

function itemToForm(item: StoredTopicBankItem): FormState {
  return {
    id: item.id,
    title: item.title,
    pillar: item.pillar,
    audienceProblem: item.audienceProblem,
    centralMessage: item.centralMessage,
    articleAngle: item.articleAngle,
    audioAngle: item.audioAngle,
    videoAngle: item.videoAngle,
    reflectionExercise: item.reflectionExercise,
    relatedTopicsText: item.relatedTopics.join(', '),
    priority: item.priority,
    developmentStatus: item.developmentStatus,
  };
}

function parseRelatedTopics(text: string): string[] {
  return Array.from(
    new Set(
      text
        .split(/[,;\n]/)
        .map((t) => t.trim().slice(0, LIMITS.relatedTopicItem))
        .filter((t) => t.length > 0)
    )
  ).slice(0, LIMITS.relatedTopicsCount);
}

function getPriorityMeta(priority: TopicPriority) {
  return VALID_TOPIC_PRIORITIES.find((p) => p.value === priority) || VALID_TOPIC_PRIORITIES[1];
}

function getStatusMeta(status: TopicDevelopmentStatus) {
  return VALID_TOPIC_STATUSES.find((s) => s.value === status) || VALID_TOPIC_STATUSES[0];
}

export function TopicBankManager({
  adminUid,
  items,
  onChanged,
  onFeedback,
}: TopicBankManagerProps) {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('cards');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPillar, setFilterPillar] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortMode, setSortMode] = useState<SortMode>('priority');

  // Quick capture bar for rapidly building 90+ days of ideas
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPillar, setQuickPillar] = useState<BlogCategory>(VALID_BLOG_CATEGORIES[0]);
  const [quickPriority, setQuickPriority] = useState<TopicPriority>('medium');
  const [quickSaving, setQuickSaving] = useState(false);

  // Full editor modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<FormState>(() => emptyForm());
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  // Schedule-to-calendar modal
  const [scheduleModal, setScheduleModal] = useState<ScheduleModalState | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  useEffect(() => {
    if (!editorOpen && !scheduleModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditorOpen(false);
        setScheduleModal(null);
        setConfirmDeleteId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [editorOpen, scheduleModal]);

  const summary = useMemo(() => {
    const activeRunway = items.filter((i) => i.developmentStatus !== 'archived').length;
    const highPriority = items.filter(
      (i) => i.priority === 'high' && i.developmentStatus !== 'archived'
    ).length;
    const ready = items.filter((i) => i.developmentStatus === 'ready').length;
    const scheduledOrPublished = items.filter(
      (i) => i.developmentStatus === 'scheduled' || i.developmentStatus === 'published'
    ).length;
    const runwayPct = Math.min(100, Math.round((activeRunway / NINETY_DAY_TARGET) * 100));
    return {
      total: items.length,
      activeRunway,
      highPriority,
      ready,
      scheduledOrPublished,
      runwayPct,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      if (filterPillar !== 'all' && item.pillar !== filterPillar) return false;
      if (filterPriority !== 'all' && item.priority !== filterPriority) return false;
      if (filterStatus !== 'all' && item.developmentStatus !== filterStatus) return false;
      if (q) {
        const hay = [
          item.title,
          item.pillar,
          item.audienceProblem,
          item.centralMessage,
          item.articleAngle,
          item.audioAngle,
          item.videoAngle,
          item.reflectionExercise,
          item.relatedTopics.join(' '),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortMode === 'title') {
        return a.title.localeCompare(b.title);
      }
      if (sortMode === 'status') {
        const diff = STATUS_RANK[a.developmentStatus] - STATUS_RANK[b.developmentStatus];
        return diff !== 0 ? diff : PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      }
      const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      return pDiff !== 0 ? pDiff : a.title.localeCompare(b.title);
    });
    return list;
  }, [items, searchQuery, filterPillar, filterPriority, filterStatus, sortMode]);

  const hasFilters =
    searchQuery.trim() !== '' ||
    filterPillar !== 'all' ||
    filterPriority !== 'all' ||
    filterStatus !== 'all';

  const handleQuickAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (quickTitle.trim().length < 2) {
      onFeedback('Please enter a topic title (at least 2 characters).', true);
      return;
    }
    setQuickSaving(true);
    try {
      await saveTopicBankItem(adminUid, {
        title: quickTitle.trim(),
        pillar: quickPillar,
        audienceProblem: '',
        centralMessage: '',
        articleAngle: '',
        audioAngle: '',
        videoAngle: '',
        reflectionExercise: '',
        relatedTopics: [],
        priority: quickPriority,
        developmentStatus: 'backlog',
      });
      setQuickTitle('');
      await onChanged(false);
      onFeedback('Topic added to backlog.');
    } catch {
      onFeedback('Could not save topic idea. Check your administrator permissions.', true);
    } finally {
      setQuickSaving(false);
    }
  };

  const openCreateModal = () => {
    setForm(emptyForm());
    setFormError(null);
    setConfirmDeleteId(null);
    setEditorOpen(true);
  };

  const openEditModal = (item: StoredTopicBankItem) => {
    setForm(itemToForm(item));
    setFormError(null);
    setConfirmDeleteId(null);
    setEditorOpen(true);
  };

  const openDuplicateModal = (item: StoredTopicBankItem) => {
    const base = itemToForm(item);
    setForm({
      ...base,
      id: undefined,
      title: `${item.title} (Copy)`.slice(0, LIMITS.title),
      developmentStatus: 'backlog',
    });
    setFormError(null);
    setConfirmDeleteId(null);
    setEditorOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const relatedTopics = parseRelatedTopics(form.relatedTopicsText);
    const err = validateTopicBankInput({
      title: form.title,
      pillar: form.pillar,
      audienceProblem: form.audienceProblem,
      centralMessage: form.centralMessage,
      articleAngle: form.articleAngle,
      audioAngle: form.audioAngle,
      videoAngle: form.videoAngle,
      reflectionExercise: form.reflectionExercise,
      relatedTopics,
      priority: form.priority,
      developmentStatus: form.developmentStatus,
    });

    if (err) {
      setFormError(err);
      return;
    }

    setSaving(true);
    try {
      await saveTopicBankItem(adminUid, {
        id: form.id,
        title: form.title,
        pillar: form.pillar,
        audienceProblem: form.audienceProblem,
        centralMessage: form.centralMessage,
        articleAngle: form.articleAngle,
        audioAngle: form.audioAngle,
        videoAngle: form.videoAngle,
        reflectionExercise: form.reflectionExercise,
        relatedTopics,
        priority: form.priority,
        developmentStatus: form.developmentStatus,
      });
      setEditorOpen(false);
      await onChanged(false);
      onFeedback(form.id ? 'Topic bank entry updated.' : 'Topic saved to bank.');
    } catch {
      setFormError('Could not save topic entry. Check your permissions and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: TopicDevelopmentStatus) => {
    setUpdatingStatusId(id);
    try {
      await updateTopicBankStatus(id, nextStatus);
      await onChanged(false);
      onFeedback(`Development status updated to ${getStatusMeta(nextStatus).label}.`);
    } catch {
      onFeedback('Could not update topic status.', true);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTopicBankItem(id);
      setConfirmDeleteId(null);
      if (editorOpen && form.id === id) {
        setEditorOpen(false);
      }
      await onChanged(false);
      onFeedback('Topic deleted from bank.');
    } catch {
      onFeedback('Could not delete topic entry.', true);
    }
  };

  const openScheduleModal = (topic: StoredTopicBankItem) => {
    const defaultChannels: CalendarChannel[] = [];
    if (topic.articleAngle.trim()) defaultChannels.push('Blog');
    if (topic.audioAngle.trim()) defaultChannels.push('Audio');
    if (topic.videoAngle.trim()) defaultChannels.push('Video');
    if (topic.reflectionExercise.trim()) defaultChannels.push('Exercise');
    setScheduleError(null);
    setScheduleModal({
      topic,
      publicationDate: getTodayIso(),
      deadlineDate: '',
      channels: defaultChannels.length > 0 ? defaultChannels : ['Blog'],
      series: 'Standalone',
    });
  };

  const toggleScheduleChannel = (ch: CalendarChannel) => {
    setScheduleModal((prev) => {
      if (!prev) return prev;
      const exists = prev.channels.includes(ch);
      if (exists && prev.channels.length === 1) return prev;
      return {
        ...prev,
        channels: exists
          ? prev.channels.filter((item) => item !== ch)
          : [...prev.channels, ch],
      };
    });
  };

  const handleConfirmSchedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!scheduleModal) return;
    setScheduleError(null);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduleModal.publicationDate)) {
      setScheduleError('Please choose a valid publication date.');
      return;
    }

    const { topic } = scheduleModal;
    const noteLines = [
      topic.audienceProblem ? `Audience problem: ${topic.audienceProblem}` : '',
      topic.centralMessage ? `Central message: ${topic.centralMessage}` : '',
      topic.articleAngle ? `Article angle: ${topic.articleAngle}` : '',
      topic.audioAngle ? `Audio angle: ${topic.audioAngle}` : '',
      topic.videoAngle ? `Video angle: ${topic.videoAngle}` : '',
      topic.reflectionExercise ? `Reflection exercise: ${topic.reflectionExercise}` : '',
      topic.relatedTopics.length > 0 ? `Related topics: ${topic.relatedTopics.join(', ')}` : '',
    ].filter(Boolean);

    setScheduling(true);
    try {
      await saveCalendarItem(adminUid, {
        title: topic.title,
        pillar: topic.pillar,
        publicationDate: scheduleModal.publicationDate,
        deadlineDate: scheduleModal.deadlineDate,
        channels: scheduleModal.channels,
        series: scheduleModal.series,
        notes: noteLines.join('\n').slice(0, LIMITS.calendarNotes),
        status: 'idea',
      });
      await updateTopicBankStatus(topic.id, 'scheduled');
      setScheduleModal(null);
      await onChanged(true);
      onFeedback('Topic scheduled onto the Editorial Content Calendar.');
    } catch {
      setScheduleError('Could not schedule topic to the calendar. Please try again.');
    } finally {
      setScheduling(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Title',
      'Pillar',
      'Priority',
      'Development Status',
      'Audience Problem',
      'Central Message',
      'Article Angle',
      'Audio Angle',
      'Video Angle',
      'Reflection Exercise',
      'Related Topics',
    ]
      .map(sanitizeCsvCell)
      .join(',');

    const rows = filteredItems.map((item) =>
      [
        item.title,
        item.pillar,
        item.priority,
        item.developmentStatus,
        item.audienceProblem,
        item.centralMessage,
        item.articleAngle,
        item.audioAngle,
        item.videoAngle,
        item.reflectionExercise,
        item.relatedTopics.join('; '),
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );

    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vivina-reflections-topic-bank.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl text-[#1F4020]">Topic Bank</h2>
          <p className="mt-1 text-sm text-[#4A423A]">
            Store and develop 90+ days of future topic ideas across reading, audio, video, and reflection exercises.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {items.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full border border-[#C9AF7A]/70 bg-white text-xs font-medium text-[#2B2621] hover:bg-[#F7F2E7] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium tracking-wide cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add full topic</span>
          </button>
        </div>
      </div>

      {/* 90-day runway KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="col-span-2 lg:col-span-1 rounded-xl border border-[#C9AF7A]/70 bg-[#F3EDE0] px-4 py-3">
          <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider font-bold text-[#7D5D1E]">
            <span>90-day runway</span>
            <span className="tabular-nums">{summary.runwayPct}%</span>
          </div>
          <p className="mt-1 font-serif text-2xl text-[#1F4020] tabular-nums">
            {summary.activeRunway}
            <span className="text-sm font-sans font-normal text-[#6B6256]"> / {NINETY_DAY_TARGET}</span>
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-white/80 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1F4020] transition-all"
              style={{ width: `${summary.runwayPct}%` }}
            />
          </div>
        </div>

        {[
          { label: 'Total stored', value: summary.total },
          { label: 'High priority', value: summary.highPriority },
          { label: 'Ready to produce', value: summary.ready },
          { label: 'Scheduled / Published', value: summary.scheduledOrPublished },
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

      {/* Quick capture bar */}
      <form
        onSubmit={handleQuickAdd}
        className="bg-white rounded-2xl border border-[#C9AF7A]/60 p-4 flex flex-col lg:flex-row lg:items-center gap-3"
      >
        <input
          type="text"
          maxLength={LIMITS.title}
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Quick-capture a future topic idea (expand angles anytime)…"
          aria-label="Quick add topic title"
          className="flex-1 h-10 px-4 rounded-lg bg-[#FAF6EE] border border-[#C9BFA9] text-sm text-[#2B2621] placeholder:text-[#6B6256] focus:outline-none focus:border-[#1F4020]"
        />
        <select
          aria-label="Quick add pillar"
          value={quickPillar}
          onChange={(e) => setQuickPillar(e.target.value as BlogCategory)}
          className="h-10 px-3 rounded-lg bg-[#FAF6EE] border border-[#C9BFA9] text-xs text-[#2B2621]"
        >
          {VALID_BLOG_CATEGORIES.map((pillar) => (
            <option key={pillar} value={pillar}>
              {pillar}
            </option>
          ))}
        </select>
        <select
          aria-label="Quick add priority"
          value={quickPriority}
          onChange={(e) => setQuickPriority(e.target.value as TopicPriority)}
          className="h-10 px-3 rounded-lg bg-[#FAF6EE] border border-[#C9BFA9] text-xs text-[#2B2621]"
        >
          {VALID_TOPIC_PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label} priority
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={quickSaving}
          className="h-10 px-5 rounded-lg bg-[#566B50] hover:bg-[#465941] disabled:opacity-60 text-white text-xs font-medium whitespace-nowrap cursor-pointer"
        >
          {quickSaving ? 'Saving…' : 'Quick add'}
        </button>
      </form>

      {/* Search, filter & view toolbar */}
      <div className="bg-[#FAF6EE] rounded-2xl border border-[#C9AF7A]/60 p-4 space-y-3">
        <div className="grid sm:grid-cols-2 lg:grid-cols-[1.6fr_repeat(3,1fr)_auto] gap-2.5">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-[#6B6256] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles, problems, messages, angles, exercises, related topics…"
              aria-label="Search topic bank"
              className="w-full h-9 pl-8 pr-3 rounded-lg bg-white border border-[#C9BFA9] text-xs text-[#2B2621] placeholder:text-[#6B6256] focus:outline-none focus:border-[#1F4020]"
            />
          </div>

          <select
            aria-label="Filter by content pillar"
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
            aria-label="Filter by priority"
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-white border border-[#C9BFA9] text-xs text-[#2B2621]"
          >
            <option value="all">All priorities</option>
            {VALID_TOPIC_PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by development status"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-white border border-[#C9BFA9] text-xs text-[#2B2621]"
          >
            <option value="all">All statuses</option>
            {VALID_TOPIC_STATUSES.map((st) => (
              <option key={st.value} value={st.value}>
                {st.label}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilterPillar('all');
                setFilterPriority('all');
                setFilterStatus('all');
              }}
              className="h-9 px-3 rounded-lg border border-[#C9AF7A]/70 bg-white text-xs text-[#7D5D1E] hover:bg-[#F3EDE0] cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[#E6DDC9] text-xs">
          <p className="text-[#4A423A]">
            Showing <strong className="text-[#1F4020] tabular-nums">{filteredItems.length}</strong>{' '}
            of {items.length} topic{items.length === 1 ? '' : 's'}
            <span className="text-[#6B6256]"> · capacity supports 300+ future ideas</span>
          </p>

          <div className="flex items-center gap-3">
            <select
              aria-label="Sort topic bank"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="h-8 px-2.5 rounded-lg bg-white border border-[#C9BFA9] text-xs text-[#2B2621]"
            >
              <option value="priority">Sort: Priority first</option>
              <option value="status">Sort: Ready to publish first</option>
              <option value="title">Sort: Alphabetical</option>
            </select>

            <div className="inline-flex rounded-full bg-white border border-[#C9AF7A]/70 p-0.5">
              <button
                type="button"
                onClick={() => setDisplayMode('cards')}
                aria-pressed={displayMode === 'cards'}
                aria-label="Cards view"
                className={`h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-xs cursor-pointer ${
                  displayMode === 'cards' ? 'bg-[#1F4020] text-white' : 'text-[#2B2621]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setDisplayMode('table')}
                aria-pressed={displayMode === 'table'}
                aria-label="Table view"
                className={`h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-xs cursor-pointer ${
                  displayMode === 'table' ? 'bg-[#1F4020] text-white' : 'text-[#2B2621]'
                }`}
              >
                <List className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Table</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Empty state */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-[#C9AF7A]/80 p-10 text-center space-y-2.5">
          <p className="font-serif text-2xl text-[#1F4020]">
            {hasFilters ? 'No topics match your search or filters.' : 'Start building your 90-day topic bank.'}
          </p>
          <p className="text-sm text-[#4A423A]">
            {hasFilters
              ? 'Clear the active filters to view all saved ideas.'
              : 'Use the quick-capture bar above to log future topic ideas rapidly, or add a fully developed brief.'}
          </p>
        </div>
      ) : displayMode === 'cards' ? (
        <div className="grid lg:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const pMeta = getPriorityMeta(item.priority);
            const sMeta = getStatusMeta(item.developmentStatus);
            return (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-[#C9AF7A]/60 p-6 flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] uppercase tracking-[0.12em] font-bold text-[#7D5D1E]">
                        {item.pillar}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${pMeta.badgeClass}`}
                      >
                        {pMeta.label}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${sMeta.badgeClass}`}
                      >
                        {sMeta.label}
                      </span>
                    </div>
                    <h3 className="font-serif text-2xl text-[#1F4020] leading-snug">
                      {item.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openScheduleModal(item)}
                      title="Schedule to Content Calendar"
                      aria-label={`Schedule ${item.title} to calendar`}
                      className="h-8 px-2.5 rounded-lg border border-[#566B50]/45 bg-[#EDF3EB] text-[#1F4020] hover:bg-[#DDE9D9] inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Schedule</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      aria-label={`Edit ${item.title}`}
                      className="w-8 h-8 rounded-lg border border-[#C9AF7A]/70 hover:bg-[#F3EDE0] flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#1F4020]" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openDuplicateModal(item)}
                      aria-label={`Duplicate ${item.title}`}
                      className="w-8 h-8 rounded-lg border border-[#C9AF7A]/70 hover:bg-[#F3EDE0] flex items-center justify-center cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#4A423A]" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {(item.audienceProblem || item.centralMessage) && (
                  <div className="grid sm:grid-cols-2 gap-3 text-xs leading-relaxed">
                    {item.audienceProblem && (
                      <div className="rounded-xl bg-[#FBF7EE] border border-[#E6DDC9] p-3">
                        <p className="font-bold text-[#7D5D1E] uppercase tracking-wider text-[10px] mb-1">
                          Audience problem
                        </p>
                        <p className="text-[#4A423A]">{item.audienceProblem}</p>
                      </div>
                    )}
                    {item.centralMessage && (
                      <div className="rounded-xl bg-[#FBF7EE] border border-[#E6DDC9] p-3">
                        <p className="font-bold text-[#1F4020] uppercase tracking-wider text-[10px] mb-1">
                          Central message
                        </p>
                        <p className="text-[#4A423A]">{item.centralMessage}</p>
                      </div>
                    )}
                  </div>
                )}

                {(item.articleAngle || item.audioAngle || item.videoAngle || item.reflectionExercise) && (
                  <dl className="space-y-1.5 text-xs text-[#4A423A] border-t border-[#E6DDC9] pt-3">
                    {item.articleAngle && (
                      <div>
                        <dt className="inline font-bold text-[#2B2621]">Article angle: </dt>
                        <dd className="inline">{item.articleAngle}</dd>
                      </div>
                    )}
                    {item.audioAngle && (
                      <div>
                        <dt className="inline font-bold text-[#2B2621]">Audio angle: </dt>
                        <dd className="inline">{item.audioAngle}</dd>
                      </div>
                    )}
                    {item.videoAngle && (
                      <div>
                        <dt className="inline font-bold text-[#2B2621]">Video angle: </dt>
                        <dd className="inline">{item.videoAngle}</dd>
                      </div>
                    )}
                    {item.reflectionExercise && (
                      <div>
                        <dt className="inline font-bold text-[#2B2621]">Reflection exercise: </dt>
                        <dd className="inline">{item.reflectionExercise}</dd>
                      </div>
                    )}
                  </dl>
                )}

                {item.relatedTopics.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {item.relatedTopics.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSearchQuery(tag)}
                        className="px-2 py-0.5 rounded-full bg-[#F3EDE0] border border-[#E6DDC9] text-[11px] text-[#4A423A] hover:border-[#1F4020] cursor-pointer"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-auto pt-3 border-t border-[#E6DDC9] flex flex-wrap items-center justify-between gap-2">
                  <select
                    aria-label={`Change development status for ${item.title}`}
                    value={item.developmentStatus}
                    disabled={updatingStatusId === item.id}
                    onChange={(e) =>
                      void handleStatusChange(
                        item.id,
                        e.target.value as TopicDevelopmentStatus
                      )
                    }
                    className="h-8 px-2.5 rounded-lg border border-[#C9BFA9] bg-[#FAF6EE] text-xs text-[#2B2621]"
                  >
                    {VALID_TOPIC_STATUSES.map((st) => (
                      <option key={st.value} value={st.value}>
                        {st.label}
                      </option>
                    ))}
                  </select>

                  {confirmDeleteId === item.id ? (
                    <span className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        className="h-8 px-2.5 rounded-lg bg-[#8B3A2B] text-white text-[11px] font-medium cursor-pointer"
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-8 px-2 rounded-lg border border-[#C9AF7A]/70 text-[11px] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11px] text-[#8B3A2B] hover:bg-[#FDF2F0] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#C9AF7A]/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead className="bg-[#F3EDE0] border-b border-[#E6DDC9] text-[11px] uppercase tracking-[0.1em] text-[#7D5D1E]">
                <tr>
                  <th className="py-3 px-4 font-bold">Topic &amp; Message</th>
                  <th className="py-3 px-4 font-bold">Pillar</th>
                  <th className="py-3 px-4 font-bold">Angles Logged</th>
                  <th className="py-3 px-4 font-bold">Priority</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DDC9] text-sm">
                {filteredItems.map((item) => {
                  const pMeta = getPriorityMeta(item.priority);
                  const angleTags = [
                    item.articleAngle ? 'Article' : '',
                    item.audioAngle ? 'Audio' : '',
                    item.videoAngle ? 'Video' : '',
                    item.reflectionExercise ? 'Exercise' : '',
                  ].filter(Boolean);
                  return (
                    <tr key={item.id} className="hover:bg-[#FAF7F2]/70 align-top">
                      <td className="py-3.5 px-4 max-w-[300px]">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="text-left font-medium text-[#1F4020] hover:underline cursor-pointer"
                        >
                          {item.title}
                        </button>
                        {item.centralMessage && (
                          <p className="mt-1 text-xs text-[#6B6256] line-clamp-2">
                            {item.centralMessage}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#2B2621] whitespace-nowrap">
                        {item.pillar}
                      </td>
                      <td className="py-3.5 px-4">
                        {angleTags.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {angleTags.map((tag) => (
                              <span
                                key={tag}
                                className="px-2 py-0.5 rounded bg-[#F3EDE0] border border-[#E6DDC9] text-[10px] text-[#2B2621]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-[#8E8272]">Needs brief</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${pMeta.badgeClass}`}
                        >
                          {pMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Change development status for ${item.title}`}
                          value={item.developmentStatus}
                          disabled={updatingStatusId === item.id}
                          onChange={(e) =>
                            void handleStatusChange(
                              item.id,
                              e.target.value as TopicDevelopmentStatus
                            )
                          }
                          className="h-8 px-2 rounded-lg border border-[#C9BFA9] bg-[#FAF6EE] text-xs text-[#2B2621]"
                        >
                          {VALID_TOPIC_STATUSES.map((st) => (
                            <option key={st.value} value={st.value}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openScheduleModal(item)}
                            title="Schedule to Calendar"
                            aria-label={`Schedule ${item.title}`}
                            className="w-8 h-8 rounded-lg border border-[#566B50]/45 bg-[#EDF3EB] hover:bg-[#DDE9D9] flex items-center justify-center cursor-pointer"
                          >
                            <CalendarPlus className="w-3.5 h-3.5 text-[#1F4020]" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            aria-label={`Edit ${item.title}`}
                            className="w-8 h-8 rounded-lg border border-[#C9AF7A]/70 hover:bg-[#F3EDE0] flex items-center justify-center cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[#1F4020]" aria-hidden="true" />
                          </button>
                          {confirmDeleteId === item.id ? (
                            <button
                              type="button"
                              onClick={() => void handleDelete(item.id)}
                              className="h-8 px-2 rounded-lg bg-[#8B3A2B] text-white text-[11px] cursor-pointer"
                            >
                              Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label={`Delete ${item.title}`}
                              className="w-8 h-8 rounded-lg border border-[#C9AF7A]/70 hover:bg-[#FDF2F0] flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-[#8B3A2B]" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Full Add / Edit Topic Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2D1B]/55"
          role="dialog"
          aria-modal="true"
          aria-label={form.id ? 'Edit topic bank entry' : 'Add topic bank entry'}
          onClick={() => setEditorOpen(false)}
        >
          <form
            onSubmit={handleSave}
            noValidate
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-[#FBF7EE] rounded-2xl border border-[#C59B42]/75 shadow-xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E6DDC9] pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#7D5D1E] font-bold">
                  Topic Bank Brief
                </p>
                <h3 className="mt-1 font-serif text-3xl text-[#1F4020]">
                  {form.id ? 'Edit topic idea' : 'Add future topic idea'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close topic editor"
                className="w-9 h-9 rounded-full border border-[#C9AF7A]/70 flex items-center justify-center text-[#2B2621] hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div>
              <label htmlFor="tb-title" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                Topic title <span className="text-[#7D5D1E]">*</span>
              </label>
              <input
                id="tb-title"
                type="text"
                required
                maxLength={LIMITS.title}
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g., Learning to rest without apologising for it"
                className="w-full h-11 px-4 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621] focus:outline-none focus:border-[#1F4020]"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="tb-pillar" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Main content pillar <span className="text-[#7D5D1E]">*</span>
                </label>
                <select
                  id="tb-pillar"
                  value={form.pillar}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, pillar: e.target.value as BlogCategory }))
                  }
                  className="w-full h-11 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621]"
                >
                  {VALID_BLOG_CATEGORIES.map((pillar) => (
                    <option key={pillar} value={pillar}>
                      {pillar}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tb-priority" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Priority <span className="text-[#7D5D1E]">*</span>
                </label>
                <select
                  id="tb-priority"
                  value={form.priority}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, priority: e.target.value as TopicPriority }))
                  }
                  className="w-full h-11 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621]"
                >
                  {VALID_TOPIC_PRIORITIES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tb-status" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Development status <span className="text-[#7D5D1E]">*</span>
                </label>
                <select
                  id="tb-status"
                  value={form.developmentStatus}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      developmentStatus: e.target.value as TopicDevelopmentStatus,
                    }))
                  }
                  className="w-full h-11 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621]"
                >
                  {VALID_TOPIC_STATUSES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="tb-problem" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Audience problem
                </label>
                <textarea
                  id="tb-problem"
                  rows={3}
                  maxLength={LIMITS.topicProblem}
                  value={form.audienceProblem}
                  onChange={(e) => setForm((p) => ({ ...p, audienceProblem: e.target.value }))}
                  placeholder="What is the reader carrying or struggling to understand?"
                  className="w-full p-3 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621] resize-y"
                />
              </div>

              <div>
                <label htmlFor="tb-message" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Central message
                </label>
                <textarea
                  id="tb-message"
                  rows={3}
                  maxLength={LIMITS.topicCentralMessage}
                  value={form.centralMessage}
                  onChange={(e) => setForm((p) => ({ ...p, centralMessage: e.target.value }))}
                  placeholder="The steady, honest core takeaway."
                  className="w-full p-3 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621] resize-y"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="tb-article" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Suggested article angle
                </label>
                <textarea
                  id="tb-article"
                  rows={3}
                  maxLength={LIMITS.topicAngle}
                  value={form.articleAngle}
                  onChange={(e) => setForm((p) => ({ ...p, articleAngle: e.target.value }))}
                  placeholder="Essay hook, structure, practical closing…"
                  className="w-full p-3 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621] resize-y"
                />
              </div>

              <div>
                <label htmlFor="tb-audio" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Suggested audio angle
                </label>
                <textarea
                  id="tb-audio"
                  rows={3}
                  maxLength={LIMITS.topicAngle}
                  value={form.audioAngle}
                  onChange={(e) => setForm((p) => ({ ...p, audioAngle: e.target.value }))}
                  placeholder="Episode tone, quiet note, or letter framing…"
                  className="w-full p-3 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621] resize-y"
                />
              </div>

              <div>
                <label htmlFor="tb-video" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Suggested video angle
                </label>
                <textarea
                  id="tb-video"
                  rows={3}
                  maxLength={LIMITS.topicAngle}
                  value={form.videoAngle}
                  onChange={(e) => setForm((p) => ({ ...p, videoAngle: e.target.value }))}
                  placeholder="Visual metaphor, short reflection, or story…"
                  className="w-full p-3 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621] resize-y"
                />
              </div>
            </div>

            <div>
              <label htmlFor="tb-exercise" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                Suggested reflection exercise
              </label>
              <textarea
                id="tb-exercise"
                rows={3}
                maxLength={LIMITS.topicExercise}
                value={form.reflectionExercise}
                onChange={(e) => setForm((p) => ({ ...p, reflectionExercise: e.target.value }))}
                placeholder="A gentle 5-minute journaling prompt or practical next step."
                className="w-full p-3 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621] resize-y"
              />
            </div>

            <div>
              <label htmlFor="tb-related" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                Related topics (comma-separated, up to 10)
              </label>
              <input
                id="tb-related"
                type="text"
                value={form.relatedTopicsText}
                onChange={(e) => setForm((p) => ({ ...p, relatedTopicsText: e.target.value }))}
                placeholder="e.g., Emotional fatigue, Boundaries, Quiet rest"
                className="w-full h-11 px-4 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621]"
              />
            </div>

            {formError && (
              <p role="alert" className="text-sm text-[#8B3A2B] bg-[#FDF2F0] border border-[#8B3A2B]/30 rounded-lg px-3.5 py-2.5">
                {formError}
              </p>
            )}

            <div className="pt-4 border-t border-[#E6DDC9] flex flex-wrap items-center justify-between gap-3">
              <div>
                {form.id &&
                  (confirmDeleteId === form.id ? (
                    <span className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDelete(form.id!)}
                        className="h-9 px-3.5 rounded-lg bg-[#8B3A2B] text-white text-xs font-medium cursor-pointer"
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-9 px-3 rounded-lg border border-[#C9AF7A]/70 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(form.id!)}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#8B3A2B]/40 text-xs font-medium text-[#8B3A2B] hover:bg-[#FDF2F0] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete topic</span>
                    </button>
                  ))}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="h-10 px-5 rounded-full border border-[#C9AF7A]/70 bg-white text-xs font-medium text-[#2B2621] hover:bg-[#F3EDE0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 px-6 rounded-full bg-[#1F4020] hover:bg-[#173218] disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
                >
                  {saving ? 'Saving…' : form.id ? 'Save changes' : 'Save to topic bank'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Schedule to Calendar Modal */}
      {scheduleModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2D1B]/55"
          role="dialog"
          aria-modal="true"
          aria-label="Schedule topic to editorial calendar"
          onClick={() => setScheduleModal(null)}
        >
          <form
            onSubmit={handleConfirmSchedule}
            noValidate
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#FBF7EE] rounded-2xl border border-[#C59B42]/75 shadow-xl p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E6DDC9] pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#7D5D1E] font-bold">
                  Send to Editorial Calendar
                </p>
                <h3 className="mt-1 font-serif text-2xl text-[#1F4020] leading-snug">
                  {scheduleModal.topic.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setScheduleModal(null)}
                aria-label="Close scheduler"
                className="w-8 h-8 rounded-full border border-[#C9AF7A]/70 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="sch-pub" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Publication date <span className="text-[#7D5D1E]">*</span>
                </label>
                <input
                  id="sch-pub"
                  type="date"
                  required
                  value={scheduleModal.publicationDate}
                  onChange={(e) =>
                    setScheduleModal((prev) =>
                      prev ? { ...prev, publicationDate: e.target.value } : prev
                    )
                  }
                  className="w-full h-10 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm"
                />
              </div>
              <div>
                <label htmlFor="sch-dl" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Deadline (optional)
                </label>
                <input
                  id="sch-dl"
                  type="date"
                  value={scheduleModal.deadlineDate}
                  onChange={(e) =>
                    setScheduleModal((prev) =>
                      prev ? { ...prev, deadlineDate: e.target.value } : prev
                    )
                  }
                  className="w-full h-10 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#4A423A] mb-2">Channels</p>
              <div className="flex flex-wrap gap-1.5">
                {VALID_CALENDAR_CHANNELS.map((ch) => {
                  const active = scheduleModal.channels.includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleScheduleChannel(ch)}
                      className={`h-8 px-3 rounded-full text-xs border cursor-pointer ${
                        active
                          ? 'bg-[#1F4020] text-white border-[#1F4020]'
                          : 'bg-white text-[#2B2621] border-[#C9AF7A]/70'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="sch-series" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                Content series
              </label>
              <select
                id="sch-series"
                value={scheduleModal.series}
                onChange={(e) =>
                  setScheduleModal((prev) =>
                    prev ? { ...prev, series: e.target.value } : prev
                  )
                }
                className="w-full h-10 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm"
              >
                {CALENDAR_SERIES_SUGGESTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <p className="text-xs text-[#4A423A] leading-relaxed">
              This copies the topic brief into your Editorial Content Calendar and updates this
              topic&apos;s development status to <strong>Scheduled</strong>.
            </p>

            {scheduleError && (
              <p role="alert" className="text-xs text-[#8B3A2B]">
                {scheduleError}
              </p>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setScheduleModal(null)}
                className="h-9 px-4 rounded-full border border-[#C9AF7A]/70 bg-white text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={scheduling}
                className="h-9 px-5 rounded-full bg-[#1F4020] hover:bg-[#173218] disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
              >
                {scheduling ? 'Scheduling…' : 'Add to calendar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
