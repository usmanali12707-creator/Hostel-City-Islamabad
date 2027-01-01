import type {
  AdPlacement,
  EventItem,
  Hostel,
  PlatformSettings,
  Restaurant,
  ReviewItem,
  RideShare,
  ServiceListing,
} from '../shared/types';
import { buildMapsSearchUrl } from '../shared/validation';

// Demonstration records strictly scoped to Hostel City, Park Road, Islamabad.
export const DEMO_HOSTELS: Omit<Hostel, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'demo-hostel-margalla-heights',
    name: 'Margalla View Boys Hostel (Demo)',
    sector: 'Hostel City (Park Road)',
    address: 'Street 4, Block B, Hostel City, Park Road',
    mapsUrl: buildMapsSearchUrl('Street 4, Block B, Hostel City, Park Road'),
    monthlyRent: 14500,
    roomTypes: ['Double', 'Triple', 'Quad'],
    facilities: ['Wi-Fi', 'Generator Backup', 'Hot Water', 'Laundry Area', 'CCTV'],
    messAvailable: true,
    availableBeds: 6,
    genderType: 'Boys',
    contact: '0300-0001101 (Demo)',
    description:
      'Demonstration listing near COMSATS Islamabad Park Road gate with two-time mess plan, study desks, and backup power during outages.',
    ownerId: 'demo-seed',
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-hostel-parkway-residence',
    name: 'Parkway Student Residence (Demo)',
    sector: 'Phase 1, Hostel City (Park Road)',
    address: 'Lane 2, Phase 1, Hostel City, Park Road',
    mapsUrl: buildMapsSearchUrl('Lane 2, Phase 1, Hostel City, Park Road'),
    monthlyRent: 12000,
    roomTypes: ['Triple', 'Quad'],
    facilities: ['Wi-Fi', 'Parking', 'Shared Kitchen', 'Security Guard'],
    messAvailable: false,
    availableBeds: 9,
    genderType: 'Boys',
    contact: '0300-0001103 (Demo)',
    description:
      'Budget demonstration hostel suitable for students who prefer self-catering or nearby eateries along Park Road.',
    ownerId: 'demo-seed',
    status: 'approved',
    isDemo: true,
  },
];

export const DEMO_RESTAURANTS: Omit<Restaurant, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'demo-rest-park-road-tadka',
    name: 'Park Road Student Kitchen (Demo)',
    sector: 'Commercial Strip, Hostel City (Park Road)',
    address: 'Main Commercial Strip, Hostel City, Park Road',
    mapsUrl: buildMapsSearchUrl('Main Commercial Strip, Hostel City, Park Road'),
    cuisine: 'Pakistani / Home-style',
    priceRange: 'Budget',
    averageMealCost: 350,
    menuHighlights: ['Daal Chawal', 'Chicken Karahi Half', 'Paratha Roll', 'Doodh Patti'],
    contact: '0300-0002101 (Demo)',
    description:
      'Demonstration eatery serving affordable daily lunch and dinner thalis tailored to Park Road student budgets.',
    ratingAvg: 4.5,
    ownerId: 'demo-seed',
    status: 'approved',
    isDemo: true,
  },
];

export const DEMO_SERVICES: Omit<ServiceListing, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'demo-service-quickwash',
    name: 'Campus Express Laundry (Demo)',
    category: 'Laundry',
    sector: 'Block A, Hostel City (Park Road)',
    address: 'Shop 3, Block A, Hostel City, Park Road',
    description:
      'Demonstration wash-and-press pickup service with 24-hour turnaround for Hostel City residents.',
    priceInfo: 'Rs. 120 / kg wash & iron',
    contact: '0300-0003101 (Demo)',
    ownerId: 'demo-seed',
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-service-print-hub',
    name: 'Thesis Print & Bind Hub (Demo)',
    category: 'Printing and photocopying',
    sector: 'Hostel City (Park Road)',
    address: 'Opposite Gate 1, Hostel City, Park Road',
    description:
      'Demonstration photocopying, spiral binding, and final-year report printing for Park Road students.',
    priceInfo: 'Rs. 6 / B&W page',
    contact: '0300-0003103 (Demo)',
    ownerId: 'demo-seed',
    status: 'approved',
    isDemo: true,
  },
];

// Demonstration peer-to-peer Ride Share listings strictly scoped to Hostel City (Park Road).
export const DEMO_RIDES: Omit<RideShare, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'demo-ride-block-a-comsats',
    type: 'offer',
    origin: 'Block A, Hostel City (Park Road)',
    destination: 'COMSATS Park Road Gate',
    travelDate: '2026-12-26',
    travelTime: '08:15',
    seats: 2,
    contribution: 150,
    contact: '0300-0004101 (Demo)',
    driverOrRiderName: 'Bilal K. (Demo)',
    notes: 'Daily morning bike/carpool from Block A main corner along Park Road.',
    ownerId: 'demo-seed',
    status: 'active',
    isDemo: true,
  },
  {
    id: 'demo-ride-phase1-return',
    type: 'request',
    origin: 'Hostel City Gate 1 (Park Road)',
    destination: 'Phase 2, Hostel City (Park Road)',
    travelDate: '2026-12-26',
    travelTime: '17:30',
    seats: 1,
    contribution: 100,
    contact: '0300-0004102 (Demo)',
    driverOrRiderName: 'Hamza R. (Demo)',
    notes: 'Evening shared ride request back to Phase 2. Flexible by 15 minutes.',
    ownerId: 'demo-seed',
    status: 'active',
    isDemo: true,
  },
];

