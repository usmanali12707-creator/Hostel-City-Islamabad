import {
  Building2,
  CalendarDays,
  Car,
  ExternalLink,
  MapPin,
  Plus,
  Search,
  Star,
  Utensils,
  Wrench,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  EVENT_CATEGORIES,
  ISLAMABAD_SECTORS,
  SERVICE_CATEGORIES,
  type AppRoute,
  type DataSnapshot,
  type EventItem,
  type Hostel,
  type Restaurant,
} from '../shared/types';
import { formatCurrencyPKR, isParkRoadArea, isSafeHttpUrl } from '../shared/validation';
import { AdSlot } from './AdSlot';
import { CategoryMeta } from './ListingVisual';
import type { SubmissionType } from './SubmissionForms';

interface PublicPagesProps {
  route: AppRoute;
  snapshot: DataSnapshot;
  selectedItemId?: string | null;
  onClearSelectedItem: () => void;
  onNavigate: (route: AppRoute, itemId?: string) => void;
  onAskAI?: (prompt?: string) => void;
  onOpenSubmit: (type: SubmissionType) => void;
  isUsingDemoFallback: boolean;
  isAdmin: boolean;
}

const INPUT_CLS =
  'border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg px-3 py-2 text-xs text-[#0A0A0A] dark:text-[#F4F4F5] placeholder:text-[#737373] dark:placeholder:text-[#9CA3AF] bg-[#FAFAFA] dark:bg-[#20242A] focus:bg-white dark:focus:bg-[#181B1F] focus:border-[#111827] dark:focus:border-[#CBD5E1] outline-none transition-colors';

const SELECT_CLS =
  'border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg px-3 py-2 text-xs text-[#0A0A0A] dark:text-[#F4F4F5] bg-white dark:bg-[#20242A] focus:border-[#111827] dark:focus:border-[#CBD5E1] outline-none transition-colors';

