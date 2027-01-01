export type ModerationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type EventCategory =
  | 'University events'
  | 'Seminars and workshops'
  | 'Tech events and hackathons'
  | 'Career fairs and job expos'
  | 'Sports events'
  | 'Student meetups'
  | 'Social gatherings'
  | 'Cultural events'
  | 'Other community events';

export const EVENT_CATEGORIES: EventCategory[] = [
  'University events',
  'Seminars and workshops',
  'Tech events and hackathons',
  'Career fairs and job expos',
  'Sports events',
  'Student meetups',
  'Social gatherings',
  'Cultural events',
  'Other community events',
];

export type EventLifecycleStatus = 'Upcoming' | 'Ongoing' | 'Completed' | 'Cancelled';

export const SERVICE_CATEGORIES = [
  'Laundry',
  'Cleaning',
  'Internet services',
  'Transportation',
  'Repair and maintenance',
  'Printing and photocopying',
  'Other student services',
] as const;

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export const ISLAMABAD_SECTORS = [
  'Hostel City (Park Road)',
  'Block A, Hostel City (Park Road)',
  'Block B, Hostel City (Park Road)',
  'Phase 1, Hostel City (Park Road)',
  'Phase 2, Hostel City (Park Road)',
  'Commercial Strip, Hostel City (Park Road)',
  'Near COMSATS Gate (Park Road)',
] as const;

export interface Hostel {
  id: string;
  name: string;
  sector: string;
  address: string;
  mapsUrl: string;
  monthlyRent: number;
  roomTypes: string[];
  facilities: string[];
  messAvailable: boolean;
  availableBeds: number;
  genderType: 'Boys' | 'Girls' | 'Co-living';
  contact: string;
  description: string;
  ownerId: string;
  status: ModerationStatus;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Restaurant {
  id: string;
  name: string;
  sector: string;
  address: string;
  mapsUrl: string;
  cuisine: string;
  priceRange: 'Budget' | 'Moderate' | 'Premium';
  averageMealCost: number;
  menuHighlights: string[];
  contact: string;
  description: string;
  ratingAvg: number;
  ownerId: string;
  status: ModerationStatus;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceListing {
  id: string;
  name: string;
  category: ServiceCategory;
  sector: string;
  address: string;
  description: string;
  priceInfo: string;
  contact: string;
  ownerId: string;
  status: ModerationStatus;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RideShare {
  id: string;
  type: 'offer' | 'request';
  origin: string;
  destination: string;
  travelDate: string;
  travelTime: string;
  seats: number;
  contribution: number;
  contact: string;
  driverOrRiderName: string;
  notes: string;
  ownerId: string;
  status: 'active' | 'full' | 'closed' | 'removed';
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EventItem {
  id: string;
  title: string;
  category: EventCategory;
  description: string;
  organizer: string;
  venue: string;
  address: string;
  mapsUrl: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  entryFeeType: 'Free' | 'Paid';
  entryFeeAmount: number;
  registrationContact: string;
  registrationUrl: string;
  eventStatus: EventLifecycleStatus;
  approvalStatus: 'pending' | 'approved' | 'rejected' | 'corrections_requested';
  isPublished: boolean;
  reviewedBy: string;
  reviewedAt: string;
  adminNote: string;
  ownerId: string;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReviewItem {
  id: string;
  targetType: 'hostel' | 'restaurant' | 'service';
  targetId: string;
  targetName: string;
  rating: number;
  comment: string;
  authorId: string;
  authorName: string;
  status: ModerationStatus;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReviewContact {
  reviewId: string;
  authorName: string;
  contactType: 'email' | 'phone';
  contactValue: string;
  targetName: string;
  createdAt?: unknown;
}

export interface AdPlacement {
  id: string;
  slotKey: string;
  label: string;
  location: string;
  format: 'leaderboard' | 'in-feed' | 'sidebar';
  enabled: boolean;
  updatedAt?: unknown;
}

export interface PlatformFaq {
  question: string;
  answer: string;
}

export interface PlatformSettings {
  id: string;
  adsensePublisherId: string;
  announcement: string;
  rideShareAppUrl?: string;
  faqs: PlatformFaq[];
  lastBackupAt: string;
  demoSeeded: boolean;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  university: string;
  sector: string;
  role: 'user';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  references?: Array<{
    type: 'hostel' | 'restaurant' | 'service' | 'ride' | 'event';
    id: string;
    label: string;
    reason?: string;
  }>;
  followUpQuestions?: string[];
}

export interface ConversationRecord {
  id: string;
  userId: string;
  scope: 'user' | 'admin';
  title: string;
  messages: ChatMessage[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AIStats {
  totalQueries: number;
  adminQueries: number;
  userQueries: number;
  lastQueryAt: string | null;
  unansweredQuestions: Array<{ question: string; timestamp: string }>;
}

export type AppRoute =
  | 'home'
  | 'hostels'
  | 'services'
  | 'restaurants'
  | 'rides'
  | 'events'
  | 'reviews'
  | 'assistant'
  | 'admin';

export interface DataSnapshot {
  hostels: Hostel[];
  restaurants: Restaurant[];
  services: ServiceListing[];
  rides: RideShare[];
  events: EventItem[];
  reviews: ReviewItem[];
  advertisements: AdPlacement[];
  settings: PlatformSettings;
}
