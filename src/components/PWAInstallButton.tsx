import { Download, Share, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, platform, triggerNativeInstall, markInstalledManually } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Completely remove the Install button from the top bar and menu once installed.
  if (isInstalled) return null;

  const handleClick = async () => {
    setStatusMessage(null);
    if (isInstallable) {
      const result = await triggerNativeInstall();
      if (result === 'accepted') {
        return;
      }
      if (result === 'dismissed') {
        setStatusMessage('Installation cancelled. You can install anytime with one click.');
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#111827] dark:border-[#E5E7EB] bg-white dark:bg-[#181B1F] text-[#111827] dark:text-[#F4F4F5] hover:bg-[#111827] hover:text-white dark:hover:bg-[#F4F4F5] dark:hover:text-[#111315] text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
          compact ? 'px-2.5 py-1.5 min-h-[34px]' : 'px-3 py-1.5 min-h-[36px]'
        }`}
        aria-label="Install Hostel City Islamabad app"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="sm:hidden">Install</span>
        <span className="hidden sm:inline">Install App</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#181B1F] border border-[#E5E5E5] dark:border-[#2C323B] rounded-xl p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="pwa-install-title" className="text-base font-semibold text-[#0A0A0A] dark:text-[#F4F4F5]">
                  Install Hostel City Islamabad
                </h2>
                <p className="mt-1 text-xs text-[#525252] dark:text-[#9CA3AF]">
                  Runs as a web app on every browser and installs as a standalone app on Android, Windows, macOS, ChromeOS, Linux, iPhone, and iPad.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-[#525252] dark:text-[#9CA3AF] hover:bg-[#FAFAFA] dark:hover:bg-[#20242A] hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5]"
                aria-label="Close installation dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3.5 space-y-3 text-sm text-[#303030] dark:text-[#CBD5E1]">
              {platform === 'ios' ? (
                <div className="space-y-2 border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg p-3 bg-[#FAFAFA] dark:bg-[#20242A]">
                  <p className="font-medium text-xs text-[#0A0A0A] dark:text-[#F4F4F5] flex items-center gap-1.5">
                    <Share className="w-3.5 h-3.5" /> iPhone &amp; iPad (Safari)
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-[#303030] dark:text-[#CBD5E1]">
                    <li>Open this site in Safari.</li>
                    <li>Tap the <strong>Share</strong> icon in the toolbar.</li>
                    <li>Tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</li>
                  </ol>
                </div>
              ) : platform === 'macos-safari' ? (
                <div className="space-y-2 border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg p-3 bg-[#FAFAFA] dark:bg-[#20242A]">
                  <p className="font-medium text-xs text-[#0A0A0A] dark:text-[#F4F4F5]">macOS Safari</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-[#303030] dark:text-[#CBD5E1]">
                    <li>Open the <strong>File</strong> menu in Safari.</li>
                    <li>Click <strong>Add to Dock</strong> and confirm.</li>
                  </ol>
                </div>
              ) : platform === 'firefox' ? (
                <div className="space-y-2 border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg p-3 bg-[#FAFAFA] dark:bg-[#20242A]">
                  <p className="font-medium text-xs text-[#0A0A0A] dark:text-[#F4F4F5]">Mozilla Firefox</p>
                  <p className="text-xs text-[#303030] dark:text-[#CBD5E1]">
                    On Android Firefox, open the menu and tap <strong>Install</strong> or <strong>Add to Home screen</strong>. On desktop Firefox, open this site in Chrome, Edge, or Brave for one-click app installation.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 border border-[#E5E5E5] dark:border-[#2C323B] rounded-lg p-3 bg-[#FAFAFA] dark:bg-[#20242A]">
                  <p className="font-medium text-xs text-[#0A0A0A] dark:text-[#F4F4F5]">Windows, Android, ChromeOS, Linux &amp; macOS</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-[#303030] dark:text-[#CBD5E1]">
                    <li>Open the deployed site in Chrome, Edge, Brave, Opera, or Samsung Internet.</li>
                    <li>Click the <strong>Install</strong> icon in the address bar or browser menu.</li>
                    <li>Confirm to launch HostelCity from your home screen, taskbar, or dock.</li>
                  </ol>
                </div>
              )}
              {statusMessage && <p className="text-xs text-[#15803D] dark:text-[#4ADE80]">{statusMessage}</p>}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  markInstalledManually();
                  setShowGuide(false);
                }}
                className="text-xs text-[#525252] dark:text-[#9CA3AF] hover:text-[#0A0A0A] dark:hover:text-[#F4F4F5] underline"
              >
                Already installed? Hide button
              </button>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-xs font-medium bg-[#111827] dark:bg-[#F4F4F5] text-white dark:text-[#111315] rounded-lg hover:bg-[#1F2937] dark:hover:bg-white transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
