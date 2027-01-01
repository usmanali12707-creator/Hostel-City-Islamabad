import { Building2, CalendarDays, Car, Utensils, Wrench } from 'lucide-react';

interface CategoryMetaProps {
  type: 'hostel' | 'restaurant' | 'service' | 'ride' | 'event';
  text: string;
}

const ICONS = {
  hostel: Building2,
  restaurant: Utensils,
  service: Wrench,
  ride: Car,
  event: CalendarDays,
};

// Compact inline category icon + metadata replacing the tall placeholder picture bar.
export function CategoryMeta({ type, text }: CategoryMetaProps) {
  const Icon = ICONS[type];
  return (
    <div className="flex items-center gap-1.5 text-xs text-[#525252] dark:text-[#9CA3AF] min-w-0">
      <Icon className="w-3.5 h-3.5 text-[#111827] dark:text-[#E5E7EB] shrink-0" strokeWidth={1.9} />
      <span className="truncate">{text}</span>
    </div>
  );
}
