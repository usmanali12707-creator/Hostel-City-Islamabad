import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface RelatedApp {
  platform?: string;
  url?: string;
  id?: string;
}

export type InstallPlatform = 'chromium' | 'ios' | 'macos-safari' | 'firefox' | 'other';

const INSTALLED_STORAGE_KEY = 'hc-pwa-installed';

function readPersistedInstalled(): boolean {
  try {
    return window.localStorage.getItem(INSTALLED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writePersistedInstalled(installed: boolean): void {
  try {
    if (installed) {
      window.localStorage.setItem(INSTALLED_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(INSTALLED_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors (private browsing, restricted storage)
  }
}

function isRunningAsApp(): boolean {
  if (typeof window === 'undefined') return false;
  const standaloneModes = ['standalone', 'minimal-ui', 'window-controls-overlay', 'fullscreen'];
  const matchesMedia = standaloneModes.some((mode) =>
    window.matchMedia?.(`(display-mode: ${mode})`).matches
  );
  const iosStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return matchesMedia || iosStandalone;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return isRunningAsApp() || readPersistedInstalled();
  });
  const [platform, setPlatform] = useState<InstallPlatform>('other');

  useEffect(() => {
    const runningAsApp = isRunningAsApp();
    if (runningAsApp) {
      writePersistedInstalled(true);
      setIsInstalled(true);
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/chrome|crios|edg|opr|brave/.test(ua);
    const isMac = /macintosh/.test(ua);
    const isFirefox = /firefox/.test(ua);

    if (isIOS) setPlatform('ios');
    else if (isMac && isSafari) setPlatform('macos-safari');
    else if (isFirefox) setPlatform('firefox');
    else setPlatform('other');

    // Detect already-installed PWA in Chromium even when opened in a regular browser tab
    const navWithRelated = window.navigator as Navigator & {
      getInstalledRelatedApps?: () => Promise<RelatedApp[]>;
    };
    if (typeof navWithRelated.getInstalledRelatedApps === 'function') {
      navWithRelated
        .getInstalledRelatedApps()
        .then((apps) => {
          if (Array.isArray(apps) && apps.length > 0) {
            writePersistedInstalled(true);
            setIsInstalled(true);
            setDeferredPrompt(null);
          }
        })
        .catch(() => {
          // Ignore unsupported environments
        });
    }

    const displayMq = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        writePersistedInstalled(true);
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };
    if (displayMq?.addEventListener) {
      displayMq.addEventListener('change', handleDisplayChange);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      // Browser confirms app is currently NOT installed — re-enable one-click install button.
      writePersistedInstalled(false);
      setIsInstalled(false);
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setPlatform('chromium');
    };

    const handleAppInstalled = () => {
      writePersistedInstalled(true);
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      if (displayMq?.removeEventListener) {
        displayMq.removeEventListener('change', handleDisplayChange);
      }
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const triggerNativeInstall = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      writePersistedInstalled(true);
      setIsInstalled(true);
      setDeferredPrompt(null);
    }
    return outcome;
  };

  const markInstalledManually = () => {
    writePersistedInstalled(true);
    setIsInstalled(true);
    setDeferredPrompt(null);
  };

  return {
    isInstallable: deferredPrompt !== null,
    isInstalled,
    platform,
    triggerNativeInstall,
    markInstalledManually,
  };
}
