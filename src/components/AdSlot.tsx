import type { AdPlacement } from '../shared/types';

interface AdSlotProps {
  placement?: AdPlacement;
  publisherId?: string;
  variant: 'leaderboard' | 'in-feed' | 'sidebar';
}

// Clearly labeled Google AdSense development placeholder (zero fake ads or simulated revenue).
export function AdSlot({ placement, publisherId, variant }: AdSlotProps) {
  if (!placement || !placement.enabled) return null;

  const heightClass =
    variant === 'leaderboard'
      ? 'min-h-[72px]'
      : variant === 'sidebar'
      ? 'min-h-[180px]'
      : 'min-h-[80px]';

  return (
    <aside
      aria-label="Advertisement placement"
      className={`w-full bg-white dark:bg-[#181B1F] border border-dashed border-[#D4D4D4] dark:border-[#374151] rounded-lg px-4 py-2.5 flex flex-col justify-center ${
        variant === 'sidebar' ? 'items-start' : 'items-center text-center'
      } ${heightClass}`}
    >
      <p className="text-[11px] font-medium text-[#525252] dark:text-[#9CA3AF]">Advertisement placeholder</p>
      <p className="mt-0.5 text-xs font-medium text-[#303030] dark:text-[#E5E7EB]">
        {placement?.label ||
          (variant === 'leaderboard'
            ? 'Responsive AdSense Leaderboard'
            : variant === 'sidebar'
            ? 'Responsive AdSense Sidebar'
            : 'Responsive AdSense In-Feed Unit')}
      </p>
      <p className="mt-0.5 text-[11px] text-[#525252] dark:text-[#9CA3AF] tabular-nums">
        {publisherId ? `Publisher ID configured: ${publisherId}` : 'Ready for Google AdSense integration'}
      </p>
    </aside>
  );
}
