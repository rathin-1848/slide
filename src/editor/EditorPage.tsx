import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Minimize2 } from 'lucide-react';
import { usePresentationStore } from '../stores/usePresentationStore';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { SlideCanvas } from '../canvas/SlideCanvas';
import { TopBar } from './TopBar';
import { RibbonToolbar } from './RibbonToolbar';
import { LeftSidebar } from './LeftSidebar';
import { RightPropertiesPanel } from './RightPropertiesPanel';
import { StatusBar } from './StatusBar';
import { ExportModal } from '../components/ExportModal';
import { SettingsModal } from '../components/SettingsModal';
import { ChartEditorModal } from '../components/ChartEditorModal';
import { TableEditorModal } from '../components/TableEditorModal';
import { FindReplaceModal } from '../components/FindReplaceModal';
import { AccessibilityModal } from '../components/AccessibilityModal';
import { SlideMasterModal } from '../components/SlideMasterModal';
import { Modal } from '../components/Modal';
import { unpackPslideFile } from '../exporters/pslidePackage';
import { importPptxFile } from '../importers/pptxImporter';
import { getTransitionStyle } from '../transitions/transitionEngine';
import type { ChartSlideElement, TableSlideElement } from '../types/presentation';
import { uid } from '../templates/templates';

export const EditorPage: React.FC = () => {
  const project = usePresentationStore((s) => s.activeProject);
  const activeSlideId = usePresentationStore((s) => s.activeSlideId);
  const leftSidebarOpen = usePresentationStore((s) => s.leftSidebarOpen);
  const rightPanelOpen = usePresentationStore((s) => s.rightPanelOpen);
  const showNotes = usePresentationStore((s) => s.showNotes);
  const distractionFree = usePresentationStore((s) => s.distractionFree);

  const setLeftSidebarOpen = usePresentationStore((s) => s.setLeftSidebarOpen);
  const setRightPanelOpen = usePresentationStore((s) => s.setRightPanelOpen);
  const toggleDistractionFree = usePresentationStore((s) => s.toggleDistractionFree);
  const setSlideNotes = usePresentationStore((s) => s.setSlideNotes);
  const addElement = usePresentationStore((s) => s.addElement);
  const updateElement = usePresentationStore((s) => s.updateElement);
  const openImportedProject = usePresentationStore((s) => s.openImportedProject);
  const pushToast = usePresentationStore((s) => s.pushToast);

  const [leftWidth, setLeftWidth] = useState(224);
  const [rightWidth, setRightWidth] = useState(268);

  const [showExport, setShowExport] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [showAccessibility, setShowAccessibility] = useState(false);
  const [showSlideMaster, setShowSlideMaster] = useState(false);

  const [chartModal, setChartModal] = useState<{ open: boolean; elementId: string | null }>({
    open: false,
    elementId: null,
  });
  const [tableModal, setTableModal] = useState<{ open: boolean; elementId: string | null }>({
    open: false,
    elementId: null,
  });
  const [croppingElementId, setCroppingElementId] = useState<string | null>(null);
  const [transitionPreviewNonce, setTransitionPreviewNonce] = useState(0);
  const [importWarnings, setImportWarnings] = useState<string[] | null>(null);

  useKeyboardShortcuts(true, () => setShowFindReplace(true));

  const resizingRef = useRef<'left' | 'right' | null>(null);

  const startResize = (side: 'left' | 'right') => {
    resizingRef.current = side;
    const onMove = (ev: MouseEvent) => {
      if (resizingRef.current === 'left') {
        setLeftWidth(Math.min(340, Math.max(170, ev.clientX)));
      } else if (resizingRef.current === 'right') {
        setRightWidth(Math.min(380, Math.max(220, window.innerWidth - ev.clientX)));
      }
    };
    const onUp = () => {
      resizingRef.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  if (!project) return null;

  const activeSlide = project.slides.find((s) => s.id === activeSlideId) || project.slides[0];
  const editingChartEl = activeSlide?.elements.find(
    (e): e is ChartSlideElement => e.id === chartModal.elementId && e.type === 'chart'
  );
  const editingTableEl = activeSlide?.elements.find(
    (e): e is TableSlideElement => e.id === tableModal.elementId && e.type === 'table'
  );

  const handleImportProjectFile = async (file: File) => {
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
          description: `${report.importedSlides} slides parsed locally.`,
          variant: 'success',
        });
      }
    } catch (err) {
      pushToast({
        title: 'Import failed',
        description: err instanceof Error ? err.message : 'Unable to parse presentation file.',
        variant: 'error',
      });
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#F8FAFC] dark:bg-[#0F172A] text-slate-900 dark:text-slate-100">
      {!distractionFree && (
        <>
          <TopBar
            onOpenExport={() => setShowExport(true)}
            onOpenSettings={() => setShowSettings(true)}
          />
          <RibbonToolbar
            onOpenExport={() => setShowExport(true)}
            onOpenChartModal={() => setChartModal({ open: true, elementId: null })}
            onOpenTableModal={() => setTableModal({ open: true, elementId: null })}
            onOpenFindReplace={() => setShowFindReplace(true)}
            onOpenAccessibility={() => setShowAccessibility(true)}
            onOpenSlideMaster={() => setShowSlideMaster(true)}
            onImportProjectFile={(f) => void handleImportProjectFile(f)}
            onPreviewTransition={() => setTransitionPreviewNonce((n) => n + 1)}
          />
        </>
      )}

      {distractionFree && (
        <button
          type="button"
          onClick={toggleDistractionFree}
          className="fixed top-3 right-4 z-40 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/85 text-white text-xs font-medium shadow-lg hover:bg-slate-800"
        >
          <Minimize2 className="w-3.5 h-3.5" /> Exit Focus Mode (Esc)
        </button>
      )}

      {/* Main 3-Column Workspace */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {leftSidebarOpen ? (
          <>
            <LeftSidebar width={leftWidth} />
            <div
              role="separator"
              aria-orientation="vertical"
              onMouseDown={() => startResize('left')}
              className="w-1 cursor-col-resize hover:bg-violet-500/50 transition-colors shrink-0"
            />
          </>
        ) : (
          !distractionFree && (
            <button
              type="button"
              onClick={() => setLeftSidebarOpen(true)}
              aria-label="Expand slides sidebar"
              className="absolute left-2 top-3 z-20 p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )
        )}

        {/* Center Canvas + Speaker Notes */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div
            key={transitionPreviewNonce}
            style={
              transitionPreviewNonce > 0 && activeSlide
                ? getTransitionStyle(activeSlide.transition)
                : undefined
            }
            className="flex-1 min-h-0 flex flex-col overflow-hidden"
          >
            <SlideCanvas
              onEditChart={(id) => setChartModal({ open: true, elementId: id })}
              onEditTable={(id) => setTableModal({ open: true, elementId: id })}
              croppingElementId={croppingElementId}
              onStopCrop={() => setCroppingElementId(null)}
            />
          </div>

          {showNotes && !distractionFree && activeSlide && (
            <div className="h-24 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 flex flex-col shrink-0">
              <label
                htmlFor="speaker-notes-input"
                className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1"
              >
                Speaker Notes — Slide {project.slides.findIndex((s) => s.id === activeSlide.id) + 1}
              </label>
              <textarea
                id="speaker-notes-input"
                value={activeSlide.notes}
                onChange={(e) => setSlideNotes(activeSlide.id, e.target.value)}
                placeholder="Add speaker talking points or cues for presentation mode..."
                className="flex-1 w-full resize-none bg-transparent text-xs text-slate-700 dark:text-slate-200 focus:outline-none"
              />
            </div>
          )}
        </div>

        {rightPanelOpen ? (
          <>
            <div
              role="separator"
              aria-orientation="vertical"
              onMouseDown={() => startResize('right')}
              className="w-1 cursor-col-resize hover:bg-violet-500/50 transition-colors shrink-0"
            />
            <RightPropertiesPanel
              width={rightWidth}
              onEditChart={(id) => setChartModal({ open: true, elementId: id })}
              onEditTable={(id) => setTableModal({ open: true, elementId: id })}
              onStartCrop={(id) => setCroppingElementId(id)}
            />
          </>
        ) : (
          !distractionFree && (
            <button
              type="button"
              onClick={() => setRightPanelOpen(true)}
              aria-label="Expand properties panel"
              className="absolute right-2 top-3 z-20 p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {!distractionFree && <StatusBar />}

      {/* Modals */}
      <ExportModal open={showExport} onClose={() => setShowExport(false)} />
      <SettingsModal open={showSettings} onClose={() => setShowSettings(false)} />
      <FindReplaceModal open={showFindReplace} onClose={() => setShowFindReplace(false)} />
      <AccessibilityModal open={showAccessibility} onClose={() => setShowAccessibility(false)} />
      <SlideMasterModal open={showSlideMaster} onClose={() => setShowSlideMaster(false)} />

      <ChartEditorModal
        open={chartModal.open}
        initialChart={editingChartEl?.chart}
        onClose={() => setChartModal({ open: false, elementId: null })}
        onSave={(chart, previewUrl) => {
          if (editingChartEl) {
            updateElement(editingChartEl.id, {
              name: chart.title || 'Chart',
              chart,
              renderedDataUrl: previewUrl,
            });
          } else {
            addElement({
              id: uid('cht'),
              name: chart.title || 'Chart',
              type: 'chart',
              x: 240,
              y: 110,
              width: 460,
              height: 320,
              rotation: 0,
              opacity: 1,
              locked: false,
              visible: true,
              chart,
              renderedDataUrl: previewUrl,
            });
          }
        }}
      />

      <TableEditorModal
        open={tableModal.open}
        initialTable={editingTableEl?.table}
        onClose={() => setTableModal({ open: false, elementId: null })}
        onSave={(table) => {
          if (editingTableEl) {
            updateElement(editingTableEl.id, { table });
          } else {
            addElement({
              id: uid('tbl'),
              name: 'Table',
              type: 'table',
              x: 220,
              y: 140,
              width: 480,
              height: 240,
              rotation: 0,
              opacity: 1,
              locked: false,
              visible: true,
              table,
            });
          }
        }}
      />

      <Modal
        open={importWarnings !== null}
        onClose={() => setImportWarnings(null)}
        title="PowerPoint Import Notes"
        subtitle="Unsupported OpenXML constructs detected during local conversion."
        maxWidth="max-w-lg"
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
