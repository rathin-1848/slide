import React from 'react';
import {
  Check,
  Download,
  Home,
  Maximize2,
  Minimize2,
  Moon,
  Play,
  Redo2,
  Settings,
  Sun,
  Undo2,
} from 'lucide-react';
import { usePresentationStore } from '../stores/usePresentationStore';
import { BrandLogo, PWAInstallButton } from '../components/BrandLogo';

interface TopBarProps {
  onOpenExport: () => void;
  onOpenSettings: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenExport, onOpenSettings }) => {
  const project = usePresentationStore((s) => s.activeProject);
  const saveStatus = usePresentationStore((s) => s.saveStatus);
  const historyPast = usePresentationStore((s) => s.historyPast);
  const historyFuture = usePresentationStore((s) => s.historyFuture);
  const themeMode = usePresentationStore((s) => s.settings.themeMode);

  const setViewMode = usePresentationStore((s) => s.setViewMode);
  const setProjectTitle = usePresentationStore((s) => s.setProjectTitle);
  const saveNow = usePresentationStore((s) => s.saveNow);
  const undo = usePresentationStore((s) => s.undo);
  const redo = usePresentationStore((s) => s.redo);
  const toggleThemeMode = usePresentationStore((s) => s.toggleThemeMode);

  const [isFullscreen, setIsFullscreen] = React.useState(false);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen denial in restricted iframe contexts
    }
  };

  if (!project) return null;

  return (
    <header className="h-12 px-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4 shrink-0">
      {/* Left: Home + Brand + Title + Save status */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => {
            void saveNow();
            setViewMode('home');
          }}
          title="Back to Paradox Slides Home"
          aria-label="Back to Home"
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
        >
          <Home className="w-4 h-4" />
        </button>

        <BrandLogo compact />

        <input
          type="text"
          aria-label="Presentation Title"
          value={project.title}
          onChange={(e) => setProjectTitle(e.target.value)}
          onBlur={() => void saveNow()}
          className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100 bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-violet-500 focus:outline-none rounded-md px-2 py-1 min-w-[140px] max-w-[260px] truncate"
        />

        <button
          type="button"
          onClick={() => void saveNow()}
          title="Save locally to IndexedDB (Ctrl+S)"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 whitespace-nowrap shrink-0"
        >
          <Check className={`w-3.5 h-3.5 ${saveStatus === 'saved' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}`} />
          <span>
            {saveStatus === 'saving'
              ? 'Saving...'
              : saveStatus === 'unsaved'
                ? 'Unsaved'
                : 'Saved locally'}
          </span>
        </button>
      </div>

      {/* Center/Right: Undo, Redo, Theme, PWA, Download, Present, Fullscreen, Settings */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={undo}
          disabled={historyPast.length === 0}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 transition-colors"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={historyFuture.length === 0}
          title="Redo (Ctrl+Y)"
          aria-label="Redo"
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 transition-colors"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-1" />

        <PWAInstallButton />

        <button
          type="button"
          onClick={() => void toggleThemeMode()}
          title="Toggle Light / Dark theme"
          aria-label="Toggle Light or Dark mode"
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          title="Toggle browser fullscreen"
          aria-label="Toggle Fullscreen"
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings"
          aria-label="Settings"
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Download
        </button>

        <button
          type="button"
          onClick={() => setViewMode('present', true)}
          title="Start Presentation (F5)"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 text-white hover:bg-violet-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          Present
        </button>
      </div>
    </header>
  );
};
