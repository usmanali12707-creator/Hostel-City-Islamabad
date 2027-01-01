import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  EVENT_CATEGORIES,
  ISLAMABAD_SECTORS,
  SERVICE_CATEGORIES,
  type EventCategory,
  type EventItem,
  type Hostel,
  type Restaurant,
  type ReviewItem,
  type RideShare,
  type ServiceCategory,
  type ServiceListing,
} from '../shared/types';
import { HOSTEL_CITY_AREA, buildMapsSearchUrl, isSafeHttpUrl, parseEmailOrPhone } from '../shared/validation';

export type SubmissionType = 'hostel' | 'restaurant' | 'service' | 'ride' | 'event' | 'review';

interface SubmissionModalProps {
  type: SubmissionType;
  isAdmin: boolean;
  userId: string;
  userDisplayName: string;
  targets?: Array<{ type: 'hostel' | 'restaurant' | 'service'; id: string; name: string }>;
  onClose: () => void;
  onSubmitHostel: (data: Omit<Hostel, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onSubmitRestaurant: (data: Omit<Restaurant, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onSubmitService: (data: Omit<ServiceListing, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onSubmitRide: (data: Omit<RideShare, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onSubmitEvent: (data: Omit<EventItem, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onSubmitReview: (
    data: Omit<ReviewItem, 'id' | 'createdAt' | 'updatedAt'>,
    contact: { contactType: 'email' | 'phone'; contactValue: string }
  ) => Promise<void>;
}

const INPUT_CLASS =
  'w-full border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg px-3 py-2 text-sm text-[#0A0A0A] dark:text-[#F4F4F5] placeholder:text-[#737373] dark:placeholder:text-[#9CA3AF] bg-white dark:bg-[#20242A] focus:border-[#111827] dark:focus:border-[#CBD5E1] outline-none transition-colors';
const LABEL_CLASS = 'block text-xs font-medium text-[#303030] dark:text-[#CBD5E1] mb-1';

export function SubmissionModal({
  type,
  isAdmin,
  userId,
  userDisplayName,
  targets = [],
  onClose,
  onSubmitHostel,
  onSubmitRestaurant,
  onSubmitService,
  onSubmitRide,
  onSubmitEvent,
  onSubmitReview,
}: SubmissionModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Common / Hostel
  const [name, setName] = useState('');
  const [sector, setSector] = useState<string>(ISLAMABAD_SECTORS[0]);
  const [address, setAddress] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [contact, setContact] = useState('');
  const [description, setDescription] = useState('');
  const [monthlyRent, setMonthlyRent] = useState('15000');
  const [availableBeds, setAvailableBeds] = useState('2');
  const [genderType, setGenderType] = useState<'Boys' | 'Girls' | 'Co-living'>('Boys');
  const [messAvailable, setMessAvailable] = useState(true);
  const [roomTypesText, setRoomTypesText] = useState('Double, Triple');
  const [facilitiesText, setFacilitiesText] = useState('Wi-Fi, Generator Backup, Hot Water');

  // Restaurant
  const [cuisine, setCuisine] = useState('Pakistani / Home-style');
  const [priceRange, setPriceRange] = useState<'Budget' | 'Moderate' | 'Premium'>('Budget');
  const [averageMealCost, setAverageMealCost] = useState('400');
  const [menuText, setMenuText] = useState('Daal Chawal, Karahi, Chai');

  // Service
  const [serviceCategory, setServiceCategory] = useState<ServiceCategory>('Laundry');
  const [priceInfo, setPriceInfo] = useState('From Rs. 150');

  // Ride Share
  const [rideType, setRideType] = useState<'offer' | 'request'>('offer');
  const [origin, setOrigin] = useState('Hostel City (Park Road)');
  const [destination, setDestination] = useState('Park Road Gate');
  const [travelDate, setTravelDate] = useState('2026-12-28');
  const [travelTime, setTravelTime] = useState('08:00');
  const [seats, setSeats] = useState('2');
  const [contribution, setContribution] = useState('250');

  // Event
  const [eventCategory, setEventCategory] = useState<EventCategory>('University events');
  const [organizer, setOrganizer] = useState('');
  const [venue, setVenue] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('14:00');
  const [entryFeeType, setEntryFeeType] = useState<'Free' | 'Paid'>('Free');
  const [entryFeeAmount, setEntryFeeAmount] = useState('0');
  const [registrationUrl, setRegistrationUrl] = useState('');

  // Review (2-step flow: review details -> name & admin-only email/phone)
  const [targetComposite, setTargetComposite] = useState(
    targets[0] ? `${targets[0].type}|${targets[0].id}|${targets[0].name}` : ''
  );
  const [rating, setRating] = useState(5);
  const [reviewStep, setReviewStep] = useState<1 | 2>(1);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewerContact, setReviewerContact] = useState('');

  const TITLES: Record<SubmissionType, string> = {
    hostel: 'Submit Hostel Listing',
    restaurant: 'Submit Restaurant',
    service: 'Submit Student Service',
    ride: 'Post Ride Share',
    event: 'Submit an Event',
    review: 'Write a Review',
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mapsUrl && !isSafeHttpUrl(mapsUrl)) {
        throw new Error('Google Maps URL must start with https:// or http://.');
      }
      if (registrationUrl && !isSafeHttpUrl(registrationUrl)) {
        throw new Error('Registration link must start with https:// or http://.');
      }

      if (type === 'hostel') {
        if (!name.trim() || !address.trim()) throw new Error('Hostel name and address are required.');
        await onSubmitHostel({
          name,
          sector,
          address,
          mapsUrl: mapsUrl.trim() || buildMapsSearchUrl(address, sector),
          monthlyRent: Number(monthlyRent) || 0,
          roomTypes: roomTypesText.split(',').map((s) => s.trim()).filter(Boolean),
          facilities: facilitiesText.split(',').map((s) => s.trim()).filter(Boolean),
          messAvailable,
          availableBeds: Number(availableBeds) || 0,
          genderType,
          contact,
          description,
          ownerId: userId,
          status: isAdmin ? 'approved' : 'pending',
          isDemo: false,
        });
      } else if (type === 'restaurant') {
        if (!name.trim() || !address.trim()) throw new Error('Restaurant name and address are required.');
        await onSubmitRestaurant({
          name,
          sector,
          address,
          mapsUrl: mapsUrl.trim() || buildMapsSearchUrl(address, sector),
          cuisine,
          priceRange,
          averageMealCost: Number(averageMealCost) || 0,
          menuHighlights: menuText.split(',').map((s) => s.trim()).filter(Boolean),
          contact,
          description,
          ratingAvg: 0,
          ownerId: userId,
          status: isAdmin ? 'approved' : 'pending',
          isDemo: false,
        });
      } else if (type === 'service') {
        if (!name.trim()) throw new Error('Service name is required.');
        await onSubmitService({
          name,
          category: serviceCategory,
          sector: HOSTEL_CITY_AREA,
          address,
          description,
          priceInfo,
          contact,
          ownerId: userId,
          status: isAdmin ? 'approved' : 'pending',
          isDemo: false,
        });
      } else if (type === 'ride') {
        if (!origin.trim() || !destination.trim()) throw new Error('Origin and destination are required.');
        await onSubmitRide({
          type: rideType,
          origin,
          destination,
          travelDate,
          travelTime,
          seats: Number(seats) || 1,
          contribution: Number(contribution) || 0,
          contact,
          driverOrRiderName: userDisplayName || 'Student Member',
          notes: description,
          ownerId: userId,
          status: 'active',
          isDemo: false,
        });
      } else if (type === 'event') {
        if (!name.trim() || !venue.trim() || !address.trim()) {
          throw new Error('Event title, venue, and complete address are required.');
        }
        // CRITICAL: User-submitted events strictly start as Pending Approval and unpublished.
        await onSubmitEvent({
          title: name,
          category: eventCategory,
          description,
          organizer: organizer || userDisplayName,
          venue,
          address,
          mapsUrl: mapsUrl.trim() || buildMapsSearchUrl(address, venue),
          eventDate: travelDate,
          startTime,
          endTime,
          entryFeeType,
          entryFeeAmount: entryFeeType === 'Free' ? 0 : Number(entryFeeAmount) || 0,
          registrationContact: contact,
          registrationUrl: registrationUrl.trim(),
          eventStatus: 'Upcoming',
          approvalStatus: 'pending',
          isPublished: false,
          reviewedBy: '',
          reviewedAt: '',
          adminNote: '',
          ownerId: userId,
          isDemo: false,
        });
      } else if (type === 'review') {
        if (!targetComposite) throw new Error('Select a hostel, restaurant, or service to review.');
        if (description.trim().length < 5) throw new Error('Please write at least 5 characters for your review.');
        if (reviewStep === 1) {
          setReviewStep(2);
          setSubmitting(false);
          return;
        }
        const cleanName = reviewerName.trim();
        if (cleanName.length < 2) throw new Error('Please enter your name.');
        const parsedContact = parseEmailOrPhone(reviewerContact);
        if (!parsedContact.valid || !parsedContact.contactType) {
          throw new Error('Please enter a valid email address or phone number.');
        }
        const [targetType, targetId, targetName] = targetComposite.split('|');
        await onSubmitReview(
          {
            targetType: targetType as 'hostel' | 'restaurant' | 'service',
            targetId,
            targetName,
            rating,
            comment: description.trim(),
            authorId: userId || 'guest',
            authorName: cleanName,
            status: isAdmin ? 'approved' : 'pending',
            isDemo: false,
          },
          {
            contactType: parsedContact.contactType,
            contactValue: parsedContact.value,
          }
        );
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-black/65 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submission-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl shadow-xl my-6 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#E5E5E5] dark:border-[#2C323B]">
          <div>
            <h2 id="submission-modal-title" className="text-base font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">
              {TITLES[type]}
            </h2>
            {!isAdmin && (type === 'event' || type === 'review') && (
              <p className="text-xs text-[#525252] dark:text-[#9CA3AF] mt-0.5">
                {type === 'event'
                  ? 'All user-submitted events enter Pending Approval and remain hidden until published by an admin.'
                  : reviewStep === 1
                    ? 'Step 1 of 2 — Share your honest experience before adding your contact info.'
                    : 'Step 2 of 2 — Your email or phone number is shown only to admins.'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#525252] dark:text-[#9CA3AF] hover:bg-[#FAFAFA] dark:hover:bg-[#20242A] hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5]"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 max-h-[75vh] overflow-y-auto themed-scroll">
          {type !== 'ride' && type !== 'review' && (
            <div>
              <label className={LABEL_CLASS} htmlFor="sub-name">
                {type === 'event' ? 'Event title' : 'Listing name'}
              </label>
              <input
                id="sub-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={INPUT_CLASS}
                maxLength={140}
              />
            </div>
          )}

          {(type === 'hostel' || type === 'restaurant' || type === 'service') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS} htmlFor="sub-sector">Sector / Area</label>
                {type === 'service' ? (
                  <input
                    id="sub-sector"
                    value={HOSTEL_CITY_AREA}
                    readOnly
                    className={`${INPUT_CLASS} opacity-80 cursor-not-allowed`}
                  />
                ) : (
                  <select id="sub-sector" value={sector} onChange={(e) => setSector(e.target.value)} className={INPUT_CLASS}>
                    {ISLAMABAD_SECTORS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="sub-contact">Contact details</label>
                <input id="sub-contact" required value={contact} onChange={(e) => setContact(e.target.value)} className={INPUT_CLASS} maxLength={120} />
              </div>
            </div>
          )}

          {type === 'hostel' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-rent">Monthly rent (PKR)</label>
                  <input id="sub-rent" type="number" min={0} required value={monthlyRent} onChange={(e) => setMonthlyRent(e.target.value)} className={`${INPUT_CLASS} tabular-nums`} />
                </div>
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-beds">Available beds</label>
                  <input id="sub-beds" type="number" min={0} required value={availableBeds} onChange={(e) => setAvailableBeds(e.target.value)} className={`${INPUT_CLASS} tabular-nums`} />
                </div>
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-gender">Residence type</label>
                  <select id="sub-gender" value={genderType} onChange={(e) => setGenderType(e.target.value as 'Boys' | 'Girls' | 'Co-living')} className={INPUT_CLASS}>
                    <option value="Boys">Boys</option>
                    <option value="Girls">Girls</option>
                    <option value="Co-living">Co-living</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="sub-rooms">Room types (comma separated)</label>
                <input id="sub-rooms" value={roomTypesText} onChange={(e) => setRoomTypesText(e.target.value)} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="sub-fac">Facilities (comma separated)</label>
                <input id="sub-fac" value={facilitiesText} onChange={(e) => setFacilitiesText(e.target.value)} className={INPUT_CLASS} />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#303030] dark:text-[#CBD5E1]">
                <input
                  type="checkbox"
                  checked={messAvailable}
                  onChange={(e) => setMessAvailable(e.target.checked)}
                  className="rounded border-[#E5E5E5] dark:border-[#2C323B] accent-[#111827] dark:accent-[#F4F4F5]"
                />
                Mess facility available
              </label>
            </>
          )}

          {type === 'restaurant' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-cuisine">Cuisine</label>
                  <input id="sub-cuisine" required value={cuisine} onChange={(e) => setCuisine(e.target.value)} className={INPUT_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-pricerange">Price range</label>
                  <select id="sub-pricerange" value={priceRange} onChange={(e) => setPriceRange(e.target.value as 'Budget' | 'Moderate' | 'Premium')} className={INPUT_CLASS}>
                    <option value="Budget">Budget</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Premium">Premium</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-mealcost">Avg meal (PKR)</label>
                  <input id="sub-mealcost" type="number" min={0} value={averageMealCost} onChange={(e) => setAverageMealCost(e.target.value)} className={`${INPUT_CLASS} tabular-nums`} />
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="sub-menu">Menu highlights (comma separated)</label>
                <input id="sub-menu" value={menuText} onChange={(e) => setMenuText(e.target.value)} className={INPUT_CLASS} />
              </div>
            </>
          )}

          {type === 'service' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS} htmlFor="sub-svccat">Category</label>
                <select id="sub-svccat" value={serviceCategory} onChange={(e) => setServiceCategory(e.target.value as ServiceCategory)} className={INPUT_CLASS}>
                  {SERVICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="sub-priceinfo">Pricing info</label>
                <input id="sub-priceinfo" value={priceInfo} onChange={(e) => setPriceInfo(e.target.value)} className={INPUT_CLASS} maxLength={100} />
              </div>
            </div>
          )}

          {type === 'ride' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRideType('offer')}
                  className={`py-2 text-xs font-medium rounded-lg border ${
                    rideType === 'offer'
                      ? 'bg-[#111827] text-white border-[#111827] dark:bg-[#F4F4F5] dark:text-[#111315] dark:border-[#F4F4F5]'
                      : 'bg-white dark:bg-[#20242A] text-[#303030] dark:text-[#CBD5E1] border-[#E5E5E5] dark:border-[#2C323B]'
                  }`}
                >
                  Offer a ride
                </button>
                <button
                  type="button"
                  onClick={() => setRideType('request')}
                  className={`py-2 text-xs font-medium rounded-lg border ${
                    rideType === 'request'
                      ? 'bg-[#111827] text-white border-[#111827] dark:bg-[#F4F4F5] dark:text-[#111315] dark:border-[#F4F4F5]'
                      : 'bg-white dark:bg-[#20242A] text-[#303030] dark:text-[#CBD5E1] border-[#E5E5E5] dark:border-[#2C323B]'
                  }`}
                >
                  Request a ride
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-origin">Starting location</label>
                  <input id="sub-origin" required value={origin} onChange={(e) => setOrigin(e.target.value)} className={INPUT_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-dest">Destination</label>
                  <input id="sub-dest" required value={destination} onChange={(e) => setDestination(e.target.value)} className={INPUT_CLASS} />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className={LABEL_CLASS} htmlFor="sub-rdate">Date</label>
                  <input id="sub-rdate" type="date" required value={travelDate} onChange={(e) => setTravelDate(e.target.value)} className={`${INPUT_CLASS} tabular-nums`} />
                </div>
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-rtime">Time</label>
                  <input id="sub-rtime" type="time" required value={travelTime} onChange={(e) => setTravelTime(e.target.value)} className={`${INPUT_CLASS} tabular-nums`} />
                </div>
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-seats">Seats</label>
                  <input id="sub-seats" type="number" min={1} max={12} required value={seats} onChange={(e) => setSeats(e.target.value)} className={`${INPUT_CLASS} tabular-nums`} />
                </div>
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-contrib">Cost (PKR)</label>
                  <input id="sub-contrib" type="number" min={0} required value={contribution} onChange={(e) => setContribution(e.target.value)} className={`${INPUT_CLASS} tabular-nums`} />
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="sub-rcontact">Contact details</label>
                <input id="sub-rcontact" required value={contact} onChange={(e) => setContact(e.target.value)} className={INPUT_CLASS} />
              </div>
              <p className="text-[11px] text-[#525252] dark:text-[#9CA3AF] bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg px-3 py-2">
                Safety notice: Ride Share does not process payments. Verify identity, meet in public areas, and share trip details with a friend.
              </p>
            </>
          )}

          {type === 'event' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-ecat">Category</label>
                  <select id="sub-ecat" value={eventCategory} onChange={(e) => setEventCategory(e.target.value as EventCategory)} className={INPUT_CLASS}>
                    {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-org">Organizer name</label>
                  <input id="sub-org" required value={organizer} onChange={(e) => setOrganizer(e.target.value)} className={INPUT_CLASS} maxLength={120} />
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="sub-venue">Venue</label>
                <input id="sub-venue" required value={venue} onChange={(e) => setVenue(e.target.value)} className={INPUT_CLASS} maxLength={140} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-edate">Event date</label>
                  <input id="sub-edate" type="date" required value={travelDate} onChange={(e) => setTravelDate(e.target.value)} className={`${INPUT_CLASS} tabular-nums`} />
                </div>
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-start">Start</label>
                  <input id="sub-start" type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} className={`${INPUT_CLASS} tabular-nums`} />
                </div>
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-end">End</label>
                  <input id="sub-end" type="time" required value={endTime} onChange={(e) => setEndTime(e.target.value)} className={`${INPUT_CLASS} tabular-nums`} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-feetype">Entry fee</label>
                  <select id="sub-feetype" value={entryFeeType} onChange={(e) => setEntryFeeType(e.target.value as 'Free' | 'Paid')} className={INPUT_CLASS}>
                    <option value="Free">Free</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
                {entryFeeType === 'Paid' && (
                  <div>
                    <label className={LABEL_CLASS} htmlFor="sub-feeamt">Amount (PKR)</label>
                    <input id="sub-feeamt" type="number" min={0} value={entryFeeAmount} onChange={(e) => setEntryFeeAmount(e.target.value)} className={`${INPUT_CLASS} tabular-nums`} />
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-regcontact">Registration contact</label>
                  <input id="sub-regcontact" required value={contact} onChange={(e) => setContact(e.target.value)} className={INPUT_CLASS} maxLength={140} />
                </div>
                <div>
                  <label className={LABEL_CLASS} htmlFor="sub-regurl">Registration link (optional)</label>
                  <input id="sub-regurl" type="url" placeholder="https://..." value={registrationUrl} onChange={(e) => setRegistrationUrl(e.target.value)} className={INPUT_CLASS} maxLength={400} />
                </div>
              </div>
            </>
          )}

          {(type === 'hostel' || type === 'restaurant' || type === 'service' || type === 'event') && (
            <div>
              <label className={LABEL_CLASS} htmlFor="sub-addr">Complete address</label>
              <input id="sub-addr" required={type !== 'service'} value={address} onChange={(e) => setAddress(e.target.value)} className={INPUT_CLASS} maxLength={240} />
            </div>
          )}

          {(type === 'hostel' || type === 'restaurant' || type === 'event') && (
            <div>
              <label className={LABEL_CLASS} htmlFor="sub-maps">Google Maps link (optional — auto-generated from address)</label>
              <input id="sub-maps" type="url" placeholder="https://www.google.com/maps/..." value={mapsUrl} onChange={(e) => setMapsUrl(e.target.value)} className={INPUT_CLASS} maxLength={400} />
            </div>
          )}

          {type === 'review' && reviewStep === 1 && (
            <>
              <div>
                <label className={LABEL_CLASS} htmlFor="sub-target">Select listing</label>
                <select id="sub-target" required value={targetComposite} onChange={(e) => setTargetComposite(e.target.value)} className={INPUT_CLASS}>
                  {targets.map((t) => (
                    <option key={`${t.type}-${t.id}`} value={`${t.type}|${t.id}|${t.name}`}>
                      [{t.type}] {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="sub-rating">Rating (1–5)</label>
                <select id="sub-rating" value={rating} onChange={(e) => setRating(Number(e.target.value))} className={`${INPUT_CLASS} tabular-nums`}>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          {type === 'review' && reviewStep === 2 && (
            <div className="space-y-3">
              <div className="bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg px-3 py-2 text-xs text-[#404040] dark:text-[#CBD5E1]">
                Review ready for <strong className="text-[#0A0A0A] dark:text-[#F4F4F5]">{targetComposite.split('|')[2] || 'listing'}</strong> ({rating}/5 stars). Enter your details to finish submitting.
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="sub-reviewer-name">Your name (shown publicly)</label>
                <input
                  id="sub-reviewer-name"
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Enter your name"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="sub-reviewer-contact">Email or phone number (admin only)</label>
                <input
                  id="sub-reviewer-contact"
                  required
                  maxLength={160}
                  placeholder="name@example.com or 0300-1234567"
                  value={reviewerContact}
                  onChange={(e) => setReviewerContact(e.target.value)}
                  className={INPUT_CLASS}
                />
                <p className="mt-1 text-[11px] text-[#525252] dark:text-[#9CA3AF]">
                  Private: only administrators can view your email or phone number. It will never appear publicly.
                </p>
              </div>
            </div>
          )}

          {!(type === 'review' && reviewStep === 2) && (
            <div>
              <label className={LABEL_CLASS} htmlFor="sub-desc">
                {type === 'review' ? 'Your review' : type === 'ride' ? 'Route notes & pickup details' : 'Description'}
              </label>
              <textarea
                id="sub-desc"
                rows={3}
                required={type === 'review' || type === 'event'}
                minLength={type === 'review' ? 5 : undefined}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={type === 'review' ? 'Share your experience...' : undefined}
                className={INPUT_CLASS}
                maxLength={type === 'review' ? 800 : 1200}
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs text-[#B91C1C] dark:text-[#F87171] bg-[#FAFAFA] dark:bg-[#20242A] border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            {type === 'review' && reviewStep === 2 ? (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setReviewStep(1);
                }}
                className="px-4 py-2 text-xs font-medium border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg text-[#303030] dark:text-[#CBD5E1] hover:bg-[#FAFAFA] dark:hover:bg-[#20242A]"
              >
                Back
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg text-[#303030] dark:text-[#CBD5E1] hover:bg-[#FAFAFA] dark:hover:bg-[#20242A]"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium bg-[#111827] text-white dark:bg-[#F4F4F5] dark:text-[#111315] rounded-lg hover:bg-[#1F2937] dark:hover:bg-[#E5E7EB] disabled:opacity-50"
            >
              {submitting
                ? 'Submitting...'
                : type === 'review' && reviewStep === 1
                  ? 'Continue'
                  : type === 'review'
                    ? 'Submit Review'
                    : type === 'event' && !isAdmin
                      ? 'Submit for Approval'
                      : 'Submit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
