import React from 'react';
import { Grid3X3, Maximize, MessageSquareText, ZoomIn, ZoomOut } from 'lucide-react';
import { usePresentationStore } from '../stores/usePresentationStore';

export const StatusBar: React.FC = () => {
  const project = usePresentationStore((s) => s.activeProject);
  const activeSlideId = usePresentationStore((s) => s.activeSlideId);
  const zoom = usePresentationStore((s) => s.zoom);
  const showGrid = usePresentationStore((s) => s.showGrid);
  const showNotes = usePresentationStore((s) => s.showNotes);
  const saveStatus = usePresentationStore((s) => s.saveStatus);

  const setZoom = usePresentationStore((s) => s.setZoom);
  const triggerFitToScreen = usePresentationStore((s) => s.triggerFitToScreen);
  const toggleGrid = usePresentationStore((s) => s.toggleGrid);
  const toggleNotes = usePresentationStore((s) => s.toggleNotes);

  if (!project) return null;

  const currentIdx = Math.max(
    0,
    project.slides.findIndex((s) => s.id === activeSlideId)
  );

  return (
    <footer className="h-8 px-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 shrink-0 select-none">
      <div className="flex items-center gap-4">
        <span className="font-mono tabular-nums">
          Slide {currentIdx + 1} of {project.slides.length}
        </span>
        <span className="hidden sm:inline text-slate-400 dark:text-slate-500">|</span>
        <span className="hidden sm:inline">
          {saveStatus === 'saving'
            ? 'IndexedDB: Saving...'
            : saveStatus === 'unsaved'
              ? 'IndexedDB: Pending...'
              : 'IndexedDB: Synced locally'}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggleNotes}
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${
            showNotes ? 'text-violet-600 dark:text-violet-400 font-medium' : ''
          }`}
        >
          <MessageSquareText className="w-3.5 h-3.5" />
          Notes
        </button>

        <button
          type="button"
          onClick={toggleGrid}
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${
            showGrid ? 'text-violet-600 dark:text-violet-400 font-medium' : ''
          }`}
        >
          <Grid3X3 className="w-3.5 h-3.5" />
          Grid
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom(zoom - 0.1)}
            aria-label="Zoom out"
            className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <input
            type="range"
            aria-label="Zoom percentage"
            min={25}
            max={200}
            value={Math.round(zoom * 100)}
            onChange={(e) => setZoom(Number(e.target.value) / 100)}
            className="w-20 accent-violet-600"
          />
          <button
            type="button"
            onClick={() => setZoom(zoom + 0.1)}
            aria-label="Zoom in"
            className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <span className="w-10 text-right font-mono tabular-nums">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={triggerFitToScreen}
            title="Fit slide to screen"
            aria-label="Fit to screen"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Maximize className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
};
