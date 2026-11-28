import React from 'react';
import { ShieldCheck, WifiOff, Layers } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { Modal } from './Modal';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ open, onClose }) => {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="About Paradox Orbit"
      subtitle="Paradox Slides — Create. Present. Inspire."
      maxWidth="max-w-lg"
    >
      <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
          <BrandLogo />
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            By Paradox Orbit
          </span>
        </div>

        <p className="text-xs leading-relaxed">
          Paradox Slides is a local-first, privacy-focused presentation studio built to run completely inside your web browser. Presentations, media assets, and custom fonts remain on your device in IndexedDB with zero mandatory accounts or cloud tracking.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
            <ShieldCheck className="w-4 h-4 text-violet-600" />
            <div className="font-semibold text-slate-900 dark:text-slate-100">Private by Design</div>
            <p className="text-slate-500 dark:text-slate-400">Zero external servers or telemetry.</p>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
            <WifiOff className="w-4 h-4 text-indigo-600" />
            <div className="font-semibold text-slate-900 dark:text-slate-100">Offline PWA</div>
            <p className="text-slate-500 dark:text-slate-400">Works seamlessly without internet.</p>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
            <Layers className="w-4 h-4 text-emerald-600" />
            <div className="font-semibold text-slate-900 dark:text-slate-100">Open Formats</div>
            <p className="text-slate-500 dark:text-slate-400">Export .pptx, .pdf, PNG/ZIP &amp; .pslide.</p>
          </div>
        </div>

        <p className="text-xs text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
          © 2026 Paradox Orbit. All rights reserved.
        </p>
      </div>
    </Modal>
  );
};
