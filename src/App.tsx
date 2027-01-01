/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bot,
  Building2,
  CalendarDays,
  Car,
  Home,
  Menu,
  Moon,
  Shield,
  Sun,
  Utensils,
  X,
} from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_AD_PLACEMENTS,
  DEFAULT_SETTINGS,
  DEMO_EVENTS,
  DEMO_HOSTELS,
  DEMO_RESTAURANTS,
  DEMO_REVIEWS,
  DEMO_RIDES,
  DEMO_SERVICES,
} from './data/demoSeed';
import { AIAssistant } from './components/AIAssistant';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PublicPages } from './components/PublicPages';
import { SubmissionModal, type SubmissionType } from './components/SubmissionForms';
import { useTheme } from './hooks/useTheme';
import { BOOTSTRAP_ADMIN_EMAIL, auth, signInWithGoogle, testConnection } from './lib/firebase';
import {
  fetchAdminAllData,
  fetchPublicCatalog,
  saveEvent,
  saveHostel,
  saveRestaurant,
  saveRide,
  saveService,
  submitReviewWithContact,
} from './lib/firestoreRepo';
import type {
  AppRoute,
  ConversationRecord,
  DataSnapshot,
  ReviewContact,
} from './shared/types';
import { isParkRoadArea } from './shared/validation';

// Lazy-load the Admin Portal so public visitors receive a leaner initial bundle.
const LazyAdminPortal = lazy(() =>
  import('./components/AdminPortal').then((m) => ({ default: m.AdminPortal }))
);

const NAV_ITEMS: Array<{ route: AppRoute; label: string }> = [
  { route: 'home', label: 'Home' },
  { route: 'hostels', label: 'Hostels' },
  { route: 'services', label: 'Services' },
  { route: 'restaurants', label: 'Restaurants' },
  { route: 'rides', label: 'Ride Share' },
  { route: 'events', label: 'Events' },
  { route: 'reviews', label: 'Reviews' },
];

const ROUTE_PATHS: Record<AppRoute, string> = {
  home: '/',
  hostels: '/hostels',
  services: '/services',
  restaurants: '/restaurants',
  rides: '/rides',
  events: '/events',
  reviews: '/reviews',
  assistant: '/assistant',
  admin: '/admin',
};