export function PublicPages({
  route,
  snapshot,
  selectedItemId,
  onClearSelectedItem,
  onNavigate,
  onOpenSubmit,
  isAdmin,
}: PublicPagesProps) {
  // Search & filter state
  const [queryText, setQueryText] = useState('');
  const [sectorFilter, setSectorFilter] = useState('All');
  const [maxRent, setMaxRent] = useState<string>('');
  const [messOnly, setMessOnly] = useState(false);
  const [roomFilter, setRoomFilter] = useState('All');
  const [cuisineFilter, setCuisineFilter] = useState('All');
  const [priceRangeFilter, setPriceRangeFilter] = useState('All');
  const [serviceCatFilter, setServiceCatFilter] = useState('All');
  const [rideTypeFilter, setRideTypeFilter] = useState<'all' | 'offer' | 'request'>('all');
  const [eventCatFilter, setEventCatFilter] = useState('All');
  const [reviewTypeFilter, setReviewTypeFilter] = useState<'all' | 'hostel' | 'restaurant' | 'service'>('all');

  const inFeedAd = snapshot.advertisements.find((a) => a.format === 'in-feed');
  const sidebarAd = snapshot.advertisements.find((a) => a.format === 'sidebar');
  const pubId = snapshot.settings.adsensePublisherId;

  const q = queryText.trim().toLowerCase();

  const approvedHostels = useMemo(
    () => snapshot.hostels.filter((h) => h.status === 'approved' && isParkRoadArea(h.sector, h.address)),
    [snapshot.hostels]
  );
  const approvedRestaurants = useMemo(
    () => snapshot.restaurants.filter((r) => r.status === 'approved' && isParkRoadArea(r.sector, r.address)),
    [snapshot.restaurants]
  );
  const approvedServices = useMemo(
    () => snapshot.services.filter((s) => s.status === 'approved' && isParkRoadArea(s.sector, s.address)),
    [snapshot.services]
  );
  const activeRides = useMemo(
    () => snapshot.rides.filter((r) => r.status !== 'removed' && isParkRoadArea(r.origin, r.destination)),
    [snapshot.rides]
  );
  // STRICT: Public event discovery displays ONLY approved, published, Park Road events.
  const publishedEvents = useMemo(
    () =>
      snapshot.events.filter(
        (e) => e.approvalStatus === 'approved' && e.isPublished === true && isParkRoadArea(e.venue, e.address)
      ),
    [snapshot.events]
  );
  const approvedReviews = useMemo(
    () => snapshot.reviews.filter((r) => r.status === 'approved'),
    [snapshot.reviews]
  );

  const filteredHostels = approvedHostels.filter((h) => {
    if (q && !`${h.name} ${h.sector} ${h.address} ${h.facilities.join(' ')}`.toLowerCase().includes(q)) return false;
    if (sectorFilter !== 'All' && h.sector !== sectorFilter) return false;
    if (maxRent && h.monthlyRent > Number(maxRent)) return false;
    if (messOnly && !h.messAvailable) return false;
    if (roomFilter !== 'All' && !h.roomTypes.some((rt) => rt.toLowerCase().includes(roomFilter.toLowerCase()))) return false;
    return true;
  });

  const filteredRestaurants = approvedRestaurants.filter((r) => {
    if (q && !`${r.name} ${r.sector} ${r.cuisine} ${r.menuHighlights.join(' ')}`.toLowerCase().includes(q)) return false;
    if (sectorFilter !== 'All' && r.sector !== sectorFilter) return false;
    if (cuisineFilter !== 'All' && r.cuisine !== cuisineFilter) return false;
    if (priceRangeFilter !== 'All' && r.priceRange !== priceRangeFilter) return false;
    return true;
  });

  const filteredServices = approvedServices.filter((s) => {
    if (q && !`${s.name} ${s.category} ${s.sector} ${s.description}`.toLowerCase().includes(q)) return false;
    if (serviceCatFilter !== 'All' && s.category !== serviceCatFilter) return false;
    return true;
  });

  const filteredRides = activeRides.filter((r) => {
    if (rideTypeFilter !== 'all' && r.type !== rideTypeFilter) return false;
    if (q && !`${r.origin} ${r.destination} ${r.notes} ${r.driverOrRiderName}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const filteredEvents = publishedEvents.filter((e) => {
    if (eventCatFilter !== 'All' && e.category !== eventCatFilter) return false;
    if (q && !`${e.title} ${e.venue} ${e.address} ${e.organizer} ${e.category}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const filteredReviews = approvedReviews.filter((r) => {
    if (reviewTypeFilter !== 'all' && r.targetType !== reviewTypeFilter) return false;
    if (q && !`${r.targetName} ${r.comment} ${r.authorName}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const cuisines = Array.from(new Set(approvedRestaurants.map((r) => r.cuisine)));

  // Active detail selection
  const selectedHostel: Hostel | undefined =
    route === 'hostels' && selectedItemId ? approvedHostels.find((h) => h.id === selectedItemId) : undefined;
  const selectedRestaurant: Restaurant | undefined =
    route === 'restaurants' && selectedItemId ? approvedRestaurants.find((r) => r.id === selectedItemId) : undefined;
  const selectedEvent: EventItem | undefined =
    route === 'events' && selectedItemId ? publishedEvents.find((e) => e.id === selectedItemId) : undefined;

  if (route === 'home') {
    return (
      <div className="space-y-3 sm:space-y-4">
        {/* Compact Hero + Single Search Bar */}
        <section className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-4 sm:p-5">
          <div className="max-w-2xl">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0A0A0A] dark:text-[#F4F4F5] leading-snug [text-wrap:balance]">
              Hostels, services, food, rides, and events in one place.
            </h1>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onNavigate('hostels');
            }}
            className="mt-3 flex flex-col sm:flex-row gap-2 max-w-xl"
          >
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#525252] dark:text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Search..."
                aria-label="Search hostels"
                className="w-full pl-9 pr-3 py-2 text-sm text-[#0A0A0A] dark:text-[#F4F4F5] placeholder:text-[#737373] dark:placeholder:text-[#9CA3AF] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg bg-[#FAFAFA] dark:bg-[#20242A] focus:bg-white dark:focus:bg-[#181B1F] focus:border-[#111827] dark:focus:border-[#CBD5E1] outline-none transition-colors"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] rounded-lg hover:bg-[#1F2937] dark:hover:bg-[#E5E7EB] transition-colors whitespace-nowrap"
            >
              Find hostels
            </button>
          </form>

          {/* Compact stats strip */}
          <div className="mt-4 sm:mt-4 sm:pt-3.5 sm:border-t sm:border-[#E5E5E5] dark:sm:border-[#2C323B] grid grid-cols-3 sm:grid-cols-5 gap-y-3 gap-x-2.5 sm:gap-3">
            {[
              { label: 'Hostels', count: approvedHostels.length, route: 'hostels' as AppRoute },
              { label: 'Services', count: approvedServices.length, route: 'services' as AppRoute },
              { label: 'Restaurants', count: approvedRestaurants.length, route: 'restaurants' as AppRoute },
              { label: 'Active rides', count: activeRides.length, route: 'rides' as AppRoute },
              { label: 'Events', count: publishedEvents.length, route: 'events' as AppRoute },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigate(item.route)}
                className="text-left group"
              >
                <p className="text-lg font-semibold text-[#0A0A0A] dark:text-[#F4F4F5] tabular-nums group-hover:underline">
                  {item.count}
                </p>
                <p className="text-xs text-[#525252] dark:text-[#9CA3AF]">{item.label}</p>
              </button>
            ))}
          </div>
        </section>

        {/* 5 Compact Feature Cards (strictly matching attached homepage reference) */}
        <section aria-label="Core sections">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {[
              { title: 'Hostels', desc: 'Rents, rooms & mess', icon: Building2, target: 'hostels' as AppRoute },
              { title: 'Services', desc: 'Laundry, print & utilities', icon: Wrench, target: 'services' as AppRoute },
              { title: 'Restaurants', desc: 'Student meals on Park Road', icon: Utensils, target: 'restaurants' as AppRoute },
              { title: 'Ride Share', desc: 'Shared Park Road rides', icon: Car, target: 'rides' as AppRoute },
              { title: 'Events', desc: 'Approved local events', icon: CalendarDays, target: 'events' as AppRoute },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => onNavigate(card.target)}
                  className="text-left bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-3 sm:p-3.5 hover:border-[#111827] dark:hover:border-[#CBD5E1] transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-[#111827] dark:text-[#F4F4F5] shrink-0" strokeWidth={1.8} />
                    <h2 className="text-sm font-semibold text-[#0A0A0A] dark:text-[#F4F4F5] truncate">{card.title}</h2>
                  </div>
                  <p className="mt-1 text-xs text-[#525252] dark:text-[#9CA3AF] leading-snug">{card.desc}</p>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // --- Shared Directory Header Helper (shows submit button only when allowed) ---
  const renderSectionHeader = (
    title: string,
    subtitle: string,
    submitType?: SubmissionType,
    submitLabel?: string
  ) => (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
      <div>
        <h1 className="text-xl font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{title}</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-[#525252] dark:text-[#9CA3AF]">{subtitle}</p>
      </div>
      {submitType && submitLabel && (
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenSubmit(submitType)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] rounded-lg hover:bg-[#1F2937] dark:hover:bg-[#E5E7EB] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            {submitLabel}
          </button>
        </div>
      )}
    </div>
  );

  // --- HOSTELS PAGE ---
  if (route === 'hostels') {
    return (
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_250px] gap-4">
        <div className="min-w-0">
          {renderSectionHeader(
            'Park Road Hostels',
            'Verified hostels strictly within Hostel City (Park Road). Filter by block, rent, room type, and mess.',
            isAdmin ? 'hostel' : undefined,
            isAdmin ? 'Add Hostel' : undefined
          )}

          <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search hostel or facility..."
              className={INPUT_CLS}
            />
            <select value={sectorFilter} onChange={(e) => setSectorFilter(e.target.value)} className={SELECT_CLS}>
              <option value="All">All sectors</option>
              {ISLAMABAD_SECTORS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input
              type="number"
              min={0}
              value={maxRent}
              onChange={(e) => setMaxRent(e.target.value)}
              placeholder="Max rent (PKR)"
              className={`${INPUT_CLS} tabular-nums`}
            />
            <select value={roomFilter} onChange={(e) => setRoomFilter(e.target.value)} className={SELECT_CLS}>
              <option value="All">Any room type</option>
              <option value="Single">Single</option>
              <option value="Double">Double</option>
              <option value="Triple">Triple</option>
              <option value="Quad">Quad</option>
            </select>
            <label className="inline-flex items-center gap-2 text-xs text-[#303030] dark:text-[#CBD5E1] px-1">
              <input
                type="checkbox"
                checked={messOnly}
                onChange={(e) => setMessOnly(e.target.checked)}
                className="accent-[#111827] dark:accent-[#F4F4F5]"
              />
              Mess available only
            </label>
          </div>

          {filteredHostels.length === 0 ? (
            <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-6 text-center">
              <p className="text-sm font-medium text-[#0A0A0A] dark:text-[#F4F4F5]">No hostels match your current filters.</p>
              <button
                type="button"
                onClick={() => { setQueryText(''); setSectorFilter('All'); setMaxRent(''); setMessOnly(false); setRoomFilter('All'); }}
                className="mt-3 px-3.5 py-2 text-xs font-medium text-[#0A0A0A] dark:text-[#F4F4F5] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg hover:border-[#111827] dark:hover:border-[#CBD5E1]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredHostels.map((h) => (
                <article
                  key={h.id}
                  className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-4 flex flex-col justify-between hover:border-[#111827] dark:hover:border-[#CBD5E1] transition-colors"
                >
                  <div>
                    <CategoryMeta
                      type="hostel"
                      text={`${h.sector} · ${h.genderType} · ${h.messAvailable ? 'Mess available' : 'No mess'} · ${h.availableBeds} beds open`}
                    />
                    <h2 className="mt-1.5 text-base font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{h.name}</h2>
                    <p className="mt-1 text-xs text-[#404040] dark:text-[#CBD5E1]">{h.address}</p>
                    <p className="mt-2 text-xs text-[#525252] dark:text-[#9CA3AF]">Rooms: {h.roomTypes.join(', ')}</p>
                    <p className="mt-0.5 text-xs text-[#525252] dark:text-[#9CA3AF]">Facilities: {h.facilities.join(', ')}</p>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-[#E5E5E5] dark:border-[#2C323B] flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0A0A0A] dark:text-[#F4F4F5] tabular-nums">
                      {formatCurrencyPKR(h.monthlyRent)} / month
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('hostels', h.id)}
                      className="text-xs font-medium text-[#111827] dark:text-[#F4F4F5] hover:underline"
                    >
                      View details
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="mt-4">
            <AdSlot placement={inFeedAd} publisherId={pubId} variant="in-feed" />
          </div>
        </div>

        <div className="hidden xl:block">
          <div className="sticky top-16 space-y-3">
            <AdSlot placement={sidebarAd} publisherId={pubId} variant="sidebar" />
          </div>
        </div>

        {selectedHostel && (
          <DetailDrawer title={selectedHostel.name} subtitle={`${selectedHostel.sector} · ${selectedHostel.genderType}`} onClose={onClearSelectedItem}>
            <div className="space-y-4 text-sm text-[#303030] dark:text-[#CBD5E1]">
              <div className="grid grid-cols-2 gap-3 bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg p-3 tabular-nums">
                <div>
                  <p className="text-[11px] text-[#525252] dark:text-[#9CA3AF]">Monthly rent</p>
                  <p className="font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{formatCurrencyPKR(selectedHostel.monthlyRent)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#525252] dark:text-[#9CA3AF]">Available beds</p>
                  <p className="font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{selectedHostel.availableBeds}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#525252] dark:text-[#9CA3AF]">Mess facility</p>
                  <p className="font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{selectedHostel.messAvailable ? 'Available' : 'Not included'}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#525252] dark:text-[#9CA3AF]">Room types</p>
                  <p className="font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{selectedHostel.roomTypes.join(', ')}</p>
                </div>
              </div>
              <p className="leading-relaxed text-xs sm:text-sm">{selectedHostel.description}</p>
              <div>
                <p className="text-xs font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">Facilities</p>
                <p className="text-xs text-[#404040] dark:text-[#CBD5E1] mt-1">{selectedHostel.facilities.join(' · ')}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">Address &amp; directions</p>
                <p className="text-xs text-[#404040] dark:text-[#CBD5E1] mt-1 flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {selectedHostel.address}
                </p>
                {isSafeHttpUrl(selectedHostel.mapsUrl) && (
                  <a
                    href={selectedHostel.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#111827] dark:text-[#F4F4F5] underline"
                  >
                    Open directions in Google Maps <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">Contact</p>
                <p className="text-xs text-[#404040] dark:text-[#CBD5E1] mt-1 tabular-nums">{selectedHostel.contact}</p>
              </div>
            </div>
          </DetailDrawer>
        )}
      </div>
    );
  }

  // --- SERVICES PAGE ---
  if (route === 'services') {
    return (
      <div>
        {renderSectionHeader(
          'Hostel City Services',
          'Laundry, cleaning, internet, repairs, and printing exclusively inside Hostel City (Park Road).',
          isAdmin ? 'service' : undefined,
          isAdmin ? 'Add Service' : undefined
        )}
        <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input type="search" value={queryText} onChange={(e) => setQueryText(e.target.value)} placeholder="Search Hostel City services..." className={INPUT_CLS} />
          <select value={serviceCatFilter} onChange={(e) => setServiceCatFilter(e.target.value)} className={SELECT_CLS}>
            <option value="All">All categories</option>
            {SERVICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {filteredServices.length === 0 ? (
          <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-6 text-center">
            <p className="text-sm font-medium text-[#0A0A0A] dark:text-[#F4F4F5]">No Hostel City services match your filter.</p>
            <p className="mt-1 text-xs text-[#525252] dark:text-[#9CA3AF]">Services outside Hostel City (Park Road) are excluded.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredServices.map((s) => (
              <article key={s.id} className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-3.5 flex flex-col justify-between">
                <div>
                  <CategoryMeta type="service" text={`${s.category} · ${s.sector}`} />
                  <h2 className="mt-1.5 text-base font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{s.name}</h2>
                  <p className="mt-1.5 text-xs text-[#404040] dark:text-[#CBD5E1] leading-relaxed">{s.description}</p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-[#E5E5E5] dark:border-[#2C323B] text-xs space-y-0.5 tabular-nums">
                  <p className="font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{s.priceInfo}</p>
                  <p className="text-[#525252] dark:text-[#9CA3AF]">{s.address}</p>
                  <p className="text-[#303030] dark:text-[#CBD5E1]">Contact: {s.contact}</p>
                </div>
              </article>
            ))}
          </div>
        )}
        <div className="mt-4">
          <AdSlot placement={inFeedAd} publisherId={pubId} variant="in-feed" />
        </div>
      </div>
    );
  }

  // --- RESTAURANTS PAGE ---
  if (route === 'restaurants') {
    return (
      <div>
        {renderSectionHeader(
          'Park Road Restaurants',
          'Affordable student eateries and cafes inside the Hostel City (Park Road) area.',
          isAdmin ? 'restaurant' : undefined,
          isAdmin ? 'Add Restaurant' : undefined
        )}
        <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input type="search" value={queryText} onChange={(e) => setQueryText(e.target.value)} placeholder="Search restaurants or dishes..." className={INPUT_CLS} />
          <select value={sectorFilter} onChange={(e) => setSectorFilter(e.target.value)} className={SELECT_CLS}>
            <option value="All">All Park Road areas</option>
            {ISLAMABAD_SECTORS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={cuisineFilter} onChange={(e) => setCuisineFilter(e.target.value)} className={SELECT_CLS}>
            <option value="All">All cuisines</option>
            {cuisines.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={priceRangeFilter} onChange={(e) => setPriceRangeFilter(e.target.value)} className={SELECT_CLS}>
            <option value="All">Any price range</option>
            <option value="Budget">Budget</option>
            <option value="Moderate">Moderate</option>
            <option value="Premium">Premium</option>
          </select>
        </div>

        {filteredRestaurants.length === 0 ? (
          <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-6 text-center">
            <p className="text-sm font-medium text-[#0A0A0A] dark:text-[#F4F4F5]">No Park Road restaurants match your filter.</p>
            <p className="mt-1 text-xs text-[#525252] dark:text-[#9CA3AF]">Only listings inside Hostel City (Park Road) are shown.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredRestaurants.map((r) => (
              <article key={r.id} className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-3.5 flex flex-col justify-between hover:border-[#111827] dark:hover:border-[#CBD5E1] transition-colors">
                <div>
                  <CategoryMeta type="restaurant" text={`${r.sector} · ${r.cuisine} · ${r.priceRange} · Avg ${formatCurrencyPKR(r.averageMealCost)}`} />
                  <h2 className="mt-1.5 text-base font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{r.name}</h2>
                  <p className="mt-1 text-xs text-[#404040] dark:text-[#CBD5E1]">{r.address}</p>
                  <p className="mt-1.5 text-xs text-[#525252] dark:text-[#9CA3AF]">Menu: {r.menuHighlights.join(', ')}</p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-[#E5E5E5] dark:border-[#2C323B] flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-medium text-[#0A0A0A] dark:text-[#F4F4F5] tabular-nums">
                    <Star className="w-3.5 h-3.5" /> {r.ratingAvg > 0 ? r.ratingAvg.toFixed(1) : 'New'}
                  </span>
                  <button type="button" onClick={() => onNavigate('restaurants', r.id)} className="font-medium text-[#111827] dark:text-[#F4F4F5] hover:underline">
                    Details &amp; map
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {selectedRestaurant && (
          <DetailDrawer title={selectedRestaurant.name} subtitle={`${selectedRestaurant.cuisine} · ${selectedRestaurant.sector}`} onClose={onClearSelectedItem}>
            <div className="space-y-4 text-xs text-[#303030] dark:text-[#CBD5E1]">
              <p className="text-sm leading-relaxed">{selectedRestaurant.description}</p>
              <div className="bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg p-3 space-y-1 tabular-nums">
                <p><strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">Price tier:</strong> {selectedRestaurant.priceRange} (Avg {formatCurrencyPKR(selectedRestaurant.averageMealCost)})</p>
                <p><strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">Menu highlights:</strong> {selectedRestaurant.menuHighlights.join(', ')}</p>
                <p><strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">Contact:</strong> {selectedRestaurant.contact}</p>
                <p><strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">Address:</strong> {selectedRestaurant.address}</p>
              </div>
              {isSafeHttpUrl(selectedRestaurant.mapsUrl) && (
                <a href={selectedRestaurant.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-[#111827] dark:text-[#F4F4F5] underline">
                  Open directions in Google Maps <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </DetailDrawer>
        )}
      </div>
    );
  }

  // --- RIDE SHARE PAGE (Reversed to Peer-to-Peer Park Road Ride Board) ---
  if (route === 'rides') {
    return (
      <div>
        {renderSectionHeader(
          'Student Ride Share',
          'Shared commutes around Hostel City (Park Road). No online payments processed.',
          isAdmin ? 'ride' : undefined,
          isAdmin ? 'Post Ride' : undefined
        )}

        <div className="bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl px-4 py-2.5 mb-3 text-xs text-[#303030] dark:text-[#CBD5E1]">
          <strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">Safety checklist:</strong> Verify student identity before meeting, agree on expected fuel contribution up front, pick well-lit public stops, and share trip details with a friend.
        </div>

        <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-3.5 mb-4 flex flex-col sm:flex-row gap-2.5">
          <input type="search" value={queryText} onChange={(e) => setQueryText(e.target.value)} placeholder="Search Park Road route (e.g., Block A, Gate 1, Phase 2)..." className={`flex-1 ${INPUT_CLS}`} />
          <div className="flex items-center gap-1 p-1 bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg shrink-0">
            {(['all', 'offer', 'request'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRideTypeFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  rideTypeFilter === tab
                    ? 'bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315]'
                    : 'text-[#404040] dark:text-[#CBD5E1] hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5]'
                }`}
              >
                {tab === 'all' ? 'All rides' : tab === 'offer' ? 'Offers' : 'Requests'}
              </button>
            ))}
          </div>
        </div>

        {filteredRides.length === 0 ? (
          <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-6 text-center">
            <p className="text-sm font-medium text-[#0A0A0A] dark:text-[#F4F4F5]">No Park Road rides match your filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredRides.map((r) => (
              <article key={r.id} className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-3.5 flex flex-col justify-between">
                <div>
                  <CategoryMeta
                    type="ride"
                    text={`${r.type === 'offer' ? 'Ride offer' : 'Ride request'} · ${r.travelDate} at ${r.travelTime} · ${r.status}`}
                  />
                  <h2 className="mt-1.5 text-base font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{r.origin} → {r.destination}</h2>
                  <p className="mt-1.5 text-xs text-[#404040] dark:text-[#CBD5E1] leading-relaxed">{r.notes || 'Contact directly to coordinate pickup.'}</p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-[#E5E5E5] dark:border-[#2C323B] flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{formatCurrencyPKR(r.contribution)} · {r.seats} seat{r.seats > 1 ? 's' : ''}</span>
                  <span className="text-[#303030] dark:text-[#CBD5E1]">{r.driverOrRiderName} · {r.contact}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  // --- EVENTS PAGE (Strictly Approved, Published, Park Road Only) ---
  if (route === 'events') {
    return (
      <div>
        {renderSectionHeader(
          'Park Road Events',
          'Seminars, hackathons, and student meetups in Hostel City (Park Road) approved by admins.',
          isAdmin ? 'event' : undefined,
          isAdmin ? 'Add Event' : undefined
        )}

        <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input type="search" value={queryText} onChange={(e) => setQueryText(e.target.value)} placeholder="Search event name, venue, or location..." className={`sm:col-span-2 ${INPUT_CLS}`} />
          <select value={eventCatFilter} onChange={(e) => setEventCatFilter(e.target.value)} className={SELECT_CLS}>
            <option value="All">All event categories</option>
            {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-6 text-center">
            <p className="text-sm font-medium text-[#0A0A0A] dark:text-[#F4F4F5]">No published events match your filter.</p>
            <p className="mt-1 text-xs text-[#525252] dark:text-[#9CA3AF]">Pending submissions remain hidden until an administrator approves and publishes them.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredEvents.map((ev) => (
              <article key={ev.id} className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-3.5 flex flex-col justify-between hover:border-[#111827] dark:hover:border-[#CBD5E1] transition-colors">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <CategoryMeta type="event" text={ev.category} />
                    <span
                      className={`text-[11px] font-medium shrink-0 ${
                        ev.eventStatus === 'Cancelled'
                          ? 'text-[#B91C1C] dark:text-[#F87171]'
                          : 'text-[#15803D] dark:text-[#4ADE80]'
                      }`}
                    >
                      {ev.eventStatus}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#525252] dark:text-[#9CA3AF] tabular-nums">
                    {ev.eventDate} · {ev.startTime}–{ev.endTime}
                  </p>
                  <h2 className="mt-1 text-base font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{ev.title}</h2>
                  <p className="mt-1 text-xs text-[#404040] dark:text-[#CBD5E1]">{ev.venue} — {ev.organizer}</p>
                  <p className="mt-1.5 text-xs text-[#525252] dark:text-[#9CA3AF] line-clamp-2">{ev.description}</p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-[#E5E5E5] dark:border-[#2C323B] flex items-center justify-between text-xs tabular-nums">
                  <span className="font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">
                    {ev.entryFeeType === 'Free' ? 'Free entry' : formatCurrencyPKR(ev.entryFeeAmount)}
                  </span>
                  <button type="button" onClick={() => onNavigate('events', ev.id)} className="font-medium text-[#111827] dark:text-[#F4F4F5] hover:underline">
                    Event details
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {selectedEvent && (
          <DetailDrawer title={selectedEvent.title} subtitle={`${selectedEvent.category} · ${selectedEvent.eventStatus}`} onClose={onClearSelectedItem}>
            <div className="space-y-4 text-xs text-[#303030] dark:text-[#CBD5E1]">
              <p className="text-sm leading-relaxed">{selectedEvent.description}</p>
              <div className="bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg p-3 space-y-1.5 tabular-nums">
                <p><strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">Organizer:</strong> {selectedEvent.organizer}</p>
                <p><strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">Date &amp; time:</strong> {selectedEvent.eventDate}, {selectedEvent.startTime} – {selectedEvent.endTime}</p>
                <p><strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">Entry fee:</strong> {selectedEvent.entryFeeType === 'Free' ? 'Free' : formatCurrencyPKR(selectedEvent.entryFeeAmount)}</p>
                <p><strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">Venue:</strong> {selectedEvent.venue}</p>
                <p><strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">Address:</strong> {selectedEvent.address}</p>
                <p><strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">Registration contact:</strong> {selectedEvent.registrationContact}</p>
              </div>
              <div className="flex flex-col gap-2">
                {isSafeHttpUrl(selectedEvent.mapsUrl) && (
                  <a href={selectedEvent.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-[#111827] dark:text-[#F4F4F5] underline">
                    Open venue directions in Google Maps <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {selectedEvent.registrationUrl && isSafeHttpUrl(selectedEvent.registrationUrl) && (
                  <a
                    href={selectedEvent.registrationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] rounded-lg font-medium hover:bg-[#1F2937] dark:hover:bg-[#E5E7EB]"
                  >
                    Registration link <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </DetailDrawer>
        )}
      </div>
    );
  }

  // --- REVIEWS PAGE ---
  return (
    <div>
      {renderSectionHeader(
        'Community Reviews',
        'Verified resident feedback for Park Road hostels, restaurants, and services.',
        'review',
        'Write a Review'
      )}
      <div className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-3.5 mb-4 flex flex-col sm:flex-row gap-2.5">
        <input type="search" value={queryText} onChange={(e) => setQueryText(e.target.value)} placeholder="Search reviews..." className={`flex-1 ${INPUT_CLS}`} />
        <div className="flex items-center gap-1 p-1 bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg shrink-0 overflow-x-auto no-scrollbar">
          {(['all', 'hostel', 'restaurant', 'service'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setReviewTypeFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize whitespace-nowrap ${
                reviewTypeFilter === tab
                  ? 'bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315]'
                  : 'text-[#404040] dark:text-[#CBD5E1]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredReviews.map((rev) => (
          <article key={rev.id} className="bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-3.5">
            <p className="text-xs text-[#525252] dark:text-[#9CA3AF] tabular-nums capitalize">
              {rev.targetType} · {rev.rating}/5 stars · {rev.authorName}
            </p>
            <h2 className="mt-1 text-sm font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">{rev.targetName}</h2>
            <p className="mt-1.5 text-xs text-[#303030] dark:text-[#CBD5E1] leading-relaxed">{rev.comment}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

function DetailDrawer({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 dark:bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-white dark:bg-[#181B1F] border-l border-[#E5E5E5] dark:border-[#2C323B] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-4 py-3.5 border-b border-[#E5E5E5] dark:border-[#2C323B]">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#0A0A0A] dark:text-[#F4F4F5] truncate">{title}</h2>
            <p className="text-xs text-[#525252] dark:text-[#9CA3AF] mt-0.5">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#525252] dark:text-[#9CA3AF] hover:bg-[#FAFAFA] dark:hover:bg-[#20242A] hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5]"
            aria-label="Close detail view"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto themed-scroll flex-1">{children}</div>
      </div>
    </div>
  );
}
