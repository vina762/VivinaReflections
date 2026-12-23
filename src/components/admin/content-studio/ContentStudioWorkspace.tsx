import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FolderKanban,
  Headphones,
  Layers,
  Library,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Video,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  StoredCalendarItem,
  StoredContentHub,
  StoredHubDeliverable,
  StoredStudioItem,
  StoredTopicBankItem,
} from '../../../firebase/contentService';
import type { StudioContentType, StudioWorkflowStatus } from '../../../types';
import {
  STUDIO_CONTENT_TYPES,
  STUDIO_QC_ITEMS,
  STUDIO_WORKFLOW_STATUSES,
  getStudioContentTypeMeta,
  getStudioStatusMeta,
  isStudioItemStale,
} from '../../../utils/studioWorkflow';

import { TopicOutlinePanel } from './TopicOutlinePanel';

type StudioSectionTab = 'overview' | 'outline' | 'generators' | 'library' | 'topics' | 'calendar';

interface ServerStudioStatus {
  loading: boolean;
  ok: boolean;
  aiConfigured: boolean;
  model: string;
  adminAllowlistConfigured: boolean;
  note: string;
  error?: string;
}

interface ContentStudioWorkspaceProps {
  user: User;
  studioItems: StoredStudioItem[];
  rulesPending: boolean;
  hubs: StoredContentHub[];
  deliverables: StoredHubDeliverable[];
  topics: StoredTopicBankItem[];
  calendarItems: StoredCalendarItem[];
  onDataChanged: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
  onOpenCalendarTab: () => void;
  onOpenHubsTab: () => void;
  onOpenTopicsTab: () => void;
}

function GeneratorIcon({ type }: { type: StudioContentType }) {
  switch (type) {
    case 'outline':
    case 'article':
    case 'newsletter':
      return <FileText className="w-5 h-5" strokeWidth={1.6} aria-hidden="true" />;
    case 'audio_script':
      return <Headphones className="w-5 h-5" strokeWidth={1.6} aria-hidden="true" />;
    case 'video_script':
    case 'short_video_script':
      return <Video className="w-5 h-5" strokeWidth={1.6} aria-hidden="true" />;
    case 'reflection_exercise':
      return <ClipboardCheck className="w-5 h-5" strokeWidth={1.6} aria-hidden="true" />;
    case 'social_pack':
      return <Layers className="w-5 h-5" strokeWidth={1.6} aria-hidden="true" />;
    case 'seo_metadata':
      return <Tag className="w-5 h-5" strokeWidth={1.6} aria-hidden="true" />;
  }
}

