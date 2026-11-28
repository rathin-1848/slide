import React from 'react';
import { usePresentationStore } from '../stores/usePresentationStore';
import { Modal } from './Modal';

interface SlideMasterModalProps {
  open: boolean;
  onClose: () => void;
}

export const SlideMasterModal: React.FC<SlideMasterModalProps> = ({ open, onClose }) => {
  const project = usePresentationStore((s) => s.activeProject);
  const updateMaster = usePresentationStore((s) => s.updateMaster);
  const setProjectDimensions = usePresentationStore((s) => s.setProjectDimensions);

  if (!project) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Slide Master & Page Setup"
      subtitle="Configure headers/footers, slide numbers, dates, and canvas aspect ratio."
      maxWidth="max-w-lg"
    >
      <div className="space-y-5 text-xs">
        <div className="space-y-2.5">
          <h3 className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Slide Dimensions
          </h3>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setProjectDimensions({ width: 960, height: 540, aspectRatio: '16:9' })}
              className={`px-3 py-2 rounded-lg border font-medium ${
                project.dimensions.aspectRatio === '16:9'
                  ? 'bg-violet-600 text-white border-violet-600'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              Widescreen 16:9
            </button>
            <button
              type="button"
              onClick={() => setProjectDimensions({ width: 960, height: 720, aspectRatio: '4:3' })}
              className={`px-3 py-2 rounded-lg border font-medium ${
                project.dimensions.aspectRatio === '4:3'
                  ? 'bg-violet-600 text-white border-violet-600'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              Standard 4:3
            </button>
            <button
              type="button"
              onClick={() => setProjectDimensions({ width: 1080, height: 1080, aspectRatio: 'custom' })}
              className={`px-3 py-2 rounded-lg border font-medium ${
                project.dimensions.aspectRatio === 'custom'
                  ? 'bg-violet-600 text-white border-violet-600'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              Square 1:1
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <label className="block">
              <span className="text-slate-500 dark:text-slate-400">Width (px)</span>
              <input
                type="number"
                min={320}
                max={2400}
                value={project.dimensions.width}
                onChange={(e) =>
                  setProjectDimensions({
                    ...project.dimensions,
                    aspectRatio: 'custom',
                    width: Math.max(320, Number(e.target.value) || 960),
                  })
                }
                className="mt-1 w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-slate-500 dark:text-slate-400">Height (px)</span>
              <input
                type="number"
                min={240}
                max={2000}
                value={project.dimensions.height}
                onChange={(e) =>
                  setProjectDimensions({
                    ...project.dimensions,
                    aspectRatio: 'custom',
                    height: Math.max(240, Number(e.target.value) || 540),
                  })
                }
                className="mt-1 w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
              />
            </label>
          </div>
        </div>

        <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
          <h3 className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Master Headers &amp; Footers
          </h3>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={project.master.showSlideNumbers}
              onChange={(e) => updateMaster({ showSlideNumbers: e.target.checked })}
              className="accent-violet-600"
            />
            Show slide numbers
          </label>
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={project.master.showFooter}
                onChange={(e) => updateMaster({ showFooter: e.target.checked })}
                className="accent-violet-600"
              />
              Show footer text
            </label>
            {project.master.showFooter && (
              <input
                type="text"
                value={project.master.footerText}
                onChange={(e) => updateMaster({ footerText: e.target.value })}
                placeholder="Footer text..."
                className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            )}
          </div>
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={project.master.showDate}
                onChange={(e) => updateMaster({ showDate: e.target.checked })}
                className="accent-violet-600"
              />
              Show date on slides
            </label>
            {project.master.showDate && (
              <input
                type="text"
                value={project.master.dateText}
                onChange={(e) => updateMaster({ dateText: e.target.value })}
                placeholder="Date text..."
                className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