function parseRouteFromPath(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const match = (Object.entries(ROUTE_PATHS) as Array<[AppRoute, string]>).find(([, p]) => p === clean);
  return match ? match[0] : 'home';
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromPath(window.location.pathname));
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiInitialPrompt, setAiInitialPrompt] = useState<string | undefined>(undefined);
  const [submitType, setSubmitType] = useState<SubmissionType | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // Auth states
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);

  // Data states
  const [loading, setLoading] = useState(true);
  const [isUsingDemoFallback, setIsUsingDemoFallback] = useState(false);
  const [snapshot, setSnapshot] = useState<DataSnapshot>({
    hostels: DEMO_HOSTELS,
    restaurants: DEMO_RESTAURANTS,
    services: DEMO_SERVICES,
    rides: DEMO_RIDES,
    events: DEMO_EVENTS,
    reviews: DEMO_REVIEWS,
    advertisements: DEFAULT_AD_PLACEMENTS,
    settings: DEFAULT_SETTINGS,
  });
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [reviewContacts, setReviewContacts] = useState<ReviewContact[]>([]);

  const firebaseAdminReady = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
  );

  const navigate = useCallback((nextRoute: AppRoute, itemId?: string) => {
    setRoute(nextRoute);
    setSelectedItemId(itemId ?? null);
    setMobileMenuOpen(false);
    const path = ROUTE_PATHS[nextRoute] || '/';
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(parseRouteFromPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const titles: Record<AppRoute, string> = {
      home: 'Hostel City Islamabad – Park Road Student Living Directory',
      hostels: 'Park Road Hostels – Hostel City Islamabad',
      services: 'Hostel City Services – Park Road, Islamabad',
      restaurants: 'Park Road Restaurants – Hostel City Islamabad',
      rides: 'Ride Share – Hostel City Islamabad',
      events: 'Park Road Events – Hostel City Islamabad',
      reviews: 'Resident Reviews – Hostel City Islamabad',
      assistant: 'AI Guide – Hostel City Islamabad',
      admin: 'Admin Panel – Hostel City Islamabad',
    };
    document.title = titles[route];
    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (robotsMeta) {
      robotsMeta.setAttribute(
        'content',
        route === 'admin' ? 'noindex, nofollow' : 'index, follow'
      );
    }
  }, [route]);

  useEffect(() => {
    void testConnection();
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setConversations([]);
        setReviewContacts([]);
      }
    });
    return unsub;
  }, []);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      if (firebaseAdminReady && (route === 'admin' || adminUsername)) {
        const all = await fetchAdminAllData();
        if (all) {
          const empty =
            all.hostels.length === 0 &&
            all.restaurants.length === 0 &&
            all.services.length === 0 &&
            all.events.length === 0;
          setIsUsingDemoFallback(empty);
          setSnapshot({
            hostels: empty ? DEMO_HOSTELS : all.hostels,
            restaurants: empty ? DEMO_RESTAURANTS : all.restaurants,
            services: empty ? DEMO_SERVICES : all.services,
            rides: empty ? DEMO_RIDES : all.rides,
            events: empty ? DEMO_EVENTS : all.events,
            reviews: empty ? DEMO_REVIEWS : all.reviews,
            advertisements: all.advertisements.length > 0 ? all.advertisements : DEFAULT_AD_PLACEMENTS,
            settings: all.settings ?? DEFAULT_SETTINGS,
          });
          setConversations(all.conversations);
          setReviewContacts(all.reviewContacts);
        }
      } else {
        setReviewContacts([]);
        const pub = await fetchPublicCatalog();
        if (pub) {
          const empty =
            pub.hostels.length === 0 &&
            pub.restaurants.length === 0 &&
            pub.services.length === 0 &&
            pub.events.length === 0;
          setIsUsingDemoFallback(empty);
          setSnapshot({
            hostels: empty ? DEMO_HOSTELS : pub.hostels,
            restaurants: empty ? DEMO_RESTAURANTS : pub.restaurants,
            services: empty ? DEMO_SERVICES : pub.services,
            rides: empty ? DEMO_RIDES : pub.rides,
            events: empty ? DEMO_EVENTS : pub.events,
            reviews: empty ? DEMO_REVIEWS : pub.reviews,
            advertisements: pub.advertisements.length > 0 ? pub.advertisements : DEFAULT_AD_PLACEMENTS,
            settings: pub.settings ?? DEFAULT_SETTINGS,
          });
        }
      }
    } catch {
      setIsUsingDemoFallback(true);
    } finally {
      setLoading(false);
    }
  }, [adminUsername, firebaseAdminReady, firebaseUser, route]);

  useEffect(() => {
    if (!authReady) return;
    void refreshData();
  }, [authReady, refreshData]);

  const showNotice = (msg: string) => {
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(null), 4500);
  };

  const handleOpenSubmit = (type: SubmissionType) => {
    if (type === 'review') {
      setSubmitType('review');
      return;
    }
    if (!firebaseAdminReady || !firebaseUser) {
      navigate('admin');
      showNotice('Sign in to the Admin Panel and verify your Google admin account to manage listings.');
      return;
    }
    setSubmitType(type);
  };

  const handleAskAI = (prompt?: string) => {
    setAiInitialPrompt(prompt);
    setAiDrawerOpen(true);
  };

  const reviewTargets = useMemo(
    () => [
      ...snapshot.hostels
        .filter((h) => h.status === 'approved' && isParkRoadArea(h.sector, h.address))
        .map((h) => ({ type: 'hostel' as const, id: h.id, name: h.name })),
      ...snapshot.restaurants
        .filter((r) => r.status === 'approved' && isParkRoadArea(r.sector, r.address))
        .map((r) => ({ type: 'restaurant' as const, id: r.id, name: r.name })),
      ...snapshot.services
        .filter((s) => s.status === 'approved' && isParkRoadArea(s.sector, s.address))
        .map((s) => ({ type: 'service' as const, id: s.id, name: s.name })),
    ],
    [snapshot.hostels, snapshot.restaurants, snapshot.services]
  );

  const publicSafeSnapshot = useMemo<DataSnapshot>(
    () => ({
      hostels: snapshot.hostels.filter((h) => h.status === 'approved' && isParkRoadArea(h.sector, h.address)),
      restaurants: snapshot.restaurants.filter((r) => r.status === 'approved' && isParkRoadArea(r.sector, r.address)),
      services: snapshot.services.filter((s) => s.status === 'approved' && isParkRoadArea(s.sector, s.address)),
      rides: snapshot.rides.filter((r) => r.status !== 'removed' && isParkRoadArea(r.origin, r.destination)),
      events: snapshot.events.filter(
        (e) => e.approvalStatus === 'approved' && e.isPublished && isParkRoadArea(e.venue, e.address)
      ),
      reviews: snapshot.reviews
        .filter((r) => r.status === 'approved')
        .map(({ id, targetType, targetId, targetName, rating, comment, authorId, authorName, status, isDemo }) => ({
          id,
          targetType,
          targetId,
          targetName,
          rating,
          comment,
          authorId,
          authorName,
          status,
          isDemo,
        })),
      advertisements: snapshot.advertisements,
      settings: snapshot.settings,
    }),
    [snapshot]
  );

  return (
    <ErrorBoundary>
      <div className="min-h-screen w-full bg-[#FAFAFA] dark:bg-[#111315] text-[#0A0A0A] dark:text-[#F4F4F5] flex flex-col transition-colors duration-200">
        {/* Floating Sticky Title Bar */}
        <div className="sticky top-0 z-40 w-full px-3 sm:px-6 pt-2.5">
          <header className="w-full max-w-7xl mx-auto bg-white/95 dark:bg-[#181B1F]/95 backdrop-blur-sm border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.35)]">
            <div className="px-3.5 sm:px-5 h-13 flex items-center justify-between gap-3">
              {/* Brand Wordmark */}
              <button
                type="button"
                onClick={() => navigate('home')}
                className="flex items-center gap-2 text-sm sm:text-base font-bold tracking-tight text-[#0A0A0A] dark:text-[#F4F4F5] whitespace-nowrap shrink-0"
              >
                <span className="w-6 h-6 rounded bg-[#111827] dark:bg-[#F4F4F5] text-white dark:text-[#111315] flex items-center justify-center">
                  <Building2 className="w-3.5 h-3.5" />
                </span>
                <span>Hostel City</span>
              </button>

              {/* Primary Desktop Nav */}
              <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-4 text-[13px] font-medium text-[#404040] dark:text-[#CBD5E1]">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => navigate(item.route)}
                    className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                      route === item.route
                        ? 'text-[#0A0A0A] dark:text-[#F4F4F5] font-semibold border-[#111827] dark:border-[#F4F4F5]'
                        : 'border-transparent hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>

              {/* Right Controls: Theme toggle & Install (auto-hidden if installed) */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
                  className="inline-flex items-center justify-center w-8.5 h-8.5 rounded-lg border border-[#E5E5E5] dark:border-[#2C323B] text-[#303030] dark:text-[#E5E7EB] hover:border-[#111827] dark:hover:border-[#E5E7EB] transition-colors shrink-0"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
                <div className="empty:hidden">
                  <PWAInstallButton compact />
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  className="lg:hidden inline-flex items-center justify-center w-8.5 h-8.5 rounded-lg border border-[#E5E5E5] dark:border-[#2C323B] text-[#0A0A0A] dark:text-[#F4F4F5]"
                  aria-label="Toggle navigation menu"
                >
                  {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Mobile Drawer Menu */}
            {mobileMenuOpen && (
              <nav className="lg:hidden border-t border-[#E5E5E5] dark:border-[#2C323B] px-3 py-2.5 space-y-0.5 rounded-b-xl">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => navigate(item.route)}
                    className={`block w-full text-left px-3 py-2 rounded-lg text-sm font-medium ${
                      route === item.route
                        ? 'bg-[#FAFAFA] dark:bg-[#20242A] text-[#0A0A0A] dark:text-[#F4F4F5] font-semibold'
                        : 'text-[#404040] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>
            )}
          </header>
        </div>

        {/* Transient Action Toast (no persistent announcement strip) */}
        {bannerMsg && (
          <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 pt-2.5">
            <div role="status" className="bg-[#111827] dark:bg-[#20242A] text-white dark:text-[#F4F4F5] border border-transparent dark:border-[#2C323B] rounded-lg px-3.5 py-2 text-xs flex items-center justify-between gap-2">
              <span>{bannerMsg}</span>
              <button type="button" onClick={() => setBannerMsg(null)} aria-label="Dismiss message">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-3 sm:py-4 pb-4 lg:pb-6">
          {loading && route === 'home' ? (
            <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-6 text-sm text-[#525252] dark:text-[#9CA3AF]">
              Loading Park Road catalog...
            </div>
          ) : route === 'assistant' ? (
            <div className="max-w-4xl mx-auto">
              <AIAssistant
                mode="page"
                scope="user"
                snapshot={publicSafeSnapshot}
                userId={firebaseUser?.uid ?? null}
                conversations={conversations}
                onConversationsChange={setConversations}
                initialPrompt={aiInitialPrompt}
                onConsumeInitialPrompt={() => setAiInitialPrompt(undefined)}
                onNavigate={navigate}
              />
            </div>
          ) : route === 'admin' ? (
            <Suspense
              fallback={
                <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-6 text-sm text-[#525252] dark:text-[#9CA3AF]">
                  Loading Admin Panel...
                </div>
              }
            >
              <LazyAdminPortal
                snapshot={snapshot}
                reviewContacts={reviewContacts}
                conversations={conversations}
                onConversationsChange={setConversations}
                firebaseAdminReady={firebaseAdminReady}
                firebaseEmail={firebaseUser?.email ?? null}
                onGoogleSignIn={async () => {
                  await signInWithGoogle();
                  await refreshData();
                }}
                onRefreshData={refreshData}
                onOpenSubmit={handleOpenSubmit}
                onNavigate={navigate}
                adminUsername={adminUsername}
                onAdminSessionChange={setAdminUsername}
              />
            </Suspense>
          ) : (
            <PublicPages
              route={route}
              snapshot={publicSafeSnapshot}
              selectedItemId={selectedItemId}
              onClearSelectedItem={() => setSelectedItemId(null)}
              onNavigate={navigate}
              onAskAI={handleAskAI}
              onOpenSubmit={handleOpenSubmit}
              isUsingDemoFallback={isUsingDemoFallback}
              isAdmin={firebaseAdminReady}
            />
          )}
        </main>

        {/* Compact Single-Row Footer (Admin link lives here only) */}
        <footer className="bg-white dark:bg-[#181B1F] border-t border-[#E5E5E5] dark:border-[#2C323B] pb-13 lg:pb-0">
          <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 h-10 sm:h-11 flex items-center justify-between gap-3 text-xs text-[#525252] dark:text-[#9CA3AF]">
            <p className="font-semibold text-[#0A0A0A] dark:text-[#F4F4F5] whitespace-nowrap truncate">
              Hostel City Islamabad <span className="hidden sm:inline font-normal text-[#525252] dark:text-[#9CA3AF]">· Park Road student living</span>
            </p>
            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              <button type="button" onClick={() => navigate('hostels')} className="hidden sm:inline hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5]">Hostels</button>
              <button type="button" onClick={() => navigate('services')} className="hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5]">Services</button>
              <button type="button" onClick={() => navigate('rides')} className="hidden sm:inline hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5]">Ride Share</button>
              <button type="button" onClick={() => navigate('events')} className="hidden sm:inline hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5]">Events</button>
              <button type="button" onClick={() => navigate('reviews')} className="hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5]">Reviews</button>
              <button type="button" onClick={() => navigate('admin')} className="inline-flex items-center gap-1 hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5]">
                <Shield className="w-3 h-3" /> Admin
              </button>
            </div>
          </div>
        </footer>

        {/* Mobile Thumb-Zone Bottom Tab Bar */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#181B1F]/95 backdrop-blur-sm border-t border-[#E5E5E5] dark:border-[#2C323B] grid grid-cols-5 h-13 safe-pb"
        >
          {[
            { route: 'home' as AppRoute, label: 'Home', icon: Home },
            { route: 'hostels' as AppRoute, label: 'Hostels', icon: Building2 },
            { route: 'restaurants' as AppRoute, label: 'Food', icon: Utensils },
            { route: 'rides' as AppRoute, label: 'Rides', icon: Car },
            { route: 'events' as AppRoute, label: 'Events', icon: CalendarDays },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = route === tab.route;
            return (
              <button
                key={tab.route}
                type="button"
                onClick={() => navigate(tab.route)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                  active ? 'text-[#0A0A0A] dark:text-[#F4F4F5] font-semibold' : 'text-[#525252] dark:text-[#9CA3AF]'
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={active ? 2.25 : 1.75} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* SINGLE Floating AI Guide Button (positioned above footer & mobile bar to prevent overlap) */}
        {!aiDrawerOpen && route !== 'assistant' && route !== 'admin' && (
          <button
            type="button"
            onClick={() => handleAskAI()}
            aria-label="Open Hostel City AI Guide"
            className="fixed bottom-[102px] right-3 sm:bottom-[108px] lg:bottom-[56px] lg:right-6 z-40 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#111827] dark:bg-[#F4F4F5] text-white dark:text-[#111315] text-xs font-semibold shadow-lg hover:bg-[#1F2937] dark:hover:bg-white transition-colors"
          >
            <Bot className="w-4 h-4" />
            <span>AI Guide</span>
          </button>
        )}

        {/* Centralized Floating AI Assistant Drawer */}
        {aiDrawerOpen && (
          <AIAssistant
            mode="drawer"
            scope="user"
            snapshot={publicSafeSnapshot}
            userId={firebaseUser?.uid ?? null}
            conversations={conversations}
            onConversationsChange={setConversations}
            initialPrompt={aiInitialPrompt}
            onConsumeInitialPrompt={() => setAiInitialPrompt(undefined)}
            onNavigate={navigate}
            onClose={() => setAiDrawerOpen(false)}
          />
        )}

        {/* Submission Modal (guests can submit reviews without an account) */}
        {submitType && (submitType === 'review' || firebaseUser) && (
          <SubmissionModal
            type={submitType}
            isAdmin={firebaseAdminReady}
            userId={firebaseUser?.uid || 'guest'}
            userDisplayName={firebaseUser?.displayName || adminUsername || 'Resident'}
            targets={reviewTargets}
            onClose={() => setSubmitType(null)}
            onSubmitHostel={async (d) => {
              await saveHostel(d);
              await refreshData();
              showNotice(firebaseAdminReady ? 'Hostel added.' : 'Hostel submitted for admin approval.');
            }}
            onSubmitRestaurant={async (d) => {
              await saveRestaurant(d);
              await refreshData();
              showNotice(firebaseAdminReady ? 'Restaurant added.' : 'Restaurant submitted for admin approval.');
            }}
            onSubmitService={async (d) => {
              await saveService(d);
              await refreshData();
              showNotice(firebaseAdminReady ? 'Service added.' : 'Service submitted for admin approval.');
            }}
            onSubmitRide={async (d) => {
              await saveRide(d);
              await refreshData();
              showNotice('Ride share posted.');
            }}
            onSubmitEvent={async (d) => {
              await saveEvent(d);
              await refreshData();
              showNotice('Event submitted with status Pending Approval. It will remain hidden until an admin approves and publishes it.');
            }}
            onSubmitReview={async (d, contact) => {
              await submitReviewWithContact(d, contact);
              await refreshData();
              showNotice(
                firebaseAdminReady
                  ? 'Review published. Contact info saved for admins only.'
                  : 'Review submitted for admin approval. Your email/phone is visible only to admins.'
              );
            }}
          />
        )}

        <OfflineIndicator />
      </div>
    </ErrorBoundary>
  );
}