export function ContentStudioWorkspace({
  user,
  studioItems,
  rulesPending,
  hubs,
  deliverables,
  topics,
  calendarItems,
  onDataChanged,
  onFeedback,
  onOpenCalendarTab,
  onOpenHubsTab,
  onOpenTopicsTab,
}: ContentStudioWorkspaceProps) {
  const [section, setSection] = useState<StudioSectionTab>('outline');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | StudioWorkflowStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | StudioContentType>('all');
  const [serverStatus, setServerStatus] = useState<ServerStudioStatus>({
    loading: true,
    ok: false,
    aiConfigured: false,
    model: '',
    adminAllowlistConfigured: false,
    note: '',
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await user.getIdToken();
        const res = await fetch('/api/content-studio/status', {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json()) as {
          ok?: boolean;
          aiConfigured?: boolean;
          model?: string;
          adminAllowlistConfigured?: boolean;
          note?: string;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !data.ok) {
          setServerStatus({
            loading: false,
            ok: false,
            aiConfigured: false,
            model: '',
            adminAllowlistConfigured: false,
            note: '',
            error: data.error || 'Could not verify Content Studio server status.',
          });
          return;
        }
        setServerStatus({
          loading: false,
          ok: true,
          aiConfigured: data.aiConfigured === true,
          model: data.model || '',
          adminAllowlistConfigured: data.adminAllowlistConfigured === true,
          note: data.note || '',
        });
      } catch {
        if (!cancelled) {
          setServerStatus({
            loading: false,
            ok: false,
            aiConfigured: false,
            model: '',
            adminAllowlistConfigured: false,
            note: '',
            error: 'Could not reach the server-side Content Studio endpoint.',
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const statusCounts = useMemo(() => {
    const counts = new Map<StudioWorkflowStatus, number>();
    for (const st of STUDIO_WORKFLOW_STATUSES) counts.set(st.value, 0);
    for (const item of studioItems) {
      counts.set(item.status, (counts.get(item.status) ?? 0) + 1);
    }
    return counts;
  }, [studioItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return studioItems.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (typeFilter !== 'all' && item.contentType !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.topicTitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q)
      );
    });
  }, [studioItems, searchQuery, statusFilter, typeFilter]);

  const subTabs: { id: StudioSectionTab; label: string; icon: typeof Sparkles }[] = [
    { id: 'overview', label: 'Overview', icon: Sparkles },
    { id: 'outline', label: 'Article Outline (A)', icon: FileText },
    { id: 'generators', label: 'All Tools (8)', icon: Layers },
    { id: 'library', label: `Content Library (${studioItems.length})`, icon: Library },
    { id: 'topics', label: `Topic Map (${hubs.length})`, icon: FolderKanban },
    { id: 'calendar', label: `Editorial Calendar (${calendarItems.length})`, icon: CalendarDays },
  ];

  return (
    <section
      aria-label="Vivina Reflections Content Studio"
      className="rounded-2xl bg-[#F5F0E7] border border-[#A68A5B]/45 p-5 sm:p-8 space-y-7 text-[#554B43]"
    >
      {/* Studio Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#A68A5B]/30">
        <div className="space-y-2 max-w-2xl">
          <p className="text-[11px] uppercase tracking-[0.2em] font-bold text-[#A68A5B]">
            Vivina Reflections · Private Editorial Workspace · Stage 2 Active
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#554B43] leading-tight">
            Content Studio
          </h2>
          <p className="text-sm sm:text-[15px] leading-relaxed text-[#554B43]/85">
            “A quiet place where people learn to understand themselves, heal gently, and navigate
            life with wisdom.” Every AI-assisted piece stays private, editable, and subject to
            your quality-control review before publishing.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenTopicsTab}
            className="h-9 px-3.5 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/45 text-xs font-medium text-[#554B43] hover:bg-[#FBF9F4] cursor-pointer transition-colors"
          >
            Topic Bank ({topics.length})
          </button>
          <button
            type="button"
            onClick={onOpenHubsTab}
            className="h-9 px-3.5 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/45 text-xs font-medium text-[#554B43] hover:bg-[#FBF9F4] cursor-pointer transition-colors"
          >
            Central Topics ({hubs.length})
          </button>
          <button
            type="button"
            onClick={onOpenCalendarTab}
            className="h-9 px-3.5 rounded-lg bg-[#596B55] hover:bg-[#4A5A47] text-xs font-medium text-[#FFFFFF] cursor-pointer transition-colors"
          >
            Open Calendar
          </button>
        </div>
      </div>

      {/* Transparent Status Banners */}
      <div className="grid md:grid-cols-2 gap-4">
        <div
          className={`rounded-xl border px-4 py-3.5 text-xs leading-relaxed flex items-start gap-3 ${
            serverStatus.loading
              ? 'bg-[#FFFFFF] border-[#A68A5B]/35 text-[#554B43]'
              : serverStatus.ok && serverStatus.aiConfigured
                ? 'bg-[#FFFFFF] border-[#596B55]/40 text-[#554B43]'
                : 'bg-[#FFFFFF] border-[#A68A5B]/60 text-[#554B43]'
          }`}
        >
          {serverStatus.ok && serverStatus.aiConfigured ? (
            <ShieldCheck className="w-4 h-4 text-[#596B55] shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[#A68A5B] shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div>
            <p className="font-bold text-[#554B43]">
              {serverStatus.loading
                ? 'Checking server-side AI service…'
                : serverStatus.ok && serverStatus.aiConfigured
                  ? 'Server-side AI layer connected'
                  : 'Server-side AI check requires attention'}
            </p>
            <p className="mt-0.5 text-[#554B43]/80">
              {serverStatus.loading
                ? 'Verifying authenticated session and Gemini configuration.'
                : serverStatus.error
                  ? serverStatus.error
                  : serverStatus.note}
            </p>
          </div>
        </div>

        <div
          className={`rounded-xl border px-4 py-3.5 text-xs leading-relaxed flex items-start gap-3 bg-[#FFFFFF] ${
            rulesPending ? 'border-[#A68A5B]/70' : 'border-[#596B55]/40'
          }`}
        >
          {rulesPending ? (
            <AlertTriangle className="w-4 h-4 text-[#A68A5B] shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#596B55] shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div>
            <p className="font-bold text-[#554B43]">
              {rulesPending
                ? 'Firestore rules prepared — awaiting review before deployment'
                : 'Firestore /studio_items collection connected'}
            </p>
            <p className="mt-0.5 text-[#554B43]/80">
              {rulesPending
                ? 'Security rules for /studio_items have been written and linted locally but have not been deployed yet. Saving and loading studio drafts activates once you review and deploy them.'
                : 'Private Content Studio drafts are stored in Firestore with admin-only access and mandatory 9-point approval checks.'}
            </p>
          </div>
        </div>
      </div>

      {/* Studio Sub-Navigation */}
      <nav
        aria-label="Content Studio sections"
        className="flex flex-wrap gap-2 border-b border-[#A68A5B]/25 pb-4"
      >
        {subTabs.map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-xs font-medium transition-colors cursor-pointer border ${
                active
                  ? 'bg-[#596B55] text-[#FFFFFF] border-[#596B55]'
                  : 'bg-[#FFFFFF] text-[#554B43] border-[#A68A5B]/40 hover:border-[#596B55]/50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* OVERVIEW */}
      {section === 'overview' && (
        <div className="space-y-7">
          {/* 9-Stage Workflow Pipeline */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-2xl text-[#554B43]">Editorial Workflow Pipeline</h3>
              <span className="text-xs text-[#554B43]/70">
                All 9 statuses enforced by validation &amp; security rules
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
              {STUDIO_WORKFLOW_STATUSES.map((st) => (
                <button
                  key={st.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st.value);
                    setSection('library');
                  }}
                  className="text-left rounded-xl bg-[#FFFFFF] border border-[#A68A5B]/30 hover:border-[#596B55]/60 p-3 transition-colors cursor-pointer"
                >
                  <p className="text-[11px] font-semibold text-[#554B43] leading-snug">
                    {st.shortLabel}
                  </p>
                  <p className="mt-1 font-serif text-2xl text-[#596B55] tabular-nums">
                    {statusCounts.get(st.value) ?? 0}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* 9-Point Quality Control Gate */}
          <div className="rounded-xl bg-[#FFFFFF] border border-[#A68A5B]/35 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] font-bold text-[#A68A5B]">
                  Editorial Safeguard
                </p>
                <h3 className="font-serif text-2xl text-[#554B43] mt-1">
                  Mandatory Quality-Control Checklist
                </h3>
              </div>
              <span className="text-xs px-3 py-1 rounded-full bg-[#F5F0E7] border border-[#A68A5B]/40 text-[#554B43] font-medium">
                AI cannot self-approve
              </span>
            </div>
            <p className="text-sm text-[#554B43]/80 leading-relaxed max-w-3xl">
              An item cannot transition to <strong>Approved</strong>, <strong>Scheduled</strong>,
              or <strong>Published</strong> unless an administrator explicitly confirms all nine
              editorial checks below.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
              {STUDIO_QC_ITEMS.map((item, idx) => (
                <div
                  key={item.key}
                  className="rounded-lg bg-[#F5F0E7]/70 border border-[#A68A5B]/25 px-3.5 py-2.5 text-xs text-[#554B43] flex items-start gap-2.5"
                >
                  <span className="font-serif text-sm font-bold text-[#596B55] tabular-nums shrink-0">
                    {idx + 1}.
                  </span>
                  <span>{item.question}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ARTICLE OUTLINE GENERATOR (STAGE 2 LIVE) */}
      {section === 'outline' && (
        <TopicOutlinePanel
          user={user}
          hubs={hubs}
          topics={topics}
          studioItems={studioItems}
          rulesPending={rulesPending}
          onDataChanged={onDataChanged}
          onFeedback={onFeedback}
        />
      )}

      {/* GENERATORS (8 TOOLS) */}
      {section === 'generators' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="font-serif text-2xl text-[#554B43]">
                Content Studio Generation Tools
              </h3>
              <p className="text-sm text-[#554B43]/80 mt-1">
                Tool A (Article Outline Generator) is live in Stage 2. Remaining tool editors open
                in Stages 3–6 after review.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {STUDIO_CONTENT_TYPES.map((tool) => {
              const isLive = tool.value === 'outline';
              return (
                <article
                  key={tool.value}
                  className={`rounded-xl bg-[#FFFFFF] border p-5 flex flex-col justify-between gap-4 ${
                    isLive ? 'border-[#596B55]/55 shadow-xs' : 'border-[#A68A5B]/35'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-[#596B55]">
                        <GeneratorIcon type={tool.value} />
                        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#A68A5B]">
                          Tool {tool.code}
                        </span>
                      </span>
                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-full border font-medium ${
                          isLive
                            ? 'bg-[#596B55] text-[#FFFFFF] border-[#596B55]'
                            : 'bg-[#F5F0E7] border-[#A68A5B]/35 text-[#554B43]'
                        }`}
                      >
                        {isLive ? 'Live · Stage 2' : tool.stageLabel}
                      </span>
                    </div>
                    <h4 className="font-serif text-xl text-[#554B43] leading-snug">{tool.label}</h4>
                    <p className="text-xs leading-relaxed text-[#554B43]/80">{tool.description}</p>
                  </div>
                  {isLive ? (
                    <button
                      type="button"
                      onClick={() => setSection('outline')}
                      className="h-9 px-4 rounded-lg bg-[#596B55] hover:bg-[#4A5A47] text-[#FFFFFF] text-xs font-medium cursor-pointer"
                    >
                      Open Outline Generator
                    </button>
                  ) : (
                    <p className="text-[11px] text-[#596B55] font-medium pt-3 border-t border-[#F5F0E7]">
                      Server endpoint ready · UI arrives in {tool.stageLabel}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* CONTENT LIBRARY */}
      {section === 'library' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <label className="relative flex-1">
              <span className="sr-only">Search Content Studio library</span>
              <Search
                className="w-4 h-4 text-[#A68A5B] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, topic, category, or platform…"
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/45 text-sm text-[#554B43] placeholder:text-[#554B43]/50 focus:outline-none focus:border-[#596B55]"
              />
            </label>
            <select
              aria-label="Filter by content type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | StudioContentType)}
              className="h-10 px-3 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/45 text-xs text-[#554B43]"
            >
              <option value="all">All content types</option>
              {STUDIO_CONTENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.shortLabel}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by workflow status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | StudioWorkflowStatus)}
              className="h-10 px-3 rounded-lg bg-[#FFFFFF] border border-[#A68A5B]/45 text-xs text-[#554B43]"
            >
              <option value="all">All statuses</option>
              {STUDIO_WORKFLOW_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl bg-[#FFFFFF] border border-[#A68A5B]/35 overflow-x-auto">
            {filteredItems.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="font-serif text-xl text-[#554B43]">
                  {rulesPending
                    ? 'Library awaiting Firestore rules deployment'
                    : 'No Content Studio items saved yet'}
                </p>
                <p className="text-xs text-[#554B43]/75 max-w-md mx-auto leading-relaxed">
                  {rulesPending
                    ? 'No data is simulated. Once you review and deploy the updated firestore.rules, items saved in Stages 2–6 will appear here with search and filtering.'
                    : 'Generated outlines, articles, scripts, exercises, social packs, and SEO metadata linked to your Central Topics will appear here.'}
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-[#F5F0E7] text-[11px] uppercase tracking-wider text-[#A68A5B]">
                    <th className="py-3 px-4 font-bold">Title</th>
                    <th className="py-3 px-4 font-bold">Topic</th>
                    <th className="py-3 px-4 font-bold">Type</th>
                    <th className="py-3 px-4 font-bold">Status</th>
                    <th className="py-3 px-4 font-bold">Version</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5F0E7] text-sm">
                  {filteredItems.map((item) => {
                    const st = getStudioStatusMeta(item.status);
                    const tp = getStudioContentTypeMeta(item.contentType);
                    const stale = isStudioItemStale(item, studioItems);
                    return (
                      <tr key={item.id} className="hover:bg-[#F5F0E7]/45">
                        <td className="py-3 px-4 font-medium text-[#554B43]">
                          <div>{item.title}</div>
                          {stale && (
                            <span className="inline-block mt-1 text-[11px] text-[#7D5D1E] font-medium">
                              Source updated — review recommended
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#554B43]/80">{item.topicTitle}</td>
                        <td className="py-3 px-4 text-xs text-[#554B43]">{tp.shortLabel}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${st.badgeClass}`}
                          >
                            {st.shortLabel}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#554B43]/75 tabular-nums">
                          v{item.version}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TOPIC RELATIONSHIPS */}
      {section === 'topics' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-2xl text-[#554B43]">
                Central Topic Relationships
              </h3>
              <p className="text-xs text-[#554B43]/80 mt-0.5">
                Reuses your existing Central Topics ({hubs.length}) and linked deliverables (
                {deliverables.length}) without creating duplicate topic records.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenHubsTab}
              className="h-9 px-3.5 rounded-lg bg-[#596B55] text-[#FFFFFF] text-xs font-medium cursor-pointer hover:bg-[#4A5A47]"
            >
              Manage Central Topics
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {hubs.length === 0 ? (
              <div className="md:col-span-2 rounded-xl bg-[#FFFFFF] border border-[#A68A5B]/35 p-8 text-center">
                <p className="font-serif text-xl text-[#554B43]">No Central Topics created yet</p>
                <p className="text-xs text-[#554B43]/75 mt-1">
                  Create a topic inside Central Topics to anchor articles, scripts, exercises, and
                  social packs together.
                </p>
              </div>
            ) : (
              hubs.map((hub) => {
                const linkedDeliverables = deliverables.filter((d) => d.hubId === hub.id);
                const linkedStudio = studioItems.filter((s) => s.hubId === hub.id);
                return (
                  <article
                    key={hub.id}
                    className="rounded-xl bg-[#FFFFFF] border border-[#A68A5B]/35 p-5 space-y-2.5"
                  >
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#A68A5B] font-bold">
                      {hub.pillar}
                    </p>
                    <h4 className="font-serif text-xl text-[#554B43]">{hub.title}</h4>
                    <div className="flex flex-wrap gap-3 pt-2 text-xs text-[#554B43]/80 border-t border-[#F5F0E7]">
                      <span>{linkedDeliverables.length} linked deliverables</span>
                      <span>{linkedStudio.length} studio items</span>
                      {hub.targetPublishDate && <span>Target: {hub.targetPublishDate}</span>}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* CALENDAR BRIDGE */}
      {section === 'calendar' && (
        <div className="rounded-xl bg-[#FFFFFF] border border-[#A68A5B]/35 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <h3 className="font-serif text-2xl text-[#554B43]">
              Connected Editorial Calendar
            </h3>
            <p className="text-sm text-[#554B43]/80 leading-relaxed">
              Your existing daily, weekly, monthly, and list calendar already tracks{' '}
              <strong>{calendarItems.length}</strong> planned{' '}
              {calendarItems.length === 1 ? 'item' : 'items'}. Stage 7 will surface Content Studio
              scheduled items right alongside it without duplicating your calendar data.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCalendarTab}
            className="h-10 px-5 rounded-lg bg-[#596B55] hover:bg-[#4A5A47] text-[#FFFFFF] text-xs font-medium shrink-0 cursor-pointer"
          >
            Open Editorial Calendar
          </button>
        </div>
      )}
    </section>
  );
}