export const DEMO_EVENTS: Omit<EventItem, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'demo-event-ai-hackathon',
    title: 'Park Road Student Build Hackathon (Demo)',
    category: 'Tech events and hackathons',
    description:
      'Demonstration 24-hour student hackathon focused on web accessibility, urban mobility, and practical tools for Park Road campus communities.',
    organizer: 'Open Campus Tech Guild (Demo)',
    venue: 'Main Auditorium, Park Road Campus',
    address: 'Park Road, Hostel City Area, Islamabad',
    mapsUrl: buildMapsSearchUrl('Park Road, Hostel City'),
    eventDate: '2027-01-12',
    startTime: '09:30',
    endTime: '18:00',
    entryFeeType: 'Free',
    entryFeeAmount: 0,
    registrationContact: 'events@example.org (Demo)',
    registrationUrl: 'https://example.org/hackathon-demo',
    eventStatus: 'Upcoming',
    approvalStatus: 'approved',
    isPublished: true,
    reviewedBy: 'system-seed',
    reviewedAt: '2026-12-25T06:00:00.000Z',
    adminNote: 'Seeded published demonstration event.',
    ownerId: 'demo-seed',
    isDemo: true,
  },
];

export const DEMO_REVIEWS: Omit<ReviewItem, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'demo-review-1',
    targetType: 'hostel',
    targetId: 'demo-hostel-margalla-heights',
    targetName: 'Margalla View Boys Hostel (Demo)',
    rating: 4,
    comment: 'Reliable UPS backup during study weeks and short walk to the main Park Road gate. Mess menu rotates cleanly.',
    authorId: 'demo-seed',
    authorName: 'Hamza S. (Demo)',
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-review-2',
    targetType: 'restaurant',
    targetId: 'demo-rest-park-road-tadka',
    targetName: 'Park Road Student Kitchen (Demo)',
    rating: 5,
    comment: 'Generous portions for the price. Lunch daal chawal is consistent and fast between classes.',
    authorId: 'demo-seed',
    authorName: 'Areeba M. (Demo)',
    status: 'approved',
    isDemo: true,
  },
  {
    id: 'demo-review-3',
    targetType: 'service',
    targetId: 'demo-service-quickwash',
    targetName: 'Campus Express Laundry (Demo)',
    rating: 4,
    comment: 'On-time pickup from Block B and neatly folded clothes returned the following evening.',
    authorId: 'demo-seed',
    authorName: 'Usman K. (Demo)',
    status: 'approved',
    isDemo: true,
  },
];

export const DEFAULT_AD_PLACEMENTS: Omit<AdPlacement, 'updatedAt'>[] = [
  {
    id: 'slot-home-leaderboard',
    slotKey: 'home_leaderboard',
    label: 'Homepage Horizontal Banner',
    location: 'Below homepage directory sections',
    format: 'leaderboard',
    enabled: false,
  },
  {
    id: 'slot-directory-infeed',
    slotKey: 'directory_infeed',
    label: 'Directory In-Feed Unit',
    location: 'Inside Hostels and Services lists',
    format: 'in-feed',
    enabled: false,
  },
  {
    id: 'slot-detail-sidebar',
    slotKey: 'detail_sidebar',
    label: 'Desktop Sidebar Placement',
    location: 'Non-intrusive side column on wide screens',
    format: 'sidebar',
    enabled: false,
  },
];

export const DEFAULT_SETTINGS: Omit<PlatformSettings, 'updatedAt'> = {
  id: 'global',
  adsensePublisherId: '',
  announcement: '',
  rideShareAppUrl: '',
  faqs: [
    {
      question: 'Which area does Hostel City Islamabad cover?',
      answer: 'Hostel City Islamabad focuses exclusively on Hostel City and the Park Road student area in Islamabad.',
    },
    {
      question: 'How do I submit an event to Hostel City Islamabad?',
      answer: 'Sign in with Google, open the Events tab, and submit the form. Every user-submitted event starts as Pending Approval and appears publicly only after an administrator approves and publishes it.',
    },
    {
      question: 'Can regular users add hostels or services?',
      answer: 'No. Hostels, services, and restaurants are managed exclusively by authorized Hostel City administrators.',
    },
    {
      question: 'How does Ride Share work?',
      answer: 'Ride Share lists peer-to-peer ride offers and requests around Hostel City (Park Road) with expected fuel contribution, pickup timing, and contact details. No online payments are processed.',
    },
  ],
  lastBackupAt: '',
  demoSeeded: true,
};
