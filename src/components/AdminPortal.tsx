import {
  Bot,
  Check,
  Database,
  Download,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { apiClient } from '../lib/apiClient';
import {
  deleteRecord,
  deleteReviewWithContact,
  saveEvent,
  saveHostel,
  saveRestaurant,
  saveReview,
  saveService,
  seedDemoRecordsToFirestore,
  updateAdPlacement,
  updatePlatformSettings,
} from '../lib/firestoreRepo';
import type {
  AIStats,
  AppRoute,
  ConversationRecord,
  DataSnapshot,
  EventItem,
  ReviewContact,
} from '../shared/types';
import { formatCurrencyPKR, isParkRoadArea } from '../shared/validation';
import { AIAssistant } from './AIAssistant';
import type { SubmissionType } from './SubmissionForms';

interface AdminPortalProps {
  snapshot: DataSnapshot;
  reviewContacts: ReviewContact[];
  conversations: ConversationRecord[];
  onConversationsChange: (list: ConversationRecord[]) => void;
  firebaseAdminReady: boolean;
  firebaseEmail: string | null;
  onGoogleSignIn: () => Promise<void>;
  onRefreshData: () => Promise<void>;
  onOpenSubmit: (type: SubmissionType) => void;
  onNavigate: (route: AppRoute, itemId?: string) => void;
  adminUsername: string | null;
  onAdminSessionChange: (username: string | null) => void;
}

type AdminTab =
  | 'overview'
  | 'events'
  | 'hostels'
  | 'restaurants'
  | 'services'
  | 'rides'
  | 'reviews'
  | 'ai'
  | 'ads'
  | 'backups';

const INPUT_CLS =
  'w-full border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg px-3 py-2 text-sm text-[#0A0A0A] dark:text-[#F4F4F5] placeholder:text-[#737373] dark:placeholder:text-[#9CA3AF] bg-white dark:bg-[#20242A] focus:border-[#111827] dark:focus:border-[#CBD5E1] outline-none';

const COMPACT_INPUT_CLS =
  'w-full border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg px-3 py-1.5 text-xs text-[#0A0A0A] dark:text-[#F4F4F5] placeholder:text-[#737373] dark:placeholder:text-[#9CA3AF] bg-white dark:bg-[#20242A] focus:border-[#111827] dark:focus:border-[#CBD5E1] outline-none';

export function AdminPortal({
  snapshot,
  reviewContacts,
  conversations,
  onConversationsChange,
  firebaseAdminReady,
  firebaseEmail,
  onGoogleSignIn,
  onRefreshData,
  onOpenSubmit,
  onNavigate,
  adminUsername,
  onAdminSessionChange,
}: AdminPortalProps) {
  const [authStatus, setAuthStatus] = useState<'loading' | 'setup' | 'login' | 'ready'>('loading');
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [eventFilter, setEventFilter] = useState<'pending' | 'approved' | 'published' | 'rejected' | 'all'>('pending');
  const [adminNoteDraft, setAdminNoteDraft] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [aiStats, setAiStats] = useState<AIStats | null>(null);
  const [pubIdDraft, setPubIdDraft] = useState(snapshot.settings.adsensePublisherId);
  const [announcementDraft, setAnnouncementDraft] = useState(snapshot.settings.announcement);
  const [faqQ, setFaqQ] = useState('');
  const [faqA, setFaqA] = useState('');
  const [lastBackupMeta, setLastBackupMeta] = useState<{ filename: string; sha256: string; exportedAt: string } | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  useEffect(() => {
    setPubIdDraft(snapshot.settings.adsensePublisherId);
    setAnnouncementDraft(snapshot.settings.announcement);
  }, [snapshot.settings.adsensePublisherId, snapshot.settings.announcement]);

  useEffect(() => {
    if (adminUsername) {
      setAuthStatus('ready');
      void apiClient.getAiStats().then(setAiStats).catch(() => null);
      return;
    }
    void apiClient
      .adminStatus()
      .then((res) => setAuthStatus(res.needsFirstRunSetup ? 'setup' : 'login'))
      .catch(() => setAuthStatus('login'));
  }, [adminUsername]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res =
        authStatus === 'setup'
          ? await apiClient.adminSetup(usernameInput.trim(), passwordInput)
          : await apiClient.adminLogin(usernameInput.trim(), passwordInput);
      onAdminSessionChange(res.username);
      setPasswordInput('');
      setAuthStatus('ready');
      void apiClient.getAiStats().then(setAiStats).catch(() => null);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await apiClient.adminLogout();
    onAdminSessionChange(null);
    setAuthStatus('login');
    setUsernameInput('');
    setPasswordInput('');
  };

  const moderateEvent = async (
    ev: EventItem,
    updates: Partial<Pick<EventItem, 'approvalStatus' | 'isPublished' | 'eventStatus'>>,
    label: string
  ) => {
    if (!firebaseAdminReady) {
      notify('Sign in with your authorized Google admin account first to modify Firestore records.');
      return;
    }
    setBusyAction(true);
    try {
      await saveEvent(
        {
          title: ev.title,
          category: ev.category,
          description: ev.description,
          organizer: ev.organizer,
          venue: ev.venue,
          address: ev.address,
          mapsUrl: ev.mapsUrl,
          eventDate: ev.eventDate,
          startTime: ev.startTime,
          endTime: ev.endTime,
          entryFeeType: ev.entryFeeType,
          entryFeeAmount: ev.entryFeeAmount,
          registrationContact: ev.registrationContact,
          registrationUrl: ev.registrationUrl,
          eventStatus: updates.eventStatus ?? ev.eventStatus,
          approvalStatus: updates.approvalStatus ?? ev.approvalStatus,
          isPublished: updates.isPublished ?? ev.isPublished,
          reviewedBy: adminUsername || firebaseEmail || 'admin',
          reviewedAt: new Date().toISOString(),
          adminNote: adminNoteDraft[ev.id] ?? ev.adminNote ?? '',
          ownerId: ev.ownerId,
          isDemo: ev.isDemo,
        },
        ev.id
      );
      await onRefreshData();
      notify(`${label}: "${ev.title}"`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Event update failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSeedDemo = async () => {
    if (!firebaseAdminReady) {
      notify('Sign in with your authorized Google admin account first to seed Firestore.');
      return;
    }
    setBusyAction(true);
    try {
      const count = await seedDemoRecordsToFirestore();
      await onRefreshData();
      notify(`Seeded ${count} demonstration records to Firestore.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Seeding failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleBackupExport = async (format: 'json' | 'csv') => {
    setBusyAction(true);
    try {
      const result = await apiClient.exportBackup(format, snapshot);
      const blob = new Blob([result.content], { type: result.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename;
      a.click();
      URL.revokeObjectURL(url);
      setLastBackupMeta({ filename: result.filename, sha256: result.sha256, exportedAt: result.exportedAt });
      if (firebaseAdminReady) {
        await updatePlatformSettings({
          adsensePublisherId: snapshot.settings.adsensePublisherId,
          announcement: snapshot.settings.announcement,
          rideShareAppUrl: snapshot.settings.rideShareAppUrl ?? '',
          faqs: snapshot.settings.faqs,
          lastBackupAt: result.exportedAt,
          demoSeeded: snapshot.settings.demoSeeded,
        });
      }
      notify(`Backup downloaded (${result.filename}).`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Backup export failed.');
    } finally {
      setBusyAction(false);
    }
  };

  if (authStatus === 'loading') {
    return (
      <div className="max-w-md mx-auto bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-5 text-center text-sm text-[#525252] dark:text-[#9CA3AF]">
        Checking server authentication status...
      </div>
    );
  }

  if (authStatus !== 'ready' || !adminUsername) {
    return (
      <div className="max-w-md mx-auto bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-5">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-8 h-8 rounded-lg bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">
              {authStatus === 'setup' ? 'First-Run Admin Setup' : 'Admin Portal Login'}
            </h1>
            <p className="text-xs text-[#525252] dark:text-[#9CA3AF]">Server-verified credentials · Salted scrypt hashing</p>
          </div>
        </div>

        {authStatus === 'setup' && (
          <div className="mt-3 text-xs text-[#303030] dark:text-[#CBD5E1] bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg p-3 leading-relaxed">
            Create your Admin Panel username and password below (minimum 8 characters) to start this session immediately. To make them persist across restarts, set <code>ADMIN_USERNAME</code> and <code>ADMIN_PASSWORD</code> in <strong>Settings &gt; Secrets</strong>.
          </div>
        )}

        <form onSubmit={handleAuthSubmit} className="mt-4 space-y-3">
          <div>
            <label htmlFor="admin-user" className="block text-xs font-medium text-[#303030] dark:text-[#CBD5E1] mb-1">Username</label>
            <input
              id="admin-user"
              type="text"
              required
              autoComplete="username"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              className={INPUT_CLS}
              placeholder="Enter admin username"
            />
          </div>
          <div>
            <label htmlFor="admin-pass" className="block text-xs font-medium text-[#303030] dark:text-[#CBD5E1] mb-1">Password</label>
            <input
              id="admin-pass"
              type="password"
              required
              minLength={authStatus === 'setup' ? 8 : 1}
              autoComplete={authStatus === 'setup' ? 'new-password' : 'current-password'}
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              className={INPUT_CLS}
              placeholder="Enter password"
            />
          </div>
          {authError && (
            <p role="alert" className="text-xs text-[#B91C1C] dark:text-[#F87171] bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg px-3 py-2">
              {authError}
            </p>
          )}
          <button
            type="submit"
            disabled={authBusy}
            className="w-full py-2.5 px-4 text-sm font-medium bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] rounded-lg hover:bg-[#1F2937] dark:hover:bg-[#E5E7EB] disabled:opacity-50"
          >
            {authBusy ? 'Verifying...' : authStatus === 'setup' ? 'Create Admin Session' : 'Sign In to Admin Portal'}
          </button>
        </form>
      </div>
    );
  }

  // Event stats
  const pendingEvents = snapshot.events.filter((e) => e.approvalStatus === 'pending');
  const approvedEvents = snapshot.events.filter((e) => e.approvalStatus === 'approved');
  const publishedEvents = snapshot.events.filter((e) => e.approvalStatus === 'approved' && e.isPublished);
  const rejectedEvents = snapshot.events.filter((e) => e.approvalStatus === 'rejected');
  const upcomingEvents = publishedEvents.filter((e) => e.eventStatus === 'Upcoming');
  const pendingListings =
    snapshot.hostels.filter((h) => h.status === 'pending').length +
    snapshot.restaurants.filter((r) => r.status === 'pending').length +
    snapshot.services.filter((s) => s.status === 'pending').length +
    snapshot.reviews.filter((r) => r.status === 'pending').length +
    pendingEvents.length;

  const filteredEventsQueue = snapshot.events.filter((e) => {
    if (eventFilter === 'all') return true;
    if (eventFilter === 'published') return e.approvalStatus === 'approved' && e.isPublished;
    return e.approvalStatus === eventFilter;
  });

  const TABS: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'events', label: `Events (${pendingEvents.length} pending)` },
    { id: 'hostels', label: 'Hostels' },
    { id: 'restaurants', label: 'Restaurants' },
    { id: 'services', label: 'Services' },
    { id: 'rides', label: 'Ride Share' },
    { id: 'reviews', label: 'Reviews' },
    { id: 'ai', label: 'AI Management' },
    { id: 'ads', label: 'Settings & Ads' },
    { id: 'backups', label: 'Backups' },
  ];

  return (
    <div className="space-y-4">
      {/* Top Admin Header */}
      <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">Admin Portal</h1>
          <p className="text-xs text-[#525252] dark:text-[#9CA3AF]">
            Signed in as <strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">{adminUsername}</strong> · Server session active
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!firebaseAdminReady && (
            <button
              type="button"
              onClick={() => void onGoogleSignIn()}
              className="px-3 py-1.5 text-xs font-medium border border-[#111827] dark:border-[#CBD5E1] text-[#111827] dark:text-[#F4F4F5] rounded-lg hover:bg-[#111827] hover:text-white dark:hover:bg-[#F4F4F5] dark:hover:text-[#111315] transition-colors"
            >
              Verify Google Admin ({firebaseEmail ? 'Switch account' : 'Required for DB writes'})
            </button>
          )}
          <button
            type="button"
            onClick={() => void onRefreshData()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0A0A0A] dark:text-[#F4F4F5] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg hover:border-[#111827] dark:hover:border-[#CBD5E1]"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg text-[#B91C1C] dark:text-[#F87171] hover:border-[#B91C1C] dark:hover:border-[#F87171]"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] text-xs font-medium px-4 py-2 rounded-lg flex items-center justify-between"
        >
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Horizontal Tab Rail */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors border ${
              activeTab === tab.id
                ? 'bg-[#111827] text-white border-[#111827] dark:bg-[#F4F4F5] dark:text-[#111315] dark:border-[#F4F4F5]'
                : 'bg-white dark:bg-[#181B1F] text-[#404040] dark:text-[#CBD5E1] border-[#E5E5E5] dark:border-[#2C323B] hover:border-[#111827] dark:hover:border-[#CBD5E1]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Hostels', value: snapshot.hostels.length },
              { label: 'Restaurants', value: snapshot.restaurants.length },
              { label: 'Services', value: snapshot.services.length },
              { label: 'Ride shares', value: snapshot.rides.length },
              { label: 'Published events', value: publishedEvents.length },
              { label: 'Pending approvals', value: pendingListings },
              { label: 'Total reviews', value: snapshot.reviews.length },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-3.5">
                <p className="text-xl font-semibold text-[#0A0A0A] dark:text-[#F4F4F5] tabular-nums">{kpi.value}</p>
                <p className="text-xs text-[#525252] dark:text-[#9CA3AF] mt-0.5">{kpi.label}</p>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0A0A0A] dark:text-[#F4F4F5] flex items-center gap-2">
                <Database className="w-4 h-4" /> Firestore Initialization
              </h2>
              <p className="text-xs text-[#525252] dark:text-[#9CA3AF] mt-1">
                Seed the clearly labeled Islamabad demonstration records into Cloud Firestore in safe batches of 10 or fewer documents.
              </p>
            </div>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void handleSeedDemo()}
              className="px-4 py-2 text-xs font-medium bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] rounded-lg hover:bg-[#1F2937] dark:hover:bg-[#E5E7EB] disabled:opacity-50 whitespace-nowrap"
            >
              Seed Demo Listings to Firestore
            </button>
          </div>
        </div>
      )}

      {/* EVENTS APPROVAL QUEUE */}
      {activeTab === 'events' && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {[
              { l: 'Total', v: snapshot.events.length },
              { l: 'Pending', v: pendingEvents.length },
              { l: 'Approved', v: approvedEvents.length },
              { l: 'Published', v: publishedEvents.length },
              { l: 'Rejected', v: rejectedEvents.length },
              { l: 'Upcoming', v: upcomingEvents.length },
            ].map((stat) => (
              <div key={stat.l} className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg p-3">
                <p className="text-lg font-semibold text-[#0A0A0A] dark:text-[#F4F4F5] tabular-nums">{stat.v}</p>
                <p className="text-[11px] text-[#525252] dark:text-[#9CA3AF]">{stat.l}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg overflow-x-auto no-scrollbar">
              {(['pending', 'approved', 'published', 'rejected', 'all'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setEventFilter(f)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize whitespace-nowrap ${
                    eventFilter === f
                      ? 'bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315]'
                      : 'text-[#404040] dark:text-[#CBD5E1]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onOpenSubmit('event')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" /> Add Event
            </button>
          </div>

          {filteredEventsQueue.length === 0 ? (
            <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-6 text-xs text-[#525252] dark:text-[#9CA3AF] text-center">
              No events in this moderation filter.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredEventsQueue.map((ev) => (
                <div key={ev.id} className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-4 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#525252] dark:text-[#9CA3AF] tabular-nums">
                        <span className="font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{ev.approvalStatus}</span> ·{' '}
                        <span
                          className={
                            ev.isPublished
                              ? 'text-[#15803D] dark:text-[#4ADE80] font-medium'
                              : 'text-[#B45309] dark:text-[#FBBF24] font-medium'
                          }
                        >
                          {ev.isPublished ? 'Published' : 'Unpublished'}
                        </span>{' '}
                        · {ev.eventStatus} · {ev.category}
                      </p>
                      <h3 className="text-base font-semibold text-[#0A0A0A] dark:text-[#F4F4F5] mt-0.5">{ev.title}</h3>
                      <p className="text-xs text-[#404040] dark:text-[#CBD5E1] mt-0.5 tabular-nums">
                        {ev.eventDate} ({ev.startTime}–{ev.endTime}) · {ev.venue} · {ev.organizer}
                        {!isParkRoadArea(ev.venue, ev.address) ? ' · (outside Park Road — excluded publicly)' : ''}
                      </p>
                    </div>
                    {ev.reviewedAt && (
                      <p className="text-[11px] text-[#525252] dark:text-[#9CA3AF] tabular-nums">
                        Reviewed by {ev.reviewedBy} · {ev.reviewedAt.slice(0, 10)}
                      </p>
                    )}
                  </div>
                  <p className="text-xs text-[#303030] dark:text-[#CBD5E1] leading-relaxed">{ev.description}</p>
                  <input
                    type="text"
                    value={adminNoteDraft[ev.id] ?? ev.adminNote ?? ''}
                    onChange={(e) => setAdminNoteDraft((p) => ({ ...p, [ev.id]: e.target.value }))}
                    placeholder="Admin moderation note (optional)..."
                    className={COMPACT_INPUT_CLS}
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void moderateEvent(ev, { approvalStatus: 'approved', isPublished: true }, 'Approved & Published')}
                      className="px-3 py-1.5 text-xs font-medium bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] rounded-md hover:bg-[#1F2937] dark:hover:bg-[#E5E7EB]"
                    >
                      Approve &amp; Publish
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void moderateEvent(ev, { approvalStatus: 'approved', isPublished: false }, 'Approved (Unpublished)')}
                      className="px-3 py-1.5 text-xs font-medium border border-[#E5E5E5] dark:border-[#2C323B] rounded-md text-[#0A0A0A] dark:text-[#F4F4F5] hover:border-[#111827] dark:hover:border-[#CBD5E1]"
                    >
                      Approve only
                    </button>
                    {ev.isPublished && (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => void moderateEvent(ev, { isPublished: false }, 'Unpublished')}
                        className="px-3 py-1.5 text-xs font-medium border border-[#E5E5E5] dark:border-[#2C323B] rounded-md text-[#B45309] dark:text-[#FBBF24]"
                      >
                        Unpublish
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void moderateEvent(ev, { approvalStatus: 'corrections_requested', isPublished: false }, 'Corrections requested')}
                      className="px-3 py-1.5 text-xs font-medium border border-[#E5E5E5] dark:border-[#2C323B] rounded-md text-[#B45309] dark:text-[#FBBF24]"
                    >
                      Request corrections
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void moderateEvent(ev, { approvalStatus: 'rejected', isPublished: false }, 'Rejected')}
                      className="px-3 py-1.5 text-xs font-medium border border-[#E5E5E5] dark:border-[#2C323B] rounded-md text-[#B91C1C] dark:text-[#F87171]"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void moderateEvent(ev, { eventStatus: 'Cancelled', isPublished: false }, 'Cancelled')}
                      className="px-3 py-1.5 text-xs font-medium border border-[#E5E5E5] dark:border-[#2C323B] rounded-md text-[#303030] dark:text-[#CBD5E1]"
                    >
                      Cancel event
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={async () => {
                        if (!firebaseAdminReady) return notify('Verify Google Admin account first.');
                        await deleteRecord('events', ev.id);
                        await onRefreshData();
                        notify('Event deleted.');
                      }}
                      className="ml-auto p-1.5 text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FAFAFA] dark:hover:bg-[#20242A] rounded"
                      aria-label="Delete event"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* HOSTELS / RESTAURANTS / SERVICES / RIDES / REVIEWS / USERS */}
      {activeTab === 'hostels' && (
        <ManagementTable
          title="Hostels"
          onAdd={() => onOpenSubmit('hostel')}
          rows={snapshot.hostels.map((h) => ({
            id: h.id,
            primary: h.name,
            meta: `${h.sector}${isParkRoadArea(h.sector, h.address) ? '' : ' (outside Park Road — excluded publicly)'} · ${formatCurrencyPKR(h.monthlyRent)}/mo · ${h.status}`,
            status: h.status,
            onApprove: () => saveHostel({ ...h, status: 'approved' }, h.id).then(onRefreshData),
            onSuspend: () => saveHostel({ ...h, status: 'suspended' }, h.id).then(onRefreshData),
            onDelete: () => deleteRecord('hostels', h.id).then(onRefreshData),
          }))}
          firebaseReady={firebaseAdminReady}
          notify={notify}
        />
      )}

      {activeTab === 'restaurants' && (
        <ManagementTable
          title="Restaurants"
          onAdd={() => onOpenSubmit('restaurant')}
          rows={snapshot.restaurants.map((r) => ({
            id: r.id,
            primary: r.name,
            meta: `${r.sector}${isParkRoadArea(r.sector, r.address) ? '' : ' (outside Park Road — excluded publicly)'} · ${r.cuisine} · ${r.priceRange} · ${r.status}`,
            status: r.status,
            onApprove: () => saveRestaurant({ ...r, status: 'approved' }, r.id).then(onRefreshData),
            onSuspend: () => saveRestaurant({ ...r, status: 'suspended' }, r.id).then(onRefreshData),
            onDelete: () => deleteRecord('restaurants', r.id).then(onRefreshData),
          }))}
          firebaseReady={firebaseAdminReady}
          notify={notify}
        />
      )}

      {activeTab === 'services' && (
        <ManagementTable
          title="Services"
          onAdd={() => onOpenSubmit('service')}
          rows={snapshot.services.map((s) => ({
            id: s.id,
            primary: s.name,
            meta: `${s.category} · ${s.sector}${isParkRoadArea(s.sector, s.address) ? '' : ' (outside Park Road — excluded publicly)'} · ${s.priceInfo} · ${s.status}`,
            status: s.status,
            onApprove: () => saveService({ ...s, status: 'approved' }, s.id).then(onRefreshData),
            onSuspend: () => saveService({ ...s, status: 'suspended' }, s.id).then(onRefreshData),
            onDelete: () => deleteRecord('services', s.id).then(onRefreshData),
          }))}
          firebaseReady={firebaseAdminReady}
          notify={notify}
        />
      )}

      {activeTab === 'rides' && (
        <ManagementTable
          title="Ride Shares"
          onAdd={() => onOpenSubmit('ride')}
          rows={snapshot.rides.map((r) => ({
            id: r.id,
            primary: `${r.origin} → ${r.destination}`,
            meta: `${r.type} · ${r.travelDate} · ${r.driverOrRiderName} · ${r.status}${isParkRoadArea(r.origin, r.destination) ? '' : ' (outside Park Road — excluded publicly)'}`,
            status: r.status,
            onDelete: () => deleteRecord('rides', r.id).then(onRefreshData),
          }))}
          firebaseReady={firebaseAdminReady}
          notify={notify}
        />
      )}

      {activeTab === 'reviews' && (
        <ManagementTable
          title="Reviews"
          rows={snapshot.reviews.map((rev) => {
            const contact = reviewContacts.find((c) => c.reviewId === rev.id);
            return {
              id: rev.id,
              primary: `${rev.targetName} (${rev.rating}/5)`,
              meta: `${rev.authorName}: ${rev.comment} · ${rev.status}`,
              privateNote: contact
                ? `Admin only · ${contact.contactType === 'email' ? 'Email' : 'Phone'}: ${contact.contactValue}`
                : undefined,
              status: rev.status,
              onApprove: () => saveReview({ ...rev, status: 'approved' }, rev.id).then(onRefreshData),
              onSuspend: () => saveReview({ ...rev, status: 'rejected' }, rev.id).then(onRefreshData),
              onDelete: () => deleteReviewWithContact(rev.id).then(onRefreshData),
            };
          })}
          firebaseReady={firebaseAdminReady}
          notify={notify}
        />
      )}

      {/* AI MANAGEMENT */}
      {activeTab === 'ai' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-4">
            <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-4">
              <h2 className="text-sm font-semibold text-[#0A0A0A] dark:text-[#F4F4F5] flex items-center gap-2 mb-3">
                <Bot className="w-4 h-4" /> Grok AI Guide Usage
              </h2>
              <div className="grid grid-cols-3 gap-3 tabular-nums">
                <div>
                  <p className="text-xl font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{aiStats?.totalQueries ?? 0}</p>
                  <p className="text-[11px] text-[#525252] dark:text-[#9CA3AF]">Total queries</p>
                </div>
                <div>
                  <p className="text-xl font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{aiStats?.userQueries ?? 0}</p>
                  <p className="text-[11px] text-[#525252] dark:text-[#9CA3AF]">User portal</p>
                </div>
                <div>
                  <p className="text-xl font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{aiStats?.adminQueries ?? 0}</p>
                  <p className="text-[11px] text-[#525252] dark:text-[#9CA3AF]">Admin copilot</p>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-[#E5E5E5] dark:border-[#2C323B]">
                <p className="text-xs font-medium text-[#0A0A0A] dark:text-[#F4F4F5] mb-1">Recent unanswered questions</p>
                {!aiStats || aiStats.unansweredQuestions.length === 0 ? (
                  <p className="text-xs text-[#525252] dark:text-[#9CA3AF]">None recorded in this session.</p>
                ) : (
                  <ul className="space-y-1 text-xs text-[#404040] dark:text-[#CBD5E1]">
                    {aiStats.unansweredQuestions.slice(0, 6).map((uq, i) => (
                      <li key={i}>{uq.question}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-4 space-y-3">
              <h2 className="text-sm font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">Platform Knowledge &amp; FAQs</h2>
              <div className="space-y-2 text-xs">
                {snapshot.settings.faqs.map((faq, idx) => (
                  <div key={idx} className="bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg p-2.5">
                    <p className="font-medium text-[#0A0A0A] dark:text-[#F4F4F5]">{faq.question}</p>
                    <p className="text-[#404040] dark:text-[#CBD5E1] mt-0.5">{faq.answer}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-2 pt-2 border-t border-[#E5E5E5] dark:border-[#2C323B]">
                <input value={faqQ} onChange={(e) => setFaqQ(e.target.value)} placeholder="New FAQ question..." className={COMPACT_INPUT_CLS} />
                <textarea rows={2} value={faqA} onChange={(e) => setFaqA(e.target.value)} placeholder="Verified answer for the AI..." className={COMPACT_INPUT_CLS} />
                <button
                  type="button"
                  onClick={async () => {
                    if (!firebaseAdminReady) return notify('Verify Google Admin account first.');
                    if (!faqQ.trim() || !faqA.trim()) return;
                    await updatePlatformSettings({
                      ...snapshot.settings,
                      faqs: [...snapshot.settings.faqs, { question: faqQ.trim(), answer: faqA.trim() }],
                    });
                    setFaqQ('');
                    setFaqA('');
                    await onRefreshData();
                    notify('FAQ saved to Firestore and immediately available to AI.');
                  }}
                  className="px-3 py-2 text-xs font-medium bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] rounded-lg"
                >
                  Add FAQ to Live Knowledge
                </button>
              </div>
            </div>
          </div>

          <AIAssistant
            mode="page"
            scope="admin"
            snapshot={snapshot}
            userId={null}
            conversations={conversations}
            onConversationsChange={onConversationsChange}
            onNavigate={onNavigate}
          />
        </div>
      )}

      {/* SETTINGS & ADS MANAGEMENT */}
      {activeTab === 'ads' && (
        <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-4 space-y-4 max-w-3xl">
          <div>
            <h2 className="text-base font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">Platform Settings &amp; AdSense</h2>
            <p className="text-xs text-[#525252] dark:text-[#9CA3AF] mt-1">
              Configure AdSense placements and internal notes. Disabled ad slots remain completely hidden.
            </p>
          </div>
          <div className="space-y-3">
            <div>
              <label htmlFor="ads-pub" className="block text-xs font-medium text-[#303030] dark:text-[#CBD5E1] mb-1">AdSense Publisher ID</label>
              <input
                id="ads-pub"
                placeholder="ca-pub-XXXXXXXXXXXXXXXX"
                value={pubIdDraft}
                onChange={(e) => setPubIdDraft(e.target.value)}
                className={`${INPUT_CLS} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="ads-ann" className="block text-xs font-medium text-[#303030] dark:text-[#CBD5E1] mb-1">Optional Internal Notice</label>
              <input
                id="ads-ann"
                value={announcementDraft}
                onChange={(e) => setAnnouncementDraft(e.target.value)}
                className={INPUT_CLS}
              />
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!firebaseAdminReady) return notify('Verify Google Admin account first.');
                await updatePlatformSettings({
                  ...snapshot.settings,
                  adsensePublisherId: pubIdDraft,
                  announcement: announcementDraft,
                });
                await onRefreshData();
                notify('Platform settings saved.');
              }}
              className="px-4 py-2 text-xs font-medium bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] rounded-lg"
            >
              Save settings
            </button>
          </div>
          <div className="divide-y divide-[#E5E5E5] dark:divide-[#2C323B] pt-2 border-t border-[#E5E5E5] dark:border-[#2C323B]">
            {snapshot.advertisements.map((ad) => (
              <div key={ad.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#0A0A0A] dark:text-[#F4F4F5]">{ad.label}</p>
                  <p className="text-xs text-[#525252] dark:text-[#9CA3AF]">{ad.location} · Format: {ad.format}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!firebaseAdminReady) return notify('Verify Google Admin account first.');
                    await updateAdPlacement({ ...ad, enabled: !ad.enabled });
                    await onRefreshData();
                    notify(`${ad.label} ${ad.enabled ? 'hidden' : 'enabled'}.`);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
                    ad.enabled
                      ? 'bg-[#111827] text-white border-[#111827] dark:bg-[#F4F4F5] dark:text-[#111315] dark:border-[#F4F4F5]'
                      : 'bg-white dark:bg-[#20242A] text-[#404040] dark:text-[#CBD5E1] border-[#E5E5E5] dark:border-[#2C323B]'
                  }`}
                >
                  {ad.enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BACKUPS */}
      {activeTab === 'backups' && (
        <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-4 space-y-4 max-w-2xl">
          <div>
            <h2 className="text-base font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">Backup &amp; Recovery Export</h2>
            <p className="text-xs text-[#525252] dark:text-[#9CA3AF] mt-1 leading-relaxed">
              Generate a checksummed snapshot archive of all collections via the backend server. Store exported backups in encrypted external storage alongside scheduled Cloud Firestore exports (see <code>BACKUP_AND_RECOVERY.md</code>).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void handleBackupExport('json')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] rounded-lg hover:bg-[#1F2937] dark:hover:bg-[#E5E7EB]"
            >
              <Download className="w-3.5 h-3.5" /> Export JSON Archive
            </button>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void handleBackupExport('csv')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#0A0A0A] dark:text-[#F4F4F5] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg hover:border-[#111827] dark:hover:border-[#CBD5E1]"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV Summary
            </button>
          </div>
          {(lastBackupMeta || snapshot.settings.lastBackupAt) && (
            <div className="bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg p-3 text-xs text-[#303030] dark:text-[#CBD5E1] space-y-1 tabular-nums">
              <p><strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">Last backup timestamp:</strong> {lastBackupMeta?.exportedAt || snapshot.settings.lastBackupAt}</p>
              {lastBackupMeta && (
                <>
                  <p><strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">File:</strong> {lastBackupMeta.filename}</p>
                  <p className="break-all"><strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">SHA-256:</strong> {lastBackupMeta.sha256}</p>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ManagementTable({
  title,
  onAdd,
  rows,
  firebaseReady,
  notify,
}: {
  title: string;
  onAdd?: () => void;
  rows: Array<{
    id: string;
    primary: string;
    meta: string;
    privateNote?: string;
    status: string;
    onApprove?: () => Promise<void>;
    onSuspend?: () => Promise<void>;
    onDelete: () => Promise<void>;
  }>;
  firebaseReady: boolean;
  notify: (msg: string) => void;
}) {
  return (
    <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{title} ({rows.length})</h2>
        {onAdd && (
          <button type="button" onClick={onAdd} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] rounded-lg">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        )}
      </div>
      <div className="divide-y divide-[#E5E5E5] dark:divide-[#2C323B]">
        {rows.map((row) => (
          <div key={row.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="font-medium text-[#0A0A0A] dark:text-[#F4F4F5] truncate">{row.primary}</p>
              <p className="text-[#525252] dark:text-[#9CA3AF] break-words tabular-nums">{row.meta}</p>
              {row.privateNote && (
                <p className="mt-1 inline-block text-[11px] font-medium text-[#111827] dark:text-[#E5E7EB] bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded px-2 py-0.5 break-all tabular-nums">
                  {row.privateNote}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {row.onApprove && row.status !== 'approved' && (
                <button
                  type="button"
                  onClick={() => {
                    if (!firebaseReady) return notify('Verify Google Admin account first.');
                    void row.onApprove!().then(() => notify('Approved.'));
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E5E5E5] dark:border-[#2C323B] rounded text-[#15803D] dark:text-[#4ADE80] hover:border-[#15803D] dark:hover:border-[#4ADE80]"
                >
                  <Check className="w-3 h-3" /> Approve
                </button>
              )}
              {row.onSuspend && row.status === 'approved' && (
                <button
                  type="button"
                  onClick={() => {
                    if (!firebaseReady) return notify('Verify Google Admin account first.');
                    void row.onSuspend!().then(() => notify('Status updated.'));
                  }}
                  className="px-2.5 py-1 border border-[#E5E5E5] dark:border-[#2C323B] rounded text-[#B45309] dark:text-[#FBBF24]"
                >
                  Suspend
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!firebaseReady) return notify('Verify Google Admin account first.');
                  void row.onDelete().then(() => notify('Record deleted.'));
                }}
                className="p-1.5 text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FAFAFA] dark:hover:bg-[#20242A] rounded"
                aria-label="Delete item"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
