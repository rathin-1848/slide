import React, { useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { Modal } from './Modal';

export const BrandLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-2.5 shrink-0 select-none">
      <svg
        className="w-7 h-7 shrink-0"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="psBrandLogoGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="9" fill="url(#psBrandLogoGrad)" />
        <rect x="7" y="9" width="16" height="12" rx="2.5" fill="#FFFFFF" fillOpacity="0.26" />
        <rect x="11" y="13" width="18" height="14" rx="2.5" fill="#FFFFFF" />
        <rect x="14" y="16.5" width="8" height="2" rx="1" fill="#7C3AED" />
        <rect x="14" y="20" width="12" height="1.5" rx="0.75" fill="#6366F1" fillOpacity="0.55" />
      </svg>
      {!compact && (
        <span className="font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
          Paradox Slides
        </span>
      )}
    </div>
  );
};

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/60 transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Install Offline
        </button>
        <Modal
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Install Paradox Slides on iOS"
          maxWidth="max-w-sm"
        >
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <p>1. Tap the Share button in Safari&apos;s toolbar.</p>
            <p>2. Scroll down and select Add to Home Screen.</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All slides remain stored locally on your device.
            </p>
          </div>
        </Modal>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-9 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Local IndexedDB &amp; cached assets active</span>
    </div>
  );
};
