import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ClipboardCheck,
  Database,
  Download,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { NavigateOptions, PageId, SiteSettings } from '../types';
import { useFirebaseAuth } from '../firebase/AuthContext';
import { isQuotaError, OWNER_ADMIN_EMAIL } from '../firebase/config';
import {
  addAdminMember,
  DEFAULT_SITE_SETTINGS,
  deleteEnquiry,
  deleteSubscriber,
  fetchAdminCounts,
  fetchSiteSettings,
  listAdminArticles,
  listAdminAudio,
  listAdminCalendarItems,
  listAdminContentHubs,
  listAdminEnquiries,
  listAdminExercises,
  listAdminHubDeliverables,
  listAdminJournals,
  listAdminMediaAssets,
  listAdminResources,
  listAdmins,
  listAdminStudioItems,
  listAdminSubscribers,
  listAdminSupport,
  listAdminTopicBank,
  listAdminVideos,
  removeAdminMember,
  seedSampleEditorialContent,
  updateEnquiryStatus,
  updateSubscriberStatus,
  verifyAdminSessionWithServer,
  type AdminDashboardCounts,
  type AdminMemberRecord,
  type ContactEnquiryRecord,
  type NewsletterRecord,
  type StoredArticle,
  type StoredAudioEpisode,
  type StoredCalendarItem,
  type StoredContentHub,
  type StoredHubDeliverable,
  type StoredJournal,
  type StoredMediaAsset,
  type StoredReflectionExercise,
  type StoredResourceItem,
  type StoredStudioItem,
  type StoredSupportEntry,
  type StoredTopicBankItem,
  type StoredVideoEntry,
} from '../firebase/contentService';
import {
  ArticlesManager,
  AudioManager,
  ResourcesManager,
  SupportManager,
  VideosManager,
} from '../components/admin/AdminContentManagers';
import {
  JournalsManager,
  MediaLibraryManager,
  ReflectionExercisesManager,
  ReviewQueuePanel,
  WebsiteSettingsManager,
} from '../components/admin/NewSectionManagers';
import { ContentCalendarManager } from '../components/admin/ContentCalendarManager';
import { ContentHubManager } from '../components/admin/ContentHubManager';
import { ContentStudioWorkspace } from '../components/admin/content-studio/ContentStudioWorkspace';
import { TopicBankManager } from '../components/admin/TopicBankManager';
import { PATTERNS, sanitizeCsvCell } from '../firebase/validators';
import { getSupportEffectiveStatus, needsAdminAttention } from '../utils/supportVerification';

interface AdminDashboardPageProps {
  onNavigate: (page: PageId, options?: NavigateOptions) => void;
  onPublicContentChanged: () => Promise<void>;
}

type AdminTab =
  | 'overview'
  | 'studio'
  | 'hubs'
  | 'calendar'
  | 'topics'
  | 'review'
  | 'articles'
  | 'audio'
  | 'videos'
  | 'journals'
  | 'exercises'
  | 'resources'
  | 'support'
  | 'media'
  | 'enquiries'
  | 'newsletter'
  | 'settings'
  | 'admins';

