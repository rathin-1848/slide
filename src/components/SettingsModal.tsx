import React, { useEffect, useState } from 'react';
import { AlertTriangle, HardDrive, Moon, Plus, Sun, Trash2, Upload } from 'lucide-react';
import { usePresentationStore } from '../stores/usePresentationStore';
import { getStorageUsageInfo, type StorageUsageInfo } from '../storage/indexedDb';
import { PARADOX_ECOSYSTEM_CAPABILITIES } from '../utils/ecosystem';
import { uid } from '../templates/templates';
import { Modal } from './Modal';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose }) => {
  const settings = usePresentationStore((s) => s.settings);
  const updateSettings = usePresentationStore((s) => s.updateSettings);
  const customFonts = usePresentationStore((s) => s.customFonts);
  const uploadCustomFont = usePresentationStore((s) => s.uploadCustomFont);
  const removeCustomFont = usePresentationStore((s) => s.removeCustomFont);
  const pushToast = usePresentationStore((s) => s.pushToast);

  const [storage, setStorage] = useState<StorageUsageInfo | null>(null);
  const [newColor, setNewColor] = useState('#7C3AED');

  useEffect(() => {
    if (open) {
      void getStorageUsageInfo().then(setStorage);
    }
  }, [open, customFonts.length]);

  const handleFontUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      const family = file.name.replace(/\.(ttf|otf|woff2?|TTF|OTF|WOFF2?)$/, '');
      await uploadCustomFont({
        id: uid('font'),
        family,
        fileName: file.name,
        dataUrl,
        createdAt: Date.now(),
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const addCustomColor = () => {
    const palette = settings.customPalettes[0] || [];
    if (palette.includes(newColor.toUpperCase())) return;
    const updated = [[...palette, newColor.toUpperCase()], ...settings.customPalettes.slice(1)];
    void updateSettings({ customPalettes: updated });
    pushToast({ title: 'Color added to custom palette', variant: 'success' });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Paradox Slides Settings"
      subtitle="Local-first preferences, custom fonts, palettes, and IndexedDB storage."
      maxWidth="max-w-2xl"
    >
      <div className="space-y-6 text-sm">
        {/* Theme & Defaults */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Appearance &amp; Editor Defaults
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">Interface Theme</span>
              <button
                type="button"
                onClick={() =>
                  void updateSettings({
                    themeMode: settings.themeMode === 'dark' ? 'light' : 'dark',
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {settings.themeMode === 'dark' ? (
                  <>
                    <Moon className="w-3.5 h-3.5 text-violet-400" /> Dark
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-500" /> Light
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">Default Aspect Ratio</span>
              <select
                value={settings.defaultAspectRatio}
                onChange={(e) =>
                  void updateSettings({
                    defaultAspectRatio: e.target.value as '16:9' | '4:3',
                  })
                }
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              >
                <option value="16:9">Widescreen (16:9)</option>
                <option value="4:3">Standard (4:3)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Custom Fonts */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Local Custom Fonts (.ttf, .otf, .woff, .woff2)
            </h3>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-medium cursor-pointer hover:bg-violet-700">
              <Upload className="w-3.5 h-3.5" />
              Upload Font
              <input
                type="file"
                accept=".ttf,.otf,.woff,.woff2"
                onChange={handleFontUpload}
                className="hidden"
              />
            </label>
          </div>
          {customFonts.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No custom fonts uploaded yet. Built-in bundled fonts remain available offline.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800">
              {customFonts.map((f) => (
                <div key={f.id} className="flex items-center justify-between px-3 py-2 text-xs">
                  <div>
                    <span className="font-medium text-slate-900 dark:text-slate-100">{f.family}</span>
                    <span className="ml-2 text-slate-400">{f.fileName}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeCustomFont(f.id)}
                    aria-label={`Remove font ${f.family}`}
                    className="p-1 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Custom Color Palette */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Custom Color Palette
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            {(settings.customPalettes[0] || []).map((c) => (
              <span
                key={c}
                title={c}
                style={{ backgroundColor: c }}
                className="w-6 h-6 rounded-md border border-slate-300 dark:border-slate-700 inline-block"
              />
            ))}
            <div className="flex items-center gap-1.5 ml-2">
              <input
                type="color"
                value={newColor}
                onChange={(e) => setNewColor(e.target.value)}
                className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
              />
              <button
                type="button"
                onClick={addCustomColor}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Plus className="w-3 h-3" /> Add
              </button>
            </div>
          </div>
        </section>

        {/* IndexedDB Storage Info & Warning */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Device Storage (IndexedDB)
          </h3>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                <HardDrive className="w-4 h-4 text-violet-600" />
                Local Presentations: <strong className="tabular-nums">{storage?.projectCount ?? 0}</strong>
              </span>
              <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {storage ? formatBytes(storage.estimatedBytes) : '...'}
                {storage?.quotaBytes ? ` / ${formatBytes(storage.quotaBytes)}` : ''}
              </span>
            </div>
            <div className="flex items-start gap-2 rounded-md bg-amber-50 dark:bg-amber-950/30 p-2.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                All presentations are stored exclusively on this device. Clearing browser site data or IndexedDB will permanently erase unsaved backups — export important decks as <strong>.pslide</strong> or <strong>.pptx</strong>.
              </span>
            </div>
          </div>
        </section>

        {/* Paradox Orbit Ecosystem Architecture */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Paradox Orbit Ecosystem Readiness
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {PARADOX_ECOSYSTEM_CAPABILITIES.map((svc) => (
              <div
                key={svc.id}
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs"
              >
                <div className="font-semibold text-slate-800 dark:text-slate-200">{svc.name}</div>
                <div className="text-slate-500 dark:text-slate-400 mt-0.5">{svc.description}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </Modal>
  );
};
