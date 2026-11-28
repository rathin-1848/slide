import React, { useMemo, useState } from 'react';
import {
  Copy,
  FilePlus2,
  FolderOpen,
  History,
  Info,
  Moon,
  Pencil,
  Plus,
  Search,
  Settings,
  Sun,
  Trash2,
} from 'lucide-react';
import { usePresentationStore } from '../stores/usePresentationStore';
import { TEMPLATES, TEMPLATE_CATEGORIES } from '../templates/templates';
import { SlideThumbnail } from '../canvas/SlideThumbnail';
import { BrandLogo, PWAInstallButton } from '../components/BrandLogo';
import { SettingsModal } from '../components/SettingsModal';
import { AboutModal } from '../components/AboutModal';
import { unpackPslideFile } from '../exporters/pslidePackage';
import { importPptxFile } from '../importers/pptxImporter';
import { Modal } from '../components/Modal';

export const HomePage: React.FC = () => {
  const projects = usePresentationStore((s) => s.projects);
  const themeMode = usePresentationStore((s) => s.settings.themeMode);
  const recoveryCandidate = usePresentationStore((s) => s.recoveryCandidate);

  const createBlank = usePresentationStore((s) => s.createBlank);
  const createFromTemplate = usePresentationStore((s) => s.createFromTemplate);
  const openProjectById = usePresentationStore((s) => s.openProjectById);
  const openImportedProject = usePresentationStore((s) => s.openImportedProject);
  const renameProjectInLibrary = usePresentationStore((s) => s.renameProjectInLibrary);
  const duplicateProjectInLibrary = usePresentationStore((s) => s.duplicateProjectInLibrary);
  const deleteProjectInLibrary = usePresentationStore((s) => s.deleteProjectInLibrary);
  const recoverSession = usePresentationStore((s) => s.recoverSession);
  const dismissRecovery = usePresentationStore((s) => s.dismissRecovery);
  const toggleThemeMode = usePresentationStore((s) => s.toggleThemeMode);
  const pushToast = usePresentationStore((s) => s.pushToast);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showSettings, setShowSettings] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [importWarnings, setImportWarnings] = useState<string[] | null>(null);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => p.title.toLowerCase().includes(q));
  }, [projects, searchQuery]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TEMPLATES.filter((t) => {
      const catMatch = selectedCategory === 'All' || t.category === selectedCategory;
      const qMatch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [selectedCategory, searchQuery]);

  const handleOpenFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      if (file.name.toLowerCase().endsWith('.pslide')) {
        const imported = await unpackPslideFile(buf);
        await openImportedProject(imported);
        pushToast({ title: 'Opened .pslide project', description: imported.title, variant: 'success' });
      } else if (file.name.toLowerCase().endsWith('.pptx')) {
        const report = await importPptxFile(buf, file.name);
        await openImportedProject(report.project);
        if (report.unsupportedWarnings.length > 0) {
          setImportWarnings(report.unsupportedWarnings);
        }
        pushToast({
          title: 'Imported .pptx presentation',
          description: `${report.importedSlides} slides loaded locally.`,
          variant: 'success',
        });
      }
    } catch (err) {
      pushToast({
        title: 'Unable to open file',
        description: err instanceof Error ? err.message : 'Unsupported or corrupted file.',
        variant: 'error',
      });
    }
    e.target.value = '';
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0F172A] text-slate-900 dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a href="#/" className="shrink-0">
            <BrandLogo />
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#templates"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Templates
            </a>
            <a
              href="#recent"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Recent
            </a>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={() => setShowAbout(true)}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              About Paradox Orbit
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void createBlank()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-violet-600 text-white hover:bg-violet-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Create New Presentation
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 space-y-12">
        {/* Session Recovery Prompt if applicable */}
        {recoveryCandidate && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <History className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              <div className="text-xs">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Unsaved local session recovery available: &ldquo;{recoveryCandidate.project.title}&rdquo;
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  Captured {new Date(recoveryCandidate.savedAt).toLocaleString()}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void dismissRecovery()}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={() => void recoverSession()}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700"
              >
                Recover Session
              </button>
            </div>
          </div>
        )}

        {/* Hero & Quick Start */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              Paradox Orbit · Local-First Presentation Studio
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12] [text-wrap:balance]">
              Create. Present. Inspire.
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Design crisp slide decks, interactive charts, and animated presentations completely inside your browser. Saved privately on your device with offline support and instant PowerPoint &amp; PDF export.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void createBlank('Untitled Presentation', '16:9')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-violet-600 text-white hover:bg-violet-700 transition-colors"
              >
                <FilePlus2 className="w-4 h-4" />
                Blank Presentation (16:9)
              </button>
              <button
                type="button"
                onClick={() => void createBlank('Standard Presentation', '4:3')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Blank 4:3
              </button>
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer">
                <FolderOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Open Existing Project
                <input
                  type="file"
                  accept=".pslide,.pptx"
                  onChange={handleOpenFile}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Utility & Search Card */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Workspace Controls
              </span>
              <div className="flex items-center gap-2">
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={() => void toggleThemeMode()}
                  aria-label="Toggle Light or Dark mode"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  {themeMode === 'dark' ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-400" /> Light Mode
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5 text-indigo-600" /> Dark Mode
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="search"
                aria-label="Search presentations and templates"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search recent presentations or templates..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-800">
              <span>Saved on device: <strong className="text-slate-900 dark:text-slate-100 tabular-nums">{projects.length}</strong></span>
              <span>Bundled templates: <strong className="text-slate-900 dark:text-slate-100 tabular-nums">{TEMPLATES.length}</strong></span>
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="inline-flex items-center gap-1 text-violet-600 dark:text-violet-400 hover:underline font-medium"
              >
                <Settings className="w-3.5 h-3.5" /> Storage &amp; Fonts
              </button>
            </div>
          </div>
        </section>

        {/* Recent Presentations (IndexedDB) */}
        <section id="recent" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Recent Presentations
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {filteredProjects.length} local {filteredProjects.length === 1 ? 'deck' : 'decks'}
            </span>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {projects.length === 0
                  ? 'No saved presentations on this device yet.'
                  : 'No presentations match your search.'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Create a blank presentation, open a .pslide / .pptx file, or choose a template below to get started.
              </p>
              {projects.length === 0 && (
                <button
                  type="button"
                  onClick={() => void createBlank()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-violet-600 text-white hover:bg-violet-700"
                >
                  <Plus className="w-3.5 h-3.5" /> Create First Presentation
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredProjects.map((pres) => (
                <div
                  key={pres.id}
                  className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:border-violet-400 dark:hover:border-violet-600 transition-colors flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => void openProjectById(pres.id)}
                    className="p-2.5 bg-slate-50 dark:bg-slate-950/60 text-left w-full"
                  >
                    {pres.slides[0] && (
                      <SlideThumbnail slide={pres.slides[0]} dimensions={pres.dimensions} />
                    )}
                  </button>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      {renamingId === pres.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void renameProjectInLibrary(pres.id, renameValue);
                            setRenamingId(null);
                          }}
                        >
                          <input
                            type="text"
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onBlur={() => {
                              void renameProjectInLibrary(pres.id, renameValue);
                              setRenamingId(null);
                            }}
                            autoFocus
                            className="w-full px-2 py-1 rounded border border-violet-500 bg-white dark:bg-slate-800 text-sm font-semibold"
                          />
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void openProjectById(pres.id)}
                          className="text-left font-semibold text-sm text-slate-900 dark:text-slate-100 hover:text-violet-600 dark:hover:text-violet-400 truncate block w-full"
                        >
                          {pres.title}
                        </button>
                      )}
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="tabular-nums">{pres.slides.length} slides</span>
                        <span aria-hidden="true">·</span>
                        <span>{new Date(pres.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(pres.id);
                          setRenameValue(pres.title);
                        }}
                        aria-label={`Rename '${pres.title}'`}
                        title="Rename"
                        className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void duplicateProjectInLibrary(pres.id)}
                        aria-label={`Duplicate '${pres.title}'`}
                        title="Duplicate"
                        className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteProjectInLibrary(pres.id)}
                        aria-label={`Delete '${pres.title}'`}
                        title="Delete"
                        className="p-1.5 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Template Gallery (22 templates) */}
        <section id="templates" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Presentation Template Gallery
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {TEMPLATES.length} locally bundled multi-slide templates across 15+ domains.
              </p>
            </div>
          </div>

          {/* Interactive Category Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            {TEMPLATE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-violet-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredTemplates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => void createFromTemplate(tpl)}
                className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:border-violet-500 dark:hover:border-violet-500 transition-colors flex flex-col"
              >
                <div className="p-2.5 bg-slate-50 dark:bg-slate-950/60 w-full">
                  <SlideThumbnail
                    slide={{ ...tpl.slides[0], id: tpl.id }}
                    dimensions={{ width: 960, height: 540, aspectRatio: '16:9' }}
                  />
                </div>
                <div className="p-3.5 space-y-1 flex-1">
                  <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 group-hover:text-violet-600 dark:group-hover:text-violet-400">
                    {tpl.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {tpl.category} · {tpl.slides.length} slides
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 pt-1">
                    {tpl.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>© 2026 Paradox Orbit. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setShowAbout(true)}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
            >
              <Info className="w-3.5 h-3.5" /> About Paradox Orbit
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
            >
              <Settings className="w-3.5 h-3.5" /> Settings
            </button>
          </div>
        </div>
      </footer>

      <SettingsModal open={showSettings} onClose={() => setShowSettings(false)} />
      <AboutModal open={showAbout} onClose={() => setShowAbout(false)} />

      <Modal
        open={importWarnings !== null}
        onClose={() => setImportWarnings(null)}
        title="PowerPoint Import Notes"
        subtitle="Unsupported OpenXML elements detected during local import."
      >
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
          {importWarnings?.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      </Modal>
    </div>
  );
};