export function AdminDashboardPage({
  onNavigate,
  onPublicContentChanged,
}: AdminDashboardPageProps) {
  const {
    authReady,
    user,
    isAdmin,
    isOwnerAdmin,
    adminCheckLoading,
    authError,
    signInWithGoogle,
    signOutUser,
  } = useFirebaseAuth();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ msg: string; isError: boolean } | null>(null);
  const [serverVerified, setServerVerified] = useState<'pending' | 'verified' | 'unverified'>('pending');

  const [counts, setCounts] = useState<AdminDashboardCounts | null>(null);
  const [articles, setArticles] = useState<StoredArticle[]>([]);
  const [audio, setAudio] = useState<StoredAudioEpisode[]>([]);
  const [videos, setVideos] = useState<StoredVideoEntry[]>([]);
  const [journals, setJournals] = useState<StoredJournal[]>([]);
  const [exercises, setExercises] = useState<StoredReflectionExercise[]>([]);
  const [resources, setResources] = useState<StoredResourceItem[]>([]);
  const [support, setSupport] = useState<StoredSupportEntry[]>([]);
  const [mediaAssets, setMediaAssets] = useState<StoredMediaAsset[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [enquiries, setEnquiries] = useState<ContactEnquiryRecord[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterRecord[]>([]);
  const [calendarItems, setCalendarItems] = useState<StoredCalendarItem[]>([]);
  const [contentHubs, setContentHubs] = useState<StoredContentHub[]>([]);
  const [hubDeliverables, setHubDeliverables] = useState<StoredHubDeliverable[]>([]);
  const [topicBankItems, setTopicBankItems] = useState<StoredTopicBankItem[]>([]);
  const [studioItems, setStudioItems] = useState<StoredStudioItem[]>([]);
  const [studioRulesPending, setStudioRulesPending] = useState(false);
  const [admins, setAdmins] = useState<AdminMemberRecord[]>([]);
  const [seeding, setSeeding] = useState(false);

  // Add-admin form (owner only)
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminNotes, setNewAdminNotes] = useState('');

  const showFeedback = useCallback((msg: string, isError = false) => {
    setFeedback({ msg, isError });
  }, []);

  // Verify the Firebase ID token server-side via POST /api/admin/verify
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setServerVerified('pending');
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const token = await user.getIdToken();
        const result = await verifyAdminSessionWithServer(token);
        if (!cancelled) {
          setServerVerified(result.ok ? 'verified' : 'unverified');
        }
      } catch {
        if (!cancelled) {
          setServerVerified('unverified');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, isAdmin]);

  const refreshData = useCallback(async (syncPublic = false) => {
    if (!authReady || !user || !isAdmin) return;
    setLoading(true);
    try {
      const [c, a, au, v, j, ex, r, s, m, cfg, e, sub, cal, tb, hubs, delivs, studioRes, ad] =
        await Promise.all([
          fetchAdminCounts(),
          listAdminArticles(),
          listAdminAudio(),
          listAdminVideos(),
          listAdminJournals(),
          listAdminExercises(),
          listAdminResources(),
          listAdminSupport(),
          listAdminMediaAssets(),
          fetchSiteSettings(),
          listAdminEnquiries(),
          listAdminSubscribers(),
          listAdminCalendarItems(),
          listAdminTopicBank(),
          listAdminContentHubs(),
          listAdminHubDeliverables(),
          listAdminStudioItems(),
          listAdmins(),
        ]);
      setCounts(c);
      setArticles(a);
      setAudio(au);
      setVideos(v);
      setJournals(j);
      setExercises(ex);
      setResources(r);
      setSupport(s);
      setMediaAssets(m);
      setSiteSettings(cfg);
      setEnquiries(e);
      setSubscribers(sub);
      setCalendarItems(cal);
      setTopicBankItems(tb);
      setContentHubs(hubs);
      setHubDeliverables(delivs);
      setStudioItems(studioRes.items);
      setStudioRulesPending(studioRes.rulesPending);
      setAdmins(ad);
      if (syncPublic) {
        await onPublicContentChanged();
      }
    } catch (err) {
      if (isQuotaError(err)) {
        showFeedback('Daily Firestore quota exceeded. Please try again tomorrow.', true);
      } else {
        showFeedback('Could not load dashboard records. Verify your administrator permissions.', true);
      }
    } finally {
      setLoading(false);
    }
  }, [authReady, user, isAdmin, onPublicContentChanged, showFeedback]);

  useEffect(() => {
    if (authReady && user && isAdmin) {
      void refreshData(false);
    }
  }, [authReady, user, isAdmin, refreshData]);

  const handleSeedSamples = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const count = await seedSampleEditorialContent(user.uid);
      await refreshData(true);
      showFeedback(
        count > 0
          ? `Imported ${count} editorial sample documents (support directory left strictly empty).`
          : 'Sample editorial documents already exist in Firestore.'
      );
    } catch {
      showFeedback('Could not import sample content.', true);
    } finally {
      setSeeding(false);
    }
  };

  const handleExportSubscribersCsv = () => {
    const header = ['Name', 'Email', 'Source', 'Status', 'Consent'].map(sanitizeCsvCell).join(',');
    const rows = subscribers.map((sub) =>
      [sub.name, sub.email, sub.source, sub.status, sub.consent ? 'Yes' : 'No']
        .map(sanitizeCsvCell)
        .join(',')
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vivina-reflections-subscribers.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !isOwnerAdmin) return;
    if (!PATTERNS.id.test(newAdminUid.trim())) {
      showFeedback('Please enter a valid Firebase user UID.', true);
      return;
    }
    if (!PATTERNS.email.test(newAdminEmail.trim())) {
      showFeedback('Please enter a valid email address.', true);
      return;
    }
    try {
      await addAdminMember(user.uid, {
        uid: newAdminUid,
        email: newAdminEmail,
        displayName: newAdminName,
        notes: newAdminNotes,
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      setNewAdminNotes('');
      await refreshData(false);
      showFeedback('Administrator added to allowlist.');
    } catch {
      showFeedback('Only the verified owner account can add administrators.', true);
    }
  };

  // 1. Loading Auth Gate
  if (!authReady || adminCheckLoading) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center">
        <p className="font-serif text-2xl text-[#1F4020]">Checking administrator access…</p>
      </div>
    );
  }

  // 2. Signed-out Gate (Real Google Sign-In)
  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 lg:py-28">
        <div className="bg-white rounded-2xl border border-[#C9AF7A]/70 p-8 sm:p-12 shadow-sm">
          <div className="flex items-center gap-3 text-[#566B50] mb-5">
            <ShieldCheck className="w-6 h-6" strokeWidth={1.6} aria-hidden="true" />
            <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold">
              Protected Administrator Area
            </p>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#1F4020]">
            Sign in with an authorised Google account.
          </h1>
          <p className="mt-4 text-[15px] leading-[1.8] text-[#4A423A]">
            Only verified, explicitly allowlisted administrator accounts may manage articles, audio,
            video, journals, exercises, resources, verified support listings, media, settings,
            enquiries, or newsletter subscribers. Every read and write is enforced by server-side
            verification and Firestore security rules.
          </p>
          {authError && (
            <p role="alert" className="mt-4 text-sm text-[#8B3A2B]">
              {authError}
            </p>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="h-11 px-6 rounded-full bg-[#1F4020] hover:bg-[#173218] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="h-11 px-5 rounded-full border border-[#C9AF7A]/70 text-[#2B2621] hover:bg-[#F7F2E7] text-sm transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Return to Home</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. Unauthorized Signed-In Account Gate
  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 lg:py-28">
        <div className="bg-white rounded-2xl border border-[#8B3A2B]/35 p-8 sm:p-12 shadow-sm">
          <p className="text-xs tracking-[0.18em] uppercase text-[#8B3A2B] font-bold mb-3">
            Access Restricted
          </p>
          <h1 className="font-serif text-3xl text-[#1F4020]">
            This account is not authorised for administrator access.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#4A423A]">
            Signed in as <strong className="text-[#2B2621]">{user.email}</strong>
            {!user.emailVerified ? ' (email not verified)' : ''}. Access requires a verified email
            on the administrator allowlist. Firestore security rules block all administrative reads
            and writes for this account.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="h-10 px-5 rounded-full bg-[#1F4020] text-white text-sm cursor-pointer inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Return to Home
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="h-10 px-5 rounded-full border border-[#C9AF7A]/70 text-[#2B2621] text-sm cursor-pointer inline-flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" /> Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 4. Authorised Administrator Workspace
  const expiredSupportCount = support.filter(
    (entry) => getSupportEffectiveStatus(entry) === 'expired_review_required'
  ).length;
  const supportAttentionCount = support.filter((entry) => needsAdminAttention(entry)).length;
  const inReviewEditorialCount =
    articles.filter((i) => i.status === 'in_review').length +
    audio.filter((i) => i.status === 'in_review').length +
    videos.filter((i) => i.status === 'in_review').length +
    journals.filter((i) => i.status === 'in_review').length +
    exercises.filter((i) => i.status === 'in_review').length +
    resources.filter((i) => i.status === 'in_review').length;
  const totalReviewBadge = inReviewEditorialCount + supportAttentionCount;

  const tabs: { id: AdminTab; label: string; badge?: number }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'studio', label: 'Content Studio' },
    { id: 'hubs', label: `Central Topics (${counts?.contentHubs ?? 0})` },
    { id: 'calendar', label: `Calendar (${counts?.calendar ?? 0})` },
    { id: 'topics', label: `Topic Bank (${counts?.topicBank ?? 0})` },
    {
      id: 'review',
      label: 'Review Queue',
      badge: totalReviewBadge > 0 ? totalReviewBadge : undefined,
    },
    { id: 'articles', label: `Articles (${counts?.articles ?? 0})` },
    { id: 'audio', label: `Audio (${counts?.audio ?? 0})` },
    { id: 'videos', label: `Videos (${counts?.videos ?? 0})` },
    { id: 'journals', label: `Journals (${counts?.journals ?? 0})` },
    { id: 'exercises', label: `Exercises (${counts?.exercises ?? 0})` },
    { id: 'resources', label: `Resources (${counts?.resources ?? 0})` },
    {
      id: 'support',
      label: `Support (${counts?.support ?? 0})`,
      badge: supportAttentionCount > 0 ? supportAttentionCount : undefined,
    },
    { id: 'media', label: `Media (${counts?.media ?? 0})` },
    { id: 'enquiries', label: `Enquiries (${counts?.enquiries ?? 0})` },
    { id: 'newsletter', label: `Newsletter (${counts?.subscribers ?? 0})` },
    { id: 'settings', label: 'Settings' },
    { id: 'admins', label: `Admins (${counts?.admins ?? 0})` },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-12 lg:py-16">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#C9AF7A]/50">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#7D5D1E] font-bold mb-2">
            Vivina Reflections · {isOwnerAdmin ? 'Owner Administrator' : 'Administrator'}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#1F4020]">
            Administrator Dashboard
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-[#4A423A]">
            <span>Signed in as {user.email}</span>
            {serverVerified === 'verified' && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1F4020] bg-[#EBF2E8] border border-[#566B50]/30 rounded-full px-2.5 py-0.5">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Server-verified session
              </span>
            )}
            {serverVerified === 'unverified' && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#7D5D1E] bg-[#FCF5E5] border border-[#C59B42]/45 rounded-full px-2.5 py-0.5">
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                Session token check pending
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void refreshData(true)}
            disabled={loading}
            className="h-9 px-4 rounded-lg border border-[#C9AF7A]/70 text-xs font-medium text-[#2B2621] hover:bg-[#F7F2E7] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="h-9 px-4 rounded-lg border border-[#C9AF7A]/70 text-xs font-medium text-[#2B2621] hover:bg-[#F7F2E7] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>View site</span>
          </button>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="h-9 px-4 rounded-lg bg-[#1F4020] text-white text-xs font-medium hover:bg-[#173218] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      {/* Tabs */}
      <nav aria-label="Administrator sections" className="py-5 border-b border-[#E6DDC9] flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setFeedback(null);
            }}
            aria-current={tab === t.id ? 'page' : undefined}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[#1F4020] text-white'
                : 'bg-[#F7F2E7] text-[#2B2621] border border-[#C9AF7A]/60 hover:bg-white'
            }`}
          >
            <span>{t.label}</span>
            {t.badge !== undefined && (
              <span
                className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#8B3A2B] text-white text-[10px] font-bold tabular-nums"
                aria-label={`${t.badge} records requiring review`}
              >
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      {feedback && (
        <div
          role={feedback.isError ? 'alert' : 'status'}
          className={`mt-6 px-4 py-3 rounded-lg text-sm flex items-center gap-2 border ${
            feedback.isError
              ? 'bg-[#FDF2F0] border-[#8B3A2B]/35 text-[#8B3A2B]'
              : 'bg-[#F2F6F0] border-[#566B50]/40 text-[#1F4020]'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback.msg}</span>
        </div>
      )}

      <div className="mt-8">
        {tab === 'overview' && (
          <div className="space-y-8">
            {inReviewEditorialCount > 0 && (
              <div
                role="status"
                className="rounded-xl border border-[#C59B42]/55 bg-[#FCF5E5] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-[#554B43]"
              >
                <div className="flex items-start gap-3">
                  <ClipboardCheck className="w-5 h-5 text-[#7D5D1E] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-[#1F4020]">
                      {inReviewEditorialCount} editorial{' '}
                      {inReviewEditorialCount === 1 ? 'item is' : 'items are'} awaiting review
                    </p>
                    <p className="text-xs leading-relaxed mt-0.5">
                      Preview, approve to publish publicly, or return to draft with revision notes.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('review')}
                  className="h-9 px-4 rounded-lg bg-[#7D5D1E] text-white text-xs font-medium shrink-0 cursor-pointer hover:bg-[#654A17]"
                >
                  Open Review Queue
                </button>
              </div>
            )}

            {supportAttentionCount > 0 && (
              <div
                role="alert"
                className="rounded-xl border border-[#8B3A2B]/40 bg-[#FDF2F0] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-[#6E2D21]"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-[#8B3A2B] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-bold">
                      {supportAttentionCount} support directory{' '}
                      {supportAttentionCount === 1 ? 'record needs' : 'records need'} verification
                      review
                    </p>
                    <p className="text-xs leading-relaxed mt-0.5">
                      {expiredSupportCount > 0
                        ? `${expiredSupportCount} expired ${expiredSupportCount === 1 ? 'record is' : 'records are'} automatically hidden from public view until re-verified with a new review date.`
                        : 'Flagged entries stay hidden from public view until re-verified and republished.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('support')}
                  className="h-9 px-4 rounded-lg bg-[#8B3A2B] text-white text-xs font-medium shrink-0 cursor-pointer hover:bg-[#742F22]"
                >
                  Review support directory
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
              {[
                { label: 'Articles', value: counts?.articles ?? 0, target: 'articles' as AdminTab },
                { label: 'Audio', value: counts?.audio ?? 0, target: 'audio' as AdminTab },
                { label: 'Videos', value: counts?.videos ?? 0, target: 'videos' as AdminTab },
                { label: 'Journals', value: counts?.journals ?? 0, target: 'journals' as AdminTab },
                { label: 'Exercises', value: counts?.exercises ?? 0, target: 'exercises' as AdminTab },
                { label: 'Resources', value: counts?.resources ?? 0, target: 'resources' as AdminTab },
                { label: 'Support entries', value: counts?.support ?? 0, target: 'support' as AdminTab },
                { label: 'Media assets', value: counts?.media ?? 0, target: 'media' as AdminTab },
                { label: 'Enquiries', value: counts?.enquiries ?? 0, target: 'enquiries' as AdminTab },
                { label: 'Subscribers', value: counts?.subscribers ?? 0, target: 'newsletter' as AdminTab },
                { label: 'Content Studio', value: studioItems.length, target: 'studio' as AdminTab },
                { label: 'Central Topics', value: counts?.contentHubs ?? 0, target: 'hubs' as AdminTab },
                { label: 'Calendar', value: counts?.calendar ?? 0, target: 'calendar' as AdminTab },
                { label: 'Topic Bank', value: counts?.topicBank ?? 0, target: 'topics' as AdminTab },
                { label: 'In review', value: totalReviewBadge, target: 'review' as AdminTab },
                { label: 'Admins', value: counts?.admins ?? 0, target: 'admins' as AdminTab },
              ].map((stat) => (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => setTab(stat.target)}
                  className="text-left bg-white hover:bg-[#FAF6EE] transition-colors rounded-xl border border-[#C9AF7A]/60 p-5 cursor-pointer"
                >
                  <p className="text-xs text-[#7D5D1E] uppercase tracking-wide">{stat.label}</p>
                  <p className="mt-2 font-serif text-3xl text-[#1F4020] tabular-nums">{stat.value}</p>
                </button>
              ))}
            </div>

            <div className="bg-[#FAF6EE] rounded-2xl border border-[#C9AF7A]/70 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="max-w-xl">
                <div className="flex items-center gap-2 text-[#566B50] mb-2">
                  <Database className="w-4 h-4" aria-hidden="true" />
                  <h2 className="font-serif text-2xl text-[#1F4020]">Starter editorial content</h2>
                </div>
                <p className="text-sm leading-relaxed text-[#4A423A]">
                  Optionally import the 6 sample blog articles, 3 sample audio outlines, and 1
                  sample video frame into Firestore so you can edit or unpublish them directly.
                  Support directory entries are never auto-seeded.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleSeedSamples()}
                disabled={seeding}
                className="h-10 px-5 rounded-lg bg-[#1F4020] hover:bg-[#173218] text-white text-xs font-medium shrink-0 cursor-pointer disabled:opacity-60"
              >
                {seeding ? 'Importing...' : 'Seed sample editorial items'}
              </button>
            </div>
          </div>
        )}

        {tab === 'studio' && (
          <ContentStudioWorkspace
            user={user}
            studioItems={studioItems}
            rulesPending={studioRulesPending}
            hubs={contentHubs}
            deliverables={hubDeliverables}
            topics={topicBankItems}
            calendarItems={calendarItems}
            onDataChanged={() => refreshData(false)}
            onFeedback={showFeedback}
            onOpenCalendarTab={() => setTab('calendar')}
            onOpenHubsTab={() => setTab('hubs')}
            onOpenTopicsTab={() => setTab('topics')}
          />
        )}

        {tab === 'hubs' && (
          <ContentHubManager
            adminUid={user.uid}
            hubs={contentHubs}
            deliverables={hubDeliverables}
            topics={topicBankItems}
            articles={articles}
            audio={audio}
            videos={videos}
            exercises={exercises}
            journals={journals}
            resources={resources}
            onChanged={() => refreshData(false)}
            onFeedback={showFeedback}
          />
        )}

        {tab === 'calendar' && (
          <ContentCalendarManager
            adminUid={user.uid}
            items={calendarItems}
            onChanged={() => refreshData(false)}
            onFeedback={showFeedback}
          />
        )}

        {tab === 'topics' && (
          <TopicBankManager
            adminUid={user.uid}
            items={topicBankItems}
            onChanged={() => refreshData(false)}
            onFeedback={showFeedback}
          />
        )}

        {tab === 'review' && (
          <ReviewQueuePanel
            adminUid={user.uid}
            articles={articles}
            audio={audio}
            videos={videos}
            journals={journals}
            exercises={exercises}
            resources={resources}
            support={support}
            onOpenSupport={() => setTab('support')}
            onChanged={() => refreshData(true)}
            onFeedback={showFeedback}
          />
        )}

        {tab === 'articles' && (
          <ArticlesManager
            adminUid={user.uid}
            items={articles}
            onChanged={() => refreshData(true)}
            onFeedback={showFeedback}
          />
        )}

        {tab === 'audio' && (
          <AudioManager
            adminUid={user.uid}
            items={audio}
            articles={articles}
            onChanged={() => refreshData(true)}
            onFeedback={showFeedback}
          />
        )}

        {tab === 'videos' && (
          <VideosManager
            adminUid={user.uid}
            items={videos}
            articles={articles}
            onChanged={() => refreshData(true)}
            onFeedback={showFeedback}
          />
        )}

        {tab === 'journals' && (
          <JournalsManager
            adminUid={user.uid}
            items={journals}
            onChanged={() => refreshData(true)}
            onFeedback={showFeedback}
          />
        )}

        {tab === 'exercises' && (
          <ReflectionExercisesManager
            adminUid={user.uid}
            items={exercises}
            onChanged={() => refreshData(true)}
            onFeedback={showFeedback}
          />
        )}

        {tab === 'resources' && (
          <ResourcesManager
            adminUid={user.uid}
            items={resources}
            onChanged={() => refreshData(true)}
            onFeedback={showFeedback}
          />
        )}

        {tab === 'support' && (
          <SupportManager
            adminUid={user.uid}
            items={support}
            onChanged={() => refreshData(true)}
            onFeedback={showFeedback}
          />
        )}

        {tab === 'media' && (
          <MediaLibraryManager
            adminUid={user.uid}
            items={mediaAssets}
            onChanged={() => refreshData(false)}
            onFeedback={showFeedback}
          />
        )}

        {tab === 'settings' && (
          <WebsiteSettingsManager
            adminUid={user.uid}
            initialSettings={siteSettings}
            onChanged={() => refreshData(true)}
            onFeedback={showFeedback}
          />
        )}

        {tab === 'enquiries' && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl text-[#1F4020]">Private Contact Enquiries ({enquiries.length})</h2>
            <div className="divide-y divide-[#E6DDC9] bg-white rounded-xl border border-[#C9AF7A]/60">
              {enquiries.length === 0 && <p className="p-6 text-sm text-[#4A423A]">No enquiries received yet.</p>}
              {enquiries.map((enq) => (
                <article key={enq.id} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#7D5D1E] uppercase">{enq.status} · {enq.email}</p>
                      <h3 className="font-serif text-xl text-[#1F4020]">{enq.subject}</h3>
                      <p className="text-xs text-[#4A423A]">From: {enq.name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        aria-label="Enquiry status"
                        value={enq.status}
                        onChange={async (e) => {
                          try {
                            await updateEnquiryStatus(enq.id, e.target.value as ContactEnquiryRecord['status']);
                            await refreshData(false);
                            showFeedback('Enquiry status updated.');
                          } catch {
                            showFeedback('Could not update enquiry status.', true);
                          }
                        }}
                        className="h-8 px-2 rounded border border-[#C9BFA9] text-xs bg-[#FAF6EE]"
                      >
                        <option value="new">New</option>
                        <option value="reviewed">Reviewed</option>
                        <option value="archived">Archived</option>
                      </select>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteEnquiry(enq.id);
                            await refreshData(false);
                            showFeedback('Enquiry deleted.');
                          } catch {
                            showFeedback('Could not delete enquiry.', true);
                          }
                        }}
                        className="h-8 px-2 rounded border border-[#C9AF7A]/60 cursor-pointer"
                        aria-label="Delete enquiry"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-[#8B3A2B]" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-[#2B2621] whitespace-pre-wrap">{enq.message}</p>
                </article>
              ))}
            </div>
          </div>
        )}

        {tab === 'newsletter' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-serif text-2xl text-[#1F4020]">Private Newsletter Subscribers ({subscribers.length})</h2>
              {subscribers.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportSubscribersCsv}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#C9AF7A]/70 text-xs font-medium text-[#2B2621] hover:bg-[#F7F2E7] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export CSV</span>
                </button>
              )}
            </div>
            <div className="divide-y divide-[#E6DDC9] bg-white rounded-xl border border-[#C9AF7A]/60">
              {subscribers.length === 0 && <p className="p-6 text-sm text-[#4A423A]">No subscribers recorded yet.</p>}
              {subscribers.map((sub) => (
                <div key={sub.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#1F4020]">{sub.email}</p>
                    <p className="text-xs text-[#4A423A]">{sub.name || 'No name'} · Source: {sub.source} · {sub.status}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateSubscriberStatus(sub.id, sub.status === 'subscribed' ? 'unsubscribed' : 'subscribed');
                          await refreshData(false);
                          showFeedback('Subscriber status updated.');
                        } catch {
                          showFeedback('Could not update subscriber status.', true);
                        }
                      }}
                      className="h-8 px-3 rounded border border-[#C9AF7A]/70 text-xs cursor-pointer"
                    >
                      {sub.status === 'subscribed' ? 'Mark unsubscribed' : 'Resubscribe'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteSubscriber(sub.id);
                          await refreshData(false);
                          showFeedback('Subscriber removed.');
                        } catch {
                          showFeedback('Could not remove subscriber.', true);
                        }
                      }}
                      className="h-8 px-2 rounded border border-[#C9AF7A]/60 cursor-pointer"
                      aria-label={`Delete ${sub.email}`}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[#8B3A2B]" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'admins' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-2xl text-[#1F4020]">Authorised Administrators</h2>
              <p className="text-xs text-[#4A423A] mt-1">
                Bootstrapped owner: <strong>{OWNER_ADMIN_EMAIL}</strong>. Only the verified owner can add or remove additional admin UIDs.
              </p>
            </div>

            {isOwnerAdmin && (
              <form onSubmit={handleAddAdmin} className="bg-white rounded-xl border border-[#C9AF7A]/70 p-6 space-y-4">
                <div className="flex items-center gap-2 text-[#1F4020]">
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <h3 className="font-serif text-xl">Add administrator by Firebase UID</h3>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input className="h-10 px-3 rounded-lg bg-[#FAF6EE] border border-[#C9BFA9] text-sm" placeholder="Firebase Auth UID *" value={newAdminUid} onChange={(e) => setNewAdminUid(e.target.value)} required />
                  <input type="email" className="h-10 px-3 rounded-lg bg-[#FAF6EE] border border-[#C9BFA9] text-sm" placeholder="Verified Google email *" value={newAdminEmail} onChange={(e) => setNewAdminEmail(e.target.value)} required />
                  <input className="h-10 px-3 rounded-lg bg-[#FAF6EE] border border-[#C9BFA9] text-sm" placeholder="Display name" value={newAdminName} onChange={(e) => setNewAdminName(e.target.value)} />
                  <input className="h-10 px-3 rounded-lg bg-[#FAF6EE] border border-[#C9BFA9] text-sm" placeholder="Notes" value={newAdminNotes} onChange={(e) => setNewAdminNotes(e.target.value)} />
                </div>
                <button type="submit" className="h-9 px-4 rounded-lg bg-[#1F4020] text-white text-xs font-medium cursor-pointer">
                  Authorise administrator
                </button>
              </form>
            )}

            <div className="divide-y divide-[#E6DDC9] bg-white rounded-xl border border-[#C9AF7A]/60">
              {admins.length === 0 && <p className="p-6 text-sm text-[#4A423A]">No additional administrators listed beyond the bootstrapped owner.</p>}
              {admins.map((member) => (
                <div key={member.uid} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#1F4020]">{member.email} · {member.role}</p>
                    <p className="text-xs text-[#4A423A]">UID: {member.uid}{member.notes ? ` · ${member.notes}` : ''}</p>
                  </div>
                  {isOwnerAdmin && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await removeAdminMember(member.uid);
                          await refreshData(false);
                          showFeedback('Administrator removed.');
                        } catch {
                          showFeedback('Only the verified owner account can remove administrators.', true);
                        }
                      }}
                      className="h-8 px-2 rounded border border-[#C9AF7A]/60 cursor-pointer"
                      aria-label={`Remove ${member.email}`}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[#8B3A2B]" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
