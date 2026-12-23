import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { BlogCategory, CalendarChannel, CalendarStatus } from '../../types';
import {
  deleteCalendarItem,
  saveCalendarItem,
  updateCalendarItemStatus,
  type StoredCalendarItem,
} from '../../firebase/contentService';
import {
  CALENDAR_SERIES_SUGGESTIONS,
  LIMITS,
  VALID_BLOG_CATEGORIES,
  VALID_CALENDAR_CHANNELS,
  VALID_CALENDAR_STATUSES,
  validateCalendarItemInput,
} from '../../firebase/validators';

interface ContentCalendarManagerProps {
  adminUid: string;
  items: StoredCalendarItem[];
  onChanged: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}

type ViewFormat = 'calendar' | 'list';
type CalendarGranularity = 'day' | 'week' | 'month';
type ListSort = 'pub_asc' | 'pub_desc' | 'deadline_asc' | 'status';

interface FormState {
  id?: string;
  title: string;
  pillar: BlogCategory;
  publicationDate: string;
  deadlineDate: string;
  channels: CalendarChannel[];
  seriesPreset: string;
  seriesCustom: string;
  notes: string;
  status: CalendarStatus;
}

// Local YYYY-MM-DD helpers (avoids UTC timezone off-by-one shifts)
function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoDate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return new Date();
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function addDays(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
}

function getStartOfWeekMonday(date: Date): Date {
  const day = date.getDay(); // 0 = Sun, 1 = Mon, ...
  const diff = day === 0 ? -6 : 1 - day;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + diff);
}

function getMonthGridDays(anchor: Date): { date: Date; iso: string; inMonth: boolean }[] {
  const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const start = getStartOfWeekMonday(firstOfMonth);
  const cells: { date: Date; iso: string; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i += 1) {
    const d = addDays(start, i);
    cells.push({
      date: d,
      iso: formatIsoDate(d),
      inMonth: d.getMonth() === anchor.getMonth(),
    });
  }
  // Trim trailing week entirely outside the current month for a tighter grid
  const lastRow = cells.slice(35);
  if (lastRow.every((c) => !c.inMonth)) {
    return cells.slice(0, 35);
  }
  return cells;
}

function getStatusMeta(status: CalendarStatus) {
  return VALID_CALENDAR_STATUSES.find((s) => s.value === status) || VALID_CALENDAR_STATUSES[0];
}

function formatReadableDate(iso: string, opts?: Intl.DateTimeFormatOptions): string {
  if (!iso) return '—';
  const d = parseIsoDate(iso);
  return d.toLocaleDateString(
    undefined,
    opts || { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }
  );
}

function getDeadlineState(
  item: StoredCalendarItem,
  todayIso: string
): 'none' | 'done' | 'overdue' | 'soon' | 'upcoming' {
  if (!item.deadlineDate) return 'none';
  if (item.status === 'published' || item.status === 'archived') return 'done';
  if (item.deadlineDate < todayIso) return 'overdue';
  const diffDays = Math.round(
    (parseIsoDate(item.deadlineDate).getTime() - parseIsoDate(todayIso).getTime()) /
      86_400_000
  );
  if (diffDays <= 3) return 'soon';
  return 'upcoming';
}

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const STATUS_ORDER: Record<CalendarStatus, number> = {
  in_review: 0,
  drafting: 1,
  scheduled: 2,
  idea: 3,
  published: 4,
  archived: 5,
};

function emptyForm(defaultDate: string): FormState {
  return {
    title: '',
    pillar: VALID_BLOG_CATEGORIES[0],
    publicationDate: defaultDate,
    deadlineDate: '',
    channels: ['Blog'],
    seriesPreset: 'Standalone',
    seriesCustom: '',
    notes: '',
    status: 'idea',
  };
}

function itemToForm(item: StoredCalendarItem): FormState {
  const isPreset = CALENDAR_SERIES_SUGGESTIONS.includes(item.series);
  return {
    id: item.id,
    title: item.title,
    pillar: item.pillar,
    publicationDate: item.publicationDate,
    deadlineDate: item.deadlineDate,
    channels: item.channels.length > 0 ? [...item.channels] : ['Blog'],
    seriesPreset: !item.series
      ? 'Standalone'
      : isPreset
      ? item.series
      : '__custom__',
    seriesCustom: !isPreset && item.series ? item.series : '',
    notes: item.notes,
    status: item.status,
  };
}

