import { useEffect, useState, useCallback } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

type Listener = () => void;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let initialized = false;
const listeners = new Set<Listener>();

const notifyListeners = () => {
  listeners.forEach((listener) => listener());
};

const getIsStandalone = (): boolean => {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    nav.standalone === true
  );
};

const getIsIos = (): boolean => {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)
  );
};

const initPwaListeners = () => {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notifyListeners();
  });
};

// Register immediately at module import so we never miss an early event
initPwaListeners();

export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

export function usePwaInstall() {
  const [canPrompt, setCanPrompt] = useState(() => deferredPrompt !== null);
  const [isInstalled, setIsInstalled] = useState(() => getIsStandalone());
  const isIos = getIsIos();

  useEffect(() => {
    initPwaListeners();

    const syncState = () => {
      setCanPrompt(deferredPrompt !== null);
      setIsInstalled(getIsStandalone());
    };

    listeners.add(syncState);

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayChange = () => setIsInstalled(getIsStandalone());
    mediaQuery.addEventListener('change', handleDisplayChange);

    syncState();

    return () => {
      listeners.delete(syncState);
      mediaQuery.removeEventListener('change', handleDisplayChange);
    };
  }, []);

  const install = useCallback(async (): Promise<InstallOutcome> => {
    if (!deferredPrompt) return 'unavailable';
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      deferredPrompt = null;
      notifyListeners();
      return outcome;
    } catch (err) {
      console.error('PWA install prompt failed:', err);
      deferredPrompt = null;
      notifyListeners();
      return 'unavailable';
    }
  }, []);

  return {
    canPrompt,
    isInstalled,
    isIos,
    install,
  };
}
