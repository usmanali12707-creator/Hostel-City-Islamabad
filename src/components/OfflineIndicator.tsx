import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 lg:bottom-5 left-4 z-50 flex items-center gap-2 bg-[#111827] dark:bg-[#F4F4F5] text-white dark:text-[#111315] text-xs font-medium px-3 py-2 rounded-lg shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline mode — showing cached app shell</span>
    </div>
  );
}