export function ContentCalendarManager({
  adminUid,
  items,
  onChanged,
  onFeedback,
}: ContentCalendarManagerProps) {
  const todayIso = useMemo(() => formatIsoDate(new Date()), []);
  const [viewFormat, setViewFormat] = useState<ViewFormat>('calendar');
  const [granularity, setGranularity] = useState<CalendarGranularity>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPillar, setFilterPillar] = useState<string>('all');
  const [filterChannel, setFilterChannel] = useState<string>('all');
  const [filterSeries, setFilterSeries] = useState<string>('all');
  const [listSort, setListSort] = useState<ListSort>('pub_asc');

  // Editor modal
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(() => emptyForm(todayIso));
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  useEffect(() => {
    if (!modalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
        setConfirmDeleteId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [modalOpen]);

  const seriesFilterOptions = useMemo(() => {
    const unique = new Set<string>();
    items.forEach((item) => {
      if (item.series.trim()) unique.add(item.series.trim());
    });
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filterStatus !== 'all' && item.status !== filterStatus) return false;
      if (filterPillar !== 'all' && item.pillar !== filterPillar) return false;
      if (
        filterChannel !== 'all' &&
        !item.channels.includes(filterChannel as CalendarChannel)
      ) {
        return false;
      }
      if (filterSeries !== 'all' && item.series !== filterSeries) return false;
      if (q) {
        const hay = `${item.title} ${item.pillar} ${item.series} ${item.notes} ${item.channels.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, searchQuery, filterStatus, filterPillar, filterChannel, filterSeries]);

  const sortedListItems = useMemo(() => {
    const copy = [...filteredItems];
    copy.sort((a, b) => {
      if (listSort === 'pub_desc') {
        return b.publicationDate.localeCompare(a.publicationDate);
      }
      if (listSort === 'deadline_asc') {
        if (!a.deadlineDate && !b.deadlineDate) return a.publicationDate.localeCompare(b.publicationDate);
        if (!a.deadlineDate) return 1;
        if (!b.deadlineDate) return -1;
        return a.deadlineDate.localeCompare(b.deadlineDate);
      }
      if (listSort === 'status') {
        const diff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
        return diff !== 0 ? diff : a.publicationDate.localeCompare(b.publicationDate);
      }
      return a.publicationDate.localeCompare(b.publicationDate);
    });
    return copy;
  }, [filteredItems, listSort]);

  const itemsByPubDate = useMemo(() => {
    const map = new Map<string, StoredCalendarItem[]>();
    filteredItems.forEach((item) => {
      const list = map.get(item.publicationDate) || [];
      list.push(item);
      map.set(item.publicationDate, list);
    });
    return map;
  }, [filteredItems]);

  const deadlinesByDate = useMemo(() => {
    const map = new Map<string, StoredCalendarItem[]>();
    filteredItems.forEach((item) => {
      if (!item.deadlineDate) return;
      const list = map.get(item.deadlineDate) || [];
      list.push(item);
      map.set(item.deadlineDate, list);
    });
    return map;
  }, [filteredItems]);

  const summary = useMemo(() => {
    const active = items.filter((i) => i.status !== 'archived').length;
    const inReview = items.filter((i) => i.status === 'in_review').length;
    const scheduled = items.filter((i) => i.status === 'scheduled').length;
    const published = items.filter((i) => i.status === 'published').length;
    const overdue = items.filter((i) => getDeadlineState(i, todayIso) === 'overdue').length;
    return { active, inReview, scheduled, published, overdue };
  }, [items, todayIso]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    filterStatus !== 'all' ||
    filterPillar !== 'all' ||
    filterChannel !== 'all' ||
    filterSeries !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setFilterStatus('all');
    setFilterPillar('all');
    setFilterChannel('all');
    setFilterSeries('all');
  };

  const handleStepDate = (direction: -1 | 1) => {
    setAnchorDate((prev) => {
      if (granularity === 'day') return addDays(prev, direction);
      if (granularity === 'week') return addDays(prev, direction * 7);
      return new Date(prev.getFullYear(), prev.getMonth() + direction, 1);
    });
  };

  const periodHeading = useMemo(() => {
    if (granularity === 'day') {
      return anchorDate.toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    }
    if (granularity === 'week') {
      const start = getStartOfWeekMonday(anchorDate);
      const end = addDays(start, 6);
      const startLabel = start.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
      const endLabel = end.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      return `${startLabel} – ${endLabel}`;
    }
    return anchorDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }, [anchorDate, granularity]);

  const openCreateModal = (defaultDate?: string) => {
    setForm(emptyForm(defaultDate || formatIsoDate(anchorDate)));
    setFormError(null);
    setConfirmDeleteId(null);
    setModalOpen(true);
  };

  const openEditModal = (item: StoredCalendarItem) => {
    setForm(itemToForm(item));
    setFormError(null);
    setConfirmDeleteId(null);
    setModalOpen(true);
  };

  const openDuplicateModal = (item: StoredCalendarItem) => {
    const base = itemToForm(item);
    setForm({
      ...base,
      id: undefined,
      title: `${item.title} (Copy)`.slice(0, LIMITS.title),
      status: 'idea',
    });
    setFormError(null);
    setConfirmDeleteId(null);
    setModalOpen(true);
  };

  const toggleChannel = (ch: CalendarChannel) => {
    setForm((prev) => {
      const exists = prev.channels.includes(ch);
      if (exists && prev.channels.length === 1) {
        return prev; // Keep at least one channel selected
      }
      return {
        ...prev,
        channels: exists
          ? prev.channels.filter((item) => item !== ch)
          : [...prev.channels, ch],
      };
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const seriesValue =
      form.seriesPreset === '__custom__' ? form.seriesCustom.trim() : form.seriesPreset.trim();

    const validationError = validateCalendarItemInput({
      title: form.title,
      pillar: form.pillar,
      publicationDate: form.publicationDate,
      deadlineDate: form.deadlineDate,
      channels: form.channels,
      series: seriesValue,
      notes: form.notes,
      status: form.status,
    });

    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);
    try {
      await saveCalendarItem(adminUid, {
        id: form.id,
        title: form.title,
        pillar: form.pillar,
        publicationDate: form.publicationDate,
        deadlineDate: form.deadlineDate,
        channels: form.channels,
        series: seriesValue,
        notes: form.notes,
        status: form.status,
      });
      await onChanged();
      setModalOpen(false);
      onFeedback(form.id ? 'Calendar topic updated.' : 'Calendar topic added.');
    } catch {
      setFormError('Could not save this calendar topic. Please check your permissions and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleInlineStatusChange = async (id: string, nextStatus: CalendarStatus) => {
    setUpdatingStatusId(id);
    try {
      await updateCalendarItemStatus(id, nextStatus);
      await onChanged();
      onFeedback(`Status updated to ${getStatusMeta(nextStatus).label}.`);
    } catch {
      onFeedback('Could not update topic status.', true);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCalendarItem(id);
      setConfirmDeleteId(null);
      if (modalOpen && form.id === id) {
        setModalOpen(false);
      }
      await onChanged();
      onFeedback('Calendar topic deleted.');
    } catch {
      onFeedback('Could not delete calendar topic.', true);
    }
  };

  const monthCells = useMemo(() => getMonthGridDays(anchorDate), [anchorDate]);
  const weekDays = useMemo(() => {
    const start = getStartOfWeekMonday(anchorDate);
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(start, i);
      return { date, iso: formatIsoDate(date) };
    });
  }, [anchorDate]);
  const anchorIso = formatIsoDate(anchorDate);

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl text-[#1F4020]">Editorial Content Calendar</h2>
          <p className="mt-1 text-sm text-[#4A423A]">
            Plan topics daily, weekly, or monthly across pillars, channels, series, and deadlines.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal()}
          className="inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-full bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium tracking-wide transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add topic</span>
        </button>
      </div>

      {/* KPI summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Active topics', value: summary.active, alert: false },
          { label: 'In review', value: summary.inReview, alert: false },
          { label: 'Scheduled', value: summary.scheduled, alert: false },
          { label: 'Published', value: summary.published, alert: false },
          { label: 'Overdue deadlines', value: summary.overdue, alert: summary.overdue > 0 },
        ].map((stat) => (
          <div
            key={stat.label}
            className={`rounded-xl border px-4 py-3 ${
              stat.alert
                ? 'bg-[#FDF2F0] border-[#8B3A2B]/35'
                : 'bg-white border-[#C9AF7A]/60'
            }`}
          >
            <p
              className={`text-[11px] uppercase tracking-wider font-medium ${
                stat.alert ? 'text-[#8B3A2B]' : 'text-[#7D5D1E]'
              }`}
            >
              {stat.label}
            </p>
            <p
              className={`mt-1 font-serif text-2xl tabular-nums ${
                stat.alert ? 'text-[#8B3A2B]' : 'text-[#1F4020]'
              }`}
            >
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Controls toolbar */}
      <div className="bg-[#FAF6EE] rounded-2xl border border-[#C9AF7A]/60 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Calendar vs List toggle */}
          <div className="inline-flex items-center rounded-full bg-white border border-[#C9AF7A]/70 p-0.5">
            <button
              type="button"
              onClick={() => setViewFormat('calendar')}
              aria-pressed={viewFormat === 'calendar'}
              className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                viewFormat === 'calendar'
                  ? 'bg-[#1F4020] text-white'
                  : 'text-[#2B2621] hover:text-[#1F4020]'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Calendar</span>
            </button>
            <button
              type="button"
              onClick={() => setViewFormat('list')}
              aria-pressed={viewFormat === 'list'}
              className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                viewFormat === 'list'
                  ? 'bg-[#1F4020] text-white'
                  : 'text-[#2B2621] hover:text-[#1F4020]'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              <span>List</span>
            </button>
          </div>

          {viewFormat === 'calendar' ? (
            <>
              {/* Granularity toggle */}
              <div className="inline-flex items-center rounded-full bg-white border border-[#C9AF7A]/70 p-0.5">
                {(['day', 'week', 'month'] as CalendarGranularity[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setGranularity(mode)}
                    aria-pressed={granularity === mode}
                    className={`h-8 px-3.5 rounded-full text-xs font-medium capitalize cursor-pointer transition-colors ${
                      granularity === mode
                        ? 'bg-[#566B50] text-white'
                        : 'text-[#2B2621] hover:text-[#1F4020]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              {/* Date steppers */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStepDate(-1)}
                  aria-label={`Previous ${granularity}`}
                  className="w-8 h-8 rounded-full border border-[#C9AF7A]/70 bg-white flex items-center justify-center text-[#1F4020] hover:bg-[#F3EDE0] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setAnchorDate(new Date())}
                  className="h-8 px-3 rounded-full border border-[#C9AF7A]/70 bg-white text-xs font-medium text-[#1F4020] hover:bg-[#F3EDE0] cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => handleStepDate(1)}
                  aria-label={`Next ${granularity}`}
                  className="w-8 h-8 rounded-full border border-[#C9AF7A]/70 bg-white flex items-center justify-center text-[#1F4020] hover:bg-[#F3EDE0] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <h3 className="ml-1 font-serif text-xl sm:text-2xl text-[#1F4020] whitespace-nowrap">
                  {periodHeading}
                </h3>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="calendar-list-sort" className="text-[#4A423A]">
                Sort by:
              </label>
              <select
                id="calendar-list-sort"
                value={listSort}
                onChange={(e) => setListSort(e.target.value as ListSort)}
                className="h-8 px-2.5 rounded-lg border border-[#C9BFA9] bg-white text-xs text-[#2B2621]"
              >
                <option value="pub_asc">Publication date (earliest)</option>
                <option value="pub_desc">Publication date (latest)</option>
                <option value="deadline_asc">Deadline (earliest)</option>
                <option value="status">Status workflow</option>
              </select>
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-[1.3fr_repeat(4,1fr)_auto] gap-2.5 pt-3 border-t border-[#E6DDC9]">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-[#6B6256] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics, notes, series..."
              aria-label="Search calendar topics"
              className="w-full h-9 pl-8 pr-3 rounded-lg bg-white border border-[#C9BFA9] text-xs text-[#2B2621] placeholder:text-[#6B6256] focus:outline-none focus:border-[#1F4020]"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-white border border-[#C9BFA9] text-xs text-[#2B2621]"
          >
            <option value="all">All statuses</option>
            {VALID_CALENDAR_STATUSES.map((st) => (
              <option key={st.value} value={st.value}>
                {st.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by pillar"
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
            aria-label="Filter by channel"
            value={filterChannel}
            onChange={(e) => setFilterChannel(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-white border border-[#C9BFA9] text-xs text-[#2B2621]"
          >
            <option value="all">All channels</option>
            {VALID_CALENDAR_CHANNELS.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by series"
            value={filterSeries}
            onChange={(e) => setFilterSeries(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-white border border-[#C9BFA9] text-xs text-[#2B2621]"
          >
            <option value="all">All series</option>
            {seriesFilterOptions.map((series) => (
              <option key={series} value={series}>
                {series}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="h-9 px-3 rounded-lg border border-[#C9AF7A]/70 bg-white text-xs text-[#7D5D1E] hover:bg-[#F3EDE0] cursor-pointer whitespace-nowrap"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* MONTH VIEW */}
      {viewFormat === 'calendar' && granularity === 'month' && (
        <div className="bg-white rounded-2xl border border-[#C9AF7A]/60 overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[720px]">
              <div className="grid grid-cols-7 bg-[#F3EDE0] border-b border-[#E6DDC9]">
                {WEEKDAY_HEADERS.map((wd) => (
                  <div
                    key={wd}
                    className="py-2.5 px-3 text-[11px] uppercase tracking-[0.12em] font-bold text-[#7D5D1E]"
                  >
                    {wd}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-[#E6DDC9]">
                {monthCells.map((cell) => {
                  const dayItems = itemsByPubDate.get(cell.iso) || [];
                  const dueItems = (deadlinesByDate.get(cell.iso) || []).filter(
                    (d) => d.publicationDate !== cell.iso
                  );
                  const isToday = cell.iso === todayIso;
                  return (
                    <div
                      key={cell.iso}
                      className={`min-h-[126px] p-2 flex flex-col gap-1.5 group transition-colors ${
                        cell.inMonth ? 'bg-white' : 'bg-[#FAF7F2]/75'
                      } ${isToday ? 'ring-2 ring-inset ring-[#1F4020]/35 bg-[#F4F8F2]' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setAnchorDate(cell.date);
                            setGranularity('day');
                          }}
                          title={`Open ${cell.iso} day view`}
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs tabular-nums cursor-pointer ${
                            isToday
                              ? 'bg-[#1F4020] text-white font-bold'
                              : cell.inMonth
                              ? 'text-[#2B2621] hover:bg-[#F3EDE0]'
                              : 'text-[#8E8272] hover:bg-[#F3EDE0]'
                          }`}
                        >
                          {cell.date.getDate()}
                        </button>
                        <button
                          type="button"
                          onClick={() => openCreateModal(cell.iso)}
                          aria-label={`Add topic on ${cell.iso}`}
                          className="w-5 h-5 rounded-full text-[#7D5D1E] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-[#F3EDE0] flex items-center justify-center cursor-pointer transition-opacity"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="space-y-1 flex-1">
                        {dayItems.slice(0, 3).map((item) => {
                          const meta = getStatusMeta(item.status);
                          const dlState = getDeadlineState(item, todayIso);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => openEditModal(item)}
                              className={`w-full text-left px-2 py-1 rounded border border-[#E6DDC9] border-l-[3px] ${meta.borderClass} bg-[#FBF7EE] hover:bg-[#F3EDE0] transition-colors cursor-pointer`}
                            >
                              <div className="flex items-start justify-between gap-1">
                                <span className="text-[11px] leading-snug font-medium text-[#1F4020] line-clamp-2">
                                  {item.title}
                                </span>
                                {(dlState === 'overdue' || dlState === 'soon') && (
                                  <span
                                    title={
                                      dlState === 'overdue'
                                        ? `Overdue deadline: ${item.deadlineDate}`
                                        : `Deadline soon: ${item.deadlineDate}`
                                    }
                                    className={`w-2 h-2 rounded-full shrink-0 mt-1 ${
                                      dlState === 'overdue' ? 'bg-[#8B3A2B]' : 'bg-[#C59B42]'
                                    }`}
                                  />
                                )}
                              </div>
                              <p className="mt-0.5 text-[10px] text-[#6B6256] truncate">
                                {item.channels.join(', ')}
                              </p>
                            </button>
                          );
                        })}
                        {dayItems.length > 3 && (
                          <button
                            type="button"
                            onClick={() => {
                              setAnchorDate(cell.date);
                              setGranularity('day');
                            }}
                            className="w-full text-left px-1.5 text-[10px] font-medium text-[#7D5D1E] hover:underline cursor-pointer"
                          >
                            +{dayItems.length - 3} more
                          </button>
                        )}
                        {dueItems.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setAnchorDate(cell.date);
                              setGranularity('day');
                            }}
                            className="w-full text-left inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FDF5F3] border border-[#8B3A2B]/20 text-[10px] text-[#8B3A2B] cursor-pointer"
                          >
                            <Clock className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">
                              {dueItems.length} deadline{dueItems.length === 1 ? '' : 's'} due
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WEEK VIEW */}
      {viewFormat === 'calendar' && granularity === 'week' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDays.map((day) => {
            const dayItems = itemsByPubDate.get(day.iso) || [];
            const dueItems = (deadlinesByDate.get(day.iso) || []).filter(
              (d) => d.publicationDate !== day.iso
            );
            const isToday = day.iso === todayIso;
            return (
              <div
                key={day.iso}
                className={`rounded-2xl border flex flex-col min-h-[260px] overflow-hidden ${
                  isToday
                    ? 'border-[#1F4020] bg-[#F4F8F2]'
                    : 'border-[#C9AF7A]/60 bg-white'
                }`}
              >
                <div className="px-3 py-2.5 border-b border-[#E6DDC9] bg-[#F3EDE0]/75 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAnchorDate(day.date);
                      setGranularity('day');
                    }}
                    className="text-left cursor-pointer"
                  >
                    <p className="text-[10px] uppercase tracking-wider text-[#7D5D1E] font-bold">
                      {day.date.toLocaleDateString(undefined, { weekday: 'short' })}
                    </p>
                    <p
                      className={`font-serif text-xl leading-none mt-0.5 tabular-nums ${
                        isToday ? 'text-[#1F4020] font-bold' : 'text-[#2B2621]'
                      }`}
                    >
                      {day.date.getDate()}{' '}
                      <span className="font-sans text-[11px] font-normal text-[#6B6256]">
                        {day.date.toLocaleDateString(undefined, { month: 'short' })}
                      </span>
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => openCreateModal(day.iso)}
                    aria-label={`Add topic on ${day.iso}`}
                    className="w-7 h-7 rounded-full border border-[#C9AF7A]/70 bg-white text-[#1F4020] hover:bg-[#FAF6EE] flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="p-2.5 space-y-2.5 flex-1">
                  {dayItems.length === 0 && dueItems.length === 0 && (
                    <p className="text-xs text-[#8E8272] italic px-1 py-2">Open day</p>
                  )}
                  {dayItems.map((item) => {
                    const meta = getStatusMeta(item.status);
                    const dlState = getDeadlineState(item, todayIso);
                    return (
                      <article
                        key={item.id}
                        className={`rounded-lg border border-[#E6DDC9] border-l-[3px] ${meta.borderClass} bg-[#FBF7EE] p-2.5 space-y-2`}
                      >
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="w-full text-left cursor-pointer"
                        >
                          <p className="text-xs font-medium text-[#1F4020] leading-snug hover:underline">
                            {item.title}
                          </p>
                          <p className="mt-1 text-[10px] text-[#7D5D1E]">{item.pillar}</p>
                          {item.series && (
                            <p className="text-[10px] text-[#4A423A] truncate">{item.series}</p>
                          )}
                        </button>

                        <div className="flex flex-wrap gap-1">
                          {item.channels.map((ch) => (
                            <span
                              key={ch}
                              className="px-1.5 py-0.5 rounded bg-white border border-[#E6DDC9] text-[10px] text-[#4A423A]"
                            >
                              {ch}
                            </span>
                          ))}
                        </div>

                        {item.deadlineDate && (
                          <p
                            className={`inline-flex items-center gap-1 text-[10px] ${
                              dlState === 'overdue'
                                ? 'text-[#8B3A2B] font-medium'
                                : dlState === 'soon'
                                ? 'text-[#7D5D1E] font-medium'
                                : 'text-[#6B6256]'
                            }`}
                          >
                            <Clock className="w-2.5 h-2.5" aria-hidden="true" />
                            <span>Due {item.deadlineDate}</span>
                          </p>
                        )}

                        <select
                          aria-label={`Change status for ${item.title}`}
                          value={item.status}
                          disabled={updatingStatusId === item.id}
                          onChange={(e) =>
                            void handleInlineStatusChange(
                              item.id,
                              e.target.value as CalendarStatus
                            )
                          }
                          className="w-full h-7 px-1.5 rounded border border-[#C9BFA9] bg-white text-[11px] text-[#2B2621]"
                        >
                          {VALID_CALENDAR_STATUSES.map((st) => (
                            <option key={st.value} value={st.value}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </article>
                    );
                  })}

                  {dueItems.length > 0 && (
                    <div className="pt-2 border-t border-[#E6DDC9] space-y-1">
                      <p className="text-[10px] uppercase tracking-wider font-bold text-[#8B3A2B]">
                        Deadlines due
                      </p>
                      {dueItems.map((due) => (
                        <button
                          key={due.id}
                          type="button"
                          onClick={() => openEditModal(due)}
                          className="w-full text-left px-2 py-1 rounded bg-[#FDF5F3] border border-[#8B3A2B]/25 text-[11px] text-[#6E2D21] cursor-pointer hover:bg-[#FCEBE7]"
                        >
                          <span className="block truncate font-medium">{due.title}</span>
                          <span className="text-[10px]">Publishes {due.publicationDate}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DAY VIEW */}
      {viewFormat === 'calendar' && granularity === 'day' && (() => {
        const dayItems = itemsByPubDate.get(anchorIso) || [];
        const dueItems = (deadlinesByDate.get(anchorIso) || []).filter(
          (d) => d.publicationDate !== anchorIso
        );
        return (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-[#C9AF7A]/60 p-5">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[#7D5D1E] font-bold">
                  {anchorIso === todayIso ? 'Today' : 'Selected day'} · {anchorIso}
                </p>
                <p className="mt-1 text-sm text-[#4A423A]">
                  {dayItems.length} topic{dayItems.length === 1 ? '' : 's'} scheduled to publish ·{' '}
                  {dueItems.length} other deadline{dueItems.length === 1 ? '' : 's'} due
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateModal(anchorIso)}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#1F4020] text-white text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add topic for this day</span>
              </button>
            </div>

            {dueItems.length > 0 && (
              <section className="rounded-2xl border border-[#8B3A2B]/30 bg-[#FDF5F3] p-5 space-y-3">
                <h4 className="inline-flex items-center gap-2 font-serif text-xl text-[#6E2D21]">
                  <Clock className="w-4 h-4 text-[#8B3A2B]" aria-hidden="true" />
                  <span>Deadlines due on {formatReadableDate(anchorIso)}</span>
                </h4>
                <div className="grid sm:grid-cols-2 gap-3">
                  {dueItems.map((due) => (
                    <button
                      key={due.id}
                      type="button"
                      onClick={() => openEditModal(due)}
                      className="text-left rounded-xl bg-white border border-[#8B3A2B]/25 p-3.5 hover:bg-[#FAF6EE] cursor-pointer"
                    >
                      <p className="text-sm font-medium text-[#1F4020]">{due.title}</p>
                      <p className="text-xs text-[#6B6256] mt-0.5">
                        {due.pillar} · Publishes {due.publicationDate}
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {dayItems.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-[#C9AF7A]/80 p-10 text-center space-y-3">
                <p className="font-serif text-2xl text-[#1F4020]">
                  Nothing scheduled to publish on this day yet.
                </p>
                <p className="text-sm text-[#4A423A]">
                  Use the button below to plan an article, audio note, video, worksheet, or newsletter.
                </p>
                <button
                  type="button"
                  onClick={() => openCreateModal(anchorIso)}
                  className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full border border-[#1F4020] text-[#1F4020] text-xs font-medium hover:bg-[#F3EDE0] cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Schedule a topic</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {dayItems.map((item) => {
                  const meta = getStatusMeta(item.status);
                  const dlState = getDeadlineState(item, todayIso);
                  return (
                    <article
                      key={item.id}
                      className={`bg-white rounded-2xl border border-[#C9AF7A]/60 border-l-4 ${meta.borderClass} p-6 space-y-4`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-medium text-[#7D5D1E] uppercase tracking-wider">
                              {item.pillar}
                            </span>
                            {item.series && (
                              <span className="text-[#6B6256]">· {item.series}</span>
                            )}
                          </div>
                          <h4 className="font-serif text-2xl text-[#1F4020]">{item.title}</h4>
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {item.channels.map((ch) => (
                              <span
                                key={ch}
                                className="px-2.5 py-0.5 rounded-full bg-[#F3EDE0] border border-[#C9AF7A]/50 text-[11px] font-medium text-[#2B2621]"
                              >
                                {ch}
                              </span>
                            ))}
                            {item.deadlineDate && (
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] border ${
                                  dlState === 'overdue'
                                    ? 'bg-[#FDF2F0] text-[#8B3A2B] border-[#8B3A2B]/35 font-medium'
                                    : dlState === 'soon'
                                    ? 'bg-[#FCF5E5] text-[#7D5D1E] border-[#C59B42]/45 font-medium'
                                    : 'bg-[#FAF6EE] text-[#4A423A] border-[#E6DDC9]'
                                }`}
                              >
                                <Clock className="w-3 h-3" aria-hidden="true" />
                                <span>
                                  {dlState === 'overdue' ? 'Overdue: ' : 'Deadline: '}
                                  {item.deadlineDate}
                                </span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <select
                            aria-label={`Change status for ${item.title}`}
                            value={item.status}
                            disabled={updatingStatusId === item.id}
                            onChange={(e) =>
                              void handleInlineStatusChange(
                                item.id,
                                e.target.value as CalendarStatus
                              )
                            }
                            className="h-9 px-3 rounded-lg border border-[#C9BFA9] bg-[#FAF6EE] text-xs text-[#2B2621]"
                          >
                            {VALID_CALENDAR_STATUSES.map((st) => (
                              <option key={st.value} value={st.value}>
                                {st.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="h-9 px-3 rounded-lg border border-[#C9AF7A]/70 text-xs text-[#1F4020] hover:bg-[#F3EDE0] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openDuplicateModal(item)}
                            title="Duplicate topic"
                            aria-label={`Duplicate ${item.title}`}
                            className="w-9 h-9 rounded-lg border border-[#C9AF7A]/70 text-[#4A423A] hover:bg-[#F3EDE0] flex items-center justify-center cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          {confirmDeleteId === item.id ? (
                            <span className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleDelete(item.id)}
                                className="h-9 px-3 rounded-lg bg-[#8B3A2B] text-white text-xs font-medium cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="h-9 px-2.5 rounded-lg border border-[#C9AF7A]/70 text-xs cursor-pointer"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label={`Delete ${item.title}`}
                              className="w-9 h-9 rounded-lg border border-[#C9AF7A]/70 hover:bg-[#FDF2F0] flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-[#8B3A2B]" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>

                      {item.notes && (
                        <p className="text-sm leading-relaxed text-[#4A423A] whitespace-pre-wrap bg-[#FBF7EE] rounded-xl border border-[#E6DDC9] p-4">
                          {item.notes}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* LIST VIEW */}
      {viewFormat === 'list' && (
        <div className="bg-white rounded-2xl border border-[#C9AF7A]/60 overflow-hidden">
          {sortedListItems.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="font-serif text-2xl text-[#1F4020]">
                {hasActiveFilters
                  ? 'No topics match your current filters.'
                  : 'Your editorial calendar is empty.'}
              </p>
              <p className="text-sm text-[#4A423A]">
                {hasActiveFilters
                  ? 'Try clearing filters or search keywords.'
                  : 'Add your first content topic to start planning ahead.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead className="bg-[#F3EDE0] border-b border-[#E6DDC9] text-[11px] uppercase tracking-[0.1em] text-[#7D5D1E]">
                  <tr>
                    <th className="py-3 px-4 font-bold">Topic &amp; Notes</th>
                    <th className="py-3 px-4 font-bold">Pillar &amp; Series</th>
                    <th className="py-3 px-4 font-bold">Channels</th>
                    <th className="py-3 px-4 font-bold">Publish Date</th>
                    <th className="py-3 px-4 font-bold">Deadline</th>
                    <th className="py-3 px-4 font-bold">Status</th>
                    <th className="py-3 px-4 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DDC9] text-sm">
                  {sortedListItems.map((item) => {
                    const dlState = getDeadlineState(item, todayIso);
                    return (
                      <tr key={item.id} className="hover:bg-[#FAF7F2]/70 align-top">
                        <td className="py-3.5 px-4 max-w-[260px]">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="text-left font-medium text-[#1F4020] hover:underline cursor-pointer"
                          >
                            {item.title}
                          </button>
                          {item.notes && (
                            <p className="mt-1 text-xs text-[#6B6256] line-clamp-2">{item.notes}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-xs font-medium text-[#2B2621]">{item.pillar}</p>
                          <p className="text-xs text-[#6B6256] mt-0.5">
                            {item.series || 'Standalone'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1 max-w-[170px]">
                            {item.channels.map((ch) => (
                              <span
                                key={ch}
                                className="px-2 py-0.5 rounded bg-[#F3EDE0] border border-[#E6DDC9] text-[11px] text-[#2B2621]"
                              >
                                {ch}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums text-[#2B2621]">
                          {item.publicationDate}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums">
                          {item.deadlineDate ? (
                            <span
                              className={`inline-flex items-center gap-1 ${
                                dlState === 'overdue'
                                  ? 'text-[#8B3A2B] font-bold'
                                  : dlState === 'soon'
                                  ? 'text-[#7D5D1E] font-bold'
                                  : 'text-[#4A423A]'
                              }`}
                            >
                              {(dlState === 'overdue' || dlState === 'soon') && (
                                <AlertCircle className="w-3 h-3" aria-hidden="true" />
                              )}
                              <span>{item.deadlineDate}</span>
                            </span>
                          ) : (
                            <span className="text-[#8E8272]">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            aria-label={`Change status for ${item.title}`}
                            value={item.status}
                            disabled={updatingStatusId === item.id}
                            onChange={(e) =>
                              void handleInlineStatusChange(
                                item.id,
                                e.target.value as CalendarStatus
                              )
                            }
                            className="h-8 px-2 rounded-lg border border-[#C9BFA9] bg-[#FAF6EE] text-xs text-[#2B2621]"
                          >
                            {VALID_CALENDAR_STATUSES.map((st) => (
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
                            {confirmDeleteId === item.id ? (
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(item.id)}
                                  className="h-8 px-2 rounded-lg bg-[#8B3A2B] text-white text-[11px] cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="h-8 px-2 rounded-lg border border-[#C9AF7A]/70 text-[11px] cursor-pointer"
                                >
                                  No
                                </button>
                              </span>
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
          )}
        </div>
      )}

      {/* Status Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#4A423A]">
        <span className="uppercase tracking-[0.12em] text-[#7D5D1E] font-bold">Statuses:</span>
        {VALID_CALENDAR_STATUSES.map((st) => (
          <span key={st.value} className="inline-flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${st.dotClass}`} aria-hidden="true" />
            <span>{st.label}</span>
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 ml-auto text-[#6B6256]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#8B3A2B]" aria-hidden="true" />
          <span>Overdue deadline</span>
        </span>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2D1B]/55"
          role="dialog"
          aria-modal="true"
          aria-label={form.id ? 'Edit calendar topic' : 'Add calendar topic'}
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            noValidate
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#FBF7EE] rounded-2xl border border-[#C59B42]/75 shadow-xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E6DDC9] pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#7D5D1E] font-bold">
                  Editorial Planning
                </p>
                <h3 className="mt-1 font-serif text-3xl text-[#1F4020]">
                  {form.id ? 'Edit content topic' : 'Add content topic'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close topic editor"
                className="w-9 h-9 rounded-full border border-[#C9AF7A]/70 flex items-center justify-center text-[#2B2621] hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div>
              <label htmlFor="cal-title" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                Content topic / working title <span className="text-[#7D5D1E]">*</span>
              </label>
              <input
                id="cal-title"
                type="text"
                required
                maxLength={LIMITS.title}
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="e.g., Making peace with chapters that ended without closure"
                className="w-full h-11 px-4 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621] focus:outline-none focus:border-[#1F4020]"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cal-pillar" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Content pillar <span className="text-[#7D5D1E]">*</span>
                </label>
                <select
                  id="cal-pillar"
                  value={form.pillar}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, pillar: e.target.value as BlogCategory }))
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
                <label htmlFor="cal-status" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Publication status <span className="text-[#7D5D1E]">*</span>
                </label>
                <select
                  id="cal-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, status: e.target.value as CalendarStatus }))
                  }
                  className="w-full h-11 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621]"
                >
                  {VALID_CALENDAR_STATUSES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cal-pub-date" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Publication date <span className="text-[#7D5D1E]">*</span>
                </label>
                <input
                  id="cal-pub-date"
                  type="date"
                  required
                  value={form.publicationDate}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, publicationDate: e.target.value }))
                  }
                  className="w-full h-11 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621]"
                />
              </div>

              <div>
                <label htmlFor="cal-deadline" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Draft / review deadline (optional)
                </label>
                <input
                  id="cal-deadline"
                  type="date"
                  value={form.deadlineDate}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, deadlineDate: e.target.value }))
                  }
                  className="w-full h-11 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621]"
                />
                {form.deadlineDate &&
                  form.publicationDate &&
                  form.deadlineDate > form.publicationDate && (
                    <p className="mt-1 text-[11px] text-[#7D5D1E]">
                      Note: deadline is set after the publication date.
                    </p>
                  )}
              </div>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-[#4A423A]">
                Publication channels <span className="text-[#7D5D1E]">*</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {VALID_CALENDAR_CHANNELS.map((ch) => {
                  const selected = form.channels.includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleChannel(ch)}
                      className={`h-9 px-3.5 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#1F4020] text-white border-[#1F4020]'
                          : 'bg-white text-[#2B2621] border-[#C9AF7A]/70 hover:bg-[#F3EDE0]'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cal-series" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                  Content series
                </label>
                <select
                  id="cal-series"
                  value={form.seriesPreset}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, seriesPreset: e.target.value }))
                  }
                  className="w-full h-11 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621]"
                >
                  {CALENDAR_SERIES_SUGGESTIONS.map((series) => (
                    <option key={series} value={series}>
                      {series}
                    </option>
                  ))}
                  <option value="__custom__">Custom series…</option>
                </select>
              </div>

              {form.seriesPreset === '__custom__' && (
                <div>
                  <label htmlFor="cal-series-custom" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                    Custom series name
                  </label>
                  <input
                    id="cal-series-custom"
                    type="text"
                    maxLength={LIMITS.calendarSeries}
                    value={form.seriesCustom}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, seriesCustom: e.target.value }))
                    }
                    placeholder="Enter series title"
                    className="w-full h-11 px-3 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621]"
                  />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="cal-notes" className="block text-xs font-medium text-[#4A423A] mb-1.5">
                Editorial notes, outline, or reminders
              </label>
              <textarea
                id="cal-notes"
                rows={4}
                maxLength={LIMITS.calendarNotes}
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Key reflection question, recording checklist, links to research, or cross-channel notes..."
                className="w-full p-3.5 rounded-lg bg-white border border-[#C9BFA9] text-sm text-[#2B2621] resize-y focus:outline-none focus:border-[#1F4020]"
              />
              <p className="mt-1 text-[11px] text-[#6B6256] text-right tabular-nums">
                {form.notes.length}/{LIMITS.calendarNotes}
              </p>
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
                    <div className="inline-flex items-center gap-2">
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
                    </div>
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
                  onClick={() => setModalOpen(false)}
                  className="h-10 px-5 rounded-full border border-[#C9AF7A]/70 bg-white text-xs font-medium text-[#2B2621] hover:bg-[#F3EDE0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 px-6 rounded-full bg-[#1F4020] hover:bg-[#173218] disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
                >
                  {saving ? 'Saving...' : form.id ? 'Save changes' : 'Add to calendar'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
