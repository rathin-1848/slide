import React, { useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  BarChart3,
  Bold,
  Calendar,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Download,
  EyeOff,
  FilePlus2,
  FolderOpen,
  Grid3X3,
  Hash,
  Image as ImageIcon,
  Italic,
  Layout,
  Link,
  List,
  ListOrdered,
  Maximize,
  MessageSquareText,
  Music,
  Paintbrush,
  Palette,
  Play,
  Plus,
  Replace,
  Ruler,
  Save,
  Scissors,
  Shapes,
  Sparkles,
  Strikethrough,
  Subscript,
  Superscript,
  Table,
  Type,
  Underline,
  Video,
} from 'lucide-react';
import { usePresentationStore } from '../stores/usePresentationStore';
import type {
  AnimationDirection,
  AnimationEffect,
  RibbonTab,
  ShapeKind,
  SlideLayoutType,
  TextSlideElement,
  TransitionEffect,
} from '../types/presentation';
import { TEMPLATES, uid } from '../templates/templates';
import { OBJECT_ANIMATIONS } from '../animations/animationEngine';
import { SLIDE_TRANSITIONS } from '../transitions/transitionEngine';

interface RibbonToolbarProps {
  onOpenExport: () => void;
  onOpenChartModal: () => void;
  onOpenTableModal: () => void;
  onOpenFindReplace: () => void;
  onOpenAccessibility: () => void;
  onOpenSlideMaster: () => void;
  onImportProjectFile: (file: File) => void;
  onPreviewTransition: () => void;
}

const BUNDLED_FONTS = [
  'Plus Jakarta Sans',
  'DM Sans',
  'Outfit',
  'Bricolage Grotesque',
  'Playfair Display',
  'Lora',
  'JetBrains Mono',
  'Georgia',
  'Arial',
  'Verdana',
  'Trebuchet MS',
  'Times New Roman',
  'Courier New',
];

const SHAPE_OPTIONS: { kind: ShapeKind; label: string }[] = [
  { kind: 'rectangle', label: 'Rectangle' },
  { kind: 'roundedRectangle', label: 'Rounded Rect' },
  { kind: 'circle', label: 'Circle' },
  { kind: 'ellipse', label: 'Ellipse' },
  { kind: 'triangle', label: 'Triangle' },
  { kind: 'diamond', label: 'Diamond' },
  { kind: 'star', label: 'Star' },
  { kind: 'arrowRight', label: 'Arrow Right' },
  { kind: 'arrowLeft', label: 'Arrow Left' },
  { kind: 'arrowUp', label: 'Arrow Up' },
  { kind: 'arrowDown', label: 'Arrow Down' },
  { kind: 'line', label: 'Line' },
  { kind: 'speechBubble', label: 'Speech Bubble' },
  { kind: 'flowchartProcess', label: 'Flow: Process' },
  { kind: 'flowchartDecision', label: 'Flow: Decision' },
  { kind: 'flowchartTerminator', label: 'Flow: Terminator' },
  { kind: 'flowchartDatabase', label: 'Flow: Database' },
];

const ICON_PRESETS: { name: string; path: string }[] = [
  { name: 'Shield', path: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' },
  { name: 'Zap', path: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z' },
  { name: 'Target', path: 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 6a4 4 0 1 1-4 4 4 4 0 0 1 4-4z' },
  { name: 'Globe', path: 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm-9 10h18M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z' },
  { name: 'Layers', path: 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5' },
  { name: 'TrendingUp', path: 'M23 6l-9.5 9.5-5-5L1 18' },
];

const LAYOUT_OPTIONS: { layout: SlideLayoutType; label: string }[] = [
  { layout: 'title', label: 'Title Slide' },
  { layout: 'titleAndContent', label: 'Title & Content' },
  { layout: 'twoColumn', label: 'Two Column' },
  { layout: 'sectionHeader', label: 'Section Header' },
  { layout: 'comparison', label: 'Comparison' },
  { layout: 'caption', label: 'Caption Focus' },
  { layout: 'blank', label: 'Blank Slide' },
];

const TABS: { id: RibbonTab; label: string }[] = [
  { id: 'file', label: 'File' },
  { id: 'home', label: 'Home' },
  { id: 'insert', label: 'Insert' },
  { id: 'design', label: 'Design' },
  { id: 'transitions', label: 'Transitions' },
  { id: 'animations', label: 'Animations' },
  { id: 'slideshow', label: 'Slide Show' },
  { id: 'review', label: 'Review' },
  { id: 'view', label: 'View' },
];

export const RibbonToolbar: React.FC<RibbonToolbarProps> = ({
  onOpenExport,
  onOpenChartModal,
  onOpenTableModal,
  onOpenFindReplace,
  onOpenAccessibility,
  onOpenSlideMaster,
  onImportProjectFile,
  onPreviewTransition,
}) => {
  const project = usePresentationStore((s) => s.activeProject);
  const activeSlideId = usePresentationStore((s) => s.activeSlideId);
  const selectedElementIds = usePresentationStore((s) => s.selectedElementIds);
  const activeRibbonTab = usePresentationStore((s) => s.activeRibbonTab);
  const customFonts = usePresentationStore((s) => s.customFonts);
  const formatPainterStyle = usePresentationStore((s) => s.formatPainterStyle);
  const showGrid = usePresentationStore((s) => s.showGrid);
  const showRulers = usePresentationStore((s) => s.showRulers);
  const snapToGrid = usePresentationStore((s) => s.snapToGrid);
  const snapToGuides = usePresentationStore((s) => s.snapToGuides);
  const showNotes = usePresentationStore((s) => s.showNotes);
  const distractionFree = usePresentationStore((s) => s.distractionFree);

  const setActiveRibbonTab = usePresentationStore((s) => s.setActiveRibbonTab);
  const createBlank = usePresentationStore((s) => s.createBlank);
  const saveNow = usePresentationStore((s) => s.saveNow);
  const setViewMode = usePresentationStore((s) => s.setViewMode);
  const addSlide = usePresentationStore((s) => s.addSlide);
  const addElement = usePresentationStore((s) => s.addElement);
  const updateElement = usePresentationStore((s) => s.updateElement);
  const copySelectedElements = usePresentationStore((s) => s.copySelectedElements);
  const cutSelectedElements = usePresentationStore((s) => s.cutSelectedElements);
  const pasteElements = usePresentationStore((s) => s.pasteElements);
  const captureFormatPainter = usePresentationStore((s) => s.captureFormatPainter);
  const setSlideBackground = usePresentationStore((s) => s.setSlideBackground);
  const setSlideTransition = usePresentationStore((s) => s.setSlideTransition);
  const toggleHideSlide = usePresentationStore((s) => s.toggleHideSlide);
  const applyTheme = usePresentationStore((s) => s.applyTheme);
  const updateMaster = usePresentationStore((s) => s.updateMaster);
  const toggleGrid = usePresentationStore((s) => s.toggleGrid);
  const toggleRulers = usePresentationStore((s) => s.toggleRulers);
  const toggleSnapToGrid = usePresentationStore((s) => s.toggleSnapToGrid);
  const toggleSnapToGuides = usePresentationStore((s) => s.toggleSnapToGuides);
  const toggleNotes = usePresentationStore((s) => s.toggleNotes);
  const toggleDistractionFree = usePresentationStore((s) => s.toggleDistractionFree);
  const triggerFitToScreen = usePresentationStore((s) => s.triggerFitToScreen);
  const setLeftSidebarOpen = usePresentationStore((s) => s.setLeftSidebarOpen);
  const setRightPanelOpen = usePresentationStore((s) => s.setRightPanelOpen);
  const pushToast = usePresentationStore((s) => s.pushToast);

  const [showLayoutsMenu, setShowLayoutsMenu] = useState(false);
  const [showShapesMenu, setShowShapesMenu] = useState(false);
  const [showIconsMenu, setShowIconsMenu] = useState(false);
  const [hyperlinkInput, setHyperlinkInput] = useState('');
  const [showLinkPop, setShowLinkPop] = useState(false);
  const [gradFrom, setGradFrom] = useState('#7C3AED');
  const [gradTo, setGradTo] = useState('#4F46E5');
  const [gradAngle, setGradAngle] = useState(135);

  if (!project) return null;

  const activeSlide = project.slides.find((s) => s.id === activeSlideId);
  const selectedEl = activeSlide?.elements.find((e) => e.id === selectedElementIds[0]);
  const selectedText = selectedEl?.type === 'text' ? selectedEl : null;

  const allFonts = [...BUNDLED_FONTS, ...customFonts.map((f) => f.family)];

  const insertTextBox = () => {
    addElement({
      id: uid('txt'),
      name: 'Text Box',
      type: 'text',
      text: 'Double-click to edit text',
      x: 160,
      y: 160,
      width: 420,
      height: 80,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fontFamily: project.theme.bodyFont || 'Plus Jakarta Sans',
      fontSize: 22,
      fontWeight: 'normal',
      fontStyle: 'normal',
      underline: false,
      linethrough: false,
      color: project.theme.textPrimary || '#0F172A',
      textAlign: 'left',
      lineHeight: 1.3,
      charSpacing: 0,
      listType: 'none',
      scriptMode: 'normal',
      padding: 8,
    });
  };

  const insertShape = (kind: ShapeKind) => {
    const isLine = kind === 'line';
    addElement({
      id: uid('shp'),
      name: kind,
      type: 'shape',
      shapeKind: kind,
      x: 240,
      y: 160,
      width: isLine ? 280 : 180,
      height: isLine ? 12 : 120,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: project.theme.primary || '#7C3AED',
      stroke: isLine ? project.theme.primary || '#7C3AED' : 'transparent',
      strokeWidth: isLine ? 4 : 0,
      cornerRadius: kind === 'roundedRectangle' ? 14 : 0,
    });
    setShowShapesMenu(false);
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const w = Math.min(440, img.naturalWidth || 320);
        const h = Math.round(w * ((img.naturalHeight || 240) / Math.max(1, img.naturalWidth || 320)));
        addElement({
          id: uid('img'),
          name: file.name.replace(/\.[^.]+$/, ''),
          type: 'image',
          src,
          alt: file.name,
          x: Math.round((project.dimensions.width - w) / 2),
          y: Math.round((project.dimensions.height - h) / 2),
          width: w,
          height: h,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          borderColor: 'transparent',
          borderWidth: 0,
          cornerRadius: 0,
        });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleMediaFile = (e: React.ChangeEvent<HTMLInputElement>, mediaType: 'audio' | 'video') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      addElement({
        id: uid('med'),
        name: file.name,
        type: 'media',
        x: 220,
        y: 140,
        width: mediaType === 'video' ? 420 : 320,
        height: mediaType === 'video' ? 240 : 88,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        media: {
          mediaType,
          dataUrl: String(reader.result || ''),
          fileName: file.name,
        },
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleBackgroundImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeSlide) return;
    const reader = new FileReader();
    reader.onload = () => {
      setSlideBackground(activeSlide.id, {
        type: 'image',
        src: String(reader.result || ''),
        opacity: 1,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const updateSelectedText = (patch: Partial<TextSlideElement>) => {
    if (!selectedText) return;
    updateElement(selectedText.id, patch);
  };

  const btnCls =
    'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0';
  const iconBtnCls = (active = false) =>
    `p-1.5 rounded-md transition-colors ${
      active
        ? 'bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300'
        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
    }`;

  return (
    <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 select-none">
      {/* Ribbon Tab Headers */}
      <nav
        aria-label="Editor ribbon tabs"
        className="px-3 flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 overflow-x-auto"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeRibbonTab === t.id}
            onClick={() => setActiveRibbonTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeRibbonTab === t.id
                ? 'border-violet-600 text-violet-700 dark:text-violet-300'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* Ribbon Tool Strip */}
      <div className="px-3 py-1.5 min-h-[44px] flex flex-wrap items-center gap-1.5 bg-slate-50/70 dark:bg-slate-900/50">
        {activeRibbonTab === 'file' && (
          <>
            <button type="button" onClick={() => void createBlank()} className={btnCls}>
              <FilePlus2 className="w-3.5 h-3.5 text-violet-600" /> New Presentation
            </button>
            <label className={`${btnCls} cursor-pointer`}>
              <FolderOpen className="w-3.5 h-3.5 text-indigo-600" /> Open (.pslide / .pptx)
              <input
                type="file"
                accept=".pslide,.pptx"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportProjectFile(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                void saveNow();
                pushToast({ title: 'Saved locally to IndexedDB', variant: 'success' });
              }}
              className={btnCls}
            >
              <Save className="w-3.5 h-3.5" /> Save Locally
            </button>
            <button type="button" onClick={onOpenExport} className={btnCls}>
              <Download className="w-3.5 h-3.5" /> Export / Download
            </button>
            <button type="button" onClick={onOpenSlideMaster} className={btnCls}>
              <Layout className="w-3.5 h-3.5" /> Slide Master &amp; Size
            </button>
          </>
        )}

        {activeRibbonTab === 'home' && (
          <>
            {/* New Slide & Layouts */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowLayoutsMenu((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-violet-600 text-white hover:bg-violet-700 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" /> New Slide
              </button>
              {showLayoutsMenu && (
                <div className="absolute left-0 top-full mt-1 z-40 w-48 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl py-1">
                  {LAYOUT_OPTIONS.map((opt) => (
                    <button
                      key={opt.layout}
                      type="button"
                      onClick={() => {
                        addSlide(opt.layout, true);
                        setShowLayoutsMenu(false);
                      }}
                      className="w-full px-3 py-1.5 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />

            <button type="button" onClick={cutSelectedElements} title="Cut" aria-label="Cut" className={iconBtnCls()}>
              <Scissors className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={copySelectedElements} title="Copy" aria-label="Copy" className={iconBtnCls()}>
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={pasteElements} title="Paste" aria-label="Paste" className={iconBtnCls()}>
              <ClipboardPaste className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={captureFormatPainter}
              title="Format Painter"
              aria-label="Format Painter"
              className={iconBtnCls(Boolean(formatPainterStyle))}
            >
              <Paintbrush className="w-3.5 h-3.5" />
            </button>

            <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />

            <button type="button" onClick={insertTextBox} className={btnCls}>
              <Type className="w-3.5 h-3.5 text-violet-600" /> Text Box
            </button>

            <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />

            {/* Font Family & Size */}
            <select
              aria-label="Font family"
              disabled={!selectedText}
              value={selectedText?.fontFamily || 'Plus Jakarta Sans'}
              onChange={(e) => updateSelectedText({ fontFamily: e.target.value })}
              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs max-w-[140px] disabled:opacity-45"
            >
              {allFonts.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <input
              type="number"
              aria-label="Font size"
              min={8}
              max={160}
              disabled={!selectedText}
              value={selectedText?.fontSize || 20}
              onChange={(e) =>
                updateSelectedText({ fontSize: Math.max(8, Number(e.target.value) || 16) })
              }
              className="w-14 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs tabular-nums disabled:opacity-45"
            />

            <button
              type="button"
              disabled={!selectedText}
              onClick={() =>
                updateSelectedText({
                  fontWeight: selectedText?.fontWeight === 'bold' ? 'normal' : 'bold',
                })
              }
              title="Bold"
              aria-label="Bold"
              className={iconBtnCls(selectedText?.fontWeight === 'bold')}
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!selectedText}
              onClick={() =>
                updateSelectedText({
                  fontStyle: selectedText?.fontStyle === 'italic' ? 'normal' : 'italic',
                })
              }
              title="Italic"
              aria-label="Italic"
              className={iconBtnCls(selectedText?.fontStyle === 'italic')}
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!selectedText}
              onClick={() => updateSelectedText({ underline: !selectedText?.underline })}
              title="Underline"
              aria-label="Underline"
              className={iconBtnCls(Boolean(selectedText?.underline))}
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!selectedText}
              onClick={() => updateSelectedText({ linethrough: !selectedText?.linethrough })}
              title="Strikethrough"
              aria-label="Strikethrough"
              className={iconBtnCls(Boolean(selectedText?.linethrough))}
            >
              <Strikethrough className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!selectedText}
              onClick={() =>
                updateSelectedText({
                  scriptMode: selectedText?.scriptMode === 'superscript' ? 'normal' : 'superscript',
                })
              }
              title="Superscript"
              aria-label="Superscript"
              className={iconBtnCls(selectedText?.scriptMode === 'superscript')}
            >
              <Superscript className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!selectedText}
              onClick={() =>
                updateSelectedText({
                  scriptMode: selectedText?.scriptMode === 'subscript' ? 'normal' : 'subscript',
                })
              }
              title="Subscript"
              aria-label="Subscript"
              className={iconBtnCls(selectedText?.scriptMode === 'subscript')}
            >
              <Subscript className="w-3.5 h-3.5" />
            </button>

            <label title="Text Color" className="inline-flex items-center gap-1 text-[11px] px-1">
              <span className="font-semibold">A</span>
              <input
                type="color"
                aria-label="Text color"
                disabled={!selectedText}
                value={selectedText?.color || '#0F172A'}
                onChange={(e) => updateSelectedText({ color: e.target.value })}
                className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
              />
            </label>

            <label title="Highlight Color" className="inline-flex items-center gap-1 text-[11px] px-1">
              <span className="px-1 rounded bg-amber-200 text-slate-900 font-semibold">H</span>
              <input
                type="color"
                aria-label="Text highlight color"
                disabled={!selectedText}
                value={selectedText?.highlightColor || '#FEF08A'}
                onChange={(e) => updateSelectedText({ highlightColor: e.target.value })}
                className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
              />
            </label>

            <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />

            <button
              type="button"
              disabled={!selectedText}
              onClick={() => updateSelectedText({ textAlign: 'left' })}
              aria-label="Align text left"
              className={iconBtnCls(selectedText?.textAlign === 'left')}
            >
              <AlignLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!selectedText}
              onClick={() => updateSelectedText({ textAlign: 'center' })}
              aria-label="Align text center"
              className={iconBtnCls(selectedText?.textAlign === 'center')}
            >
              <AlignCenter className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!selectedText}
              onClick={() => updateSelectedText({ textAlign: 'right' })}
              aria-label="Align text right"
              className={iconBtnCls(selectedText?.textAlign === 'right')}
            >
              <AlignRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!selectedText}
              onClick={() => updateSelectedText({ textAlign: 'justify' })}
              aria-label="Justify text"
              className={iconBtnCls(selectedText?.textAlign === 'justify')}
            >
              <AlignJustify className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              disabled={!selectedText}
              onClick={() =>
                updateSelectedText({
                  listType: selectedText?.listType === 'bullet' ? 'none' : 'bullet',
                })
              }
              title="Bulleted list"
              aria-label="Bulleted list"
              className={iconBtnCls(selectedText?.listType === 'bullet')}
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!selectedText}
              onClick={() =>
                updateSelectedText({
                  listType: selectedText?.listType === 'numbered' ? 'none' : 'numbered',
                })
              }
              title="Numbered list"
              aria-label="Numbered list"
              className={iconBtnCls(selectedText?.listType === 'numbered')}
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </button>
          </>
        )}

        {activeRibbonTab === 'insert' && (
          <>
            <button type="button" onClick={insertTextBox} className={btnCls}>
              <Type className="w-3.5 h-3.5 text-violet-600" /> Text Box
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowShapesMenu((v) => !v);
                  setShowIconsMenu(false);
                }}
                className={btnCls}
              >
                <Shapes className="w-3.5 h-3.5 text-indigo-600" /> Shapes
              </button>
              {showShapesMenu && (
                <div className="absolute left-0 top-full mt-1 z-40 w-64 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-2 grid grid-cols-2 gap-1">
                  {SHAPE_OPTIONS.map((sh) => (
                    <button
                      key={sh.kind}
                      type="button"
                      onClick={() => insertShape(sh.kind)}
                      className="px-2.5 py-1.5 text-left text-xs rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <label className={`${btnCls} cursor-pointer`}>
              <ImageIcon className="w-3.5 h-3.5 text-emerald-600" /> Image
              <input type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
            </label>

            <button type="button" onClick={onOpenTableModal} className={btnCls}>
              <Table className="w-3.5 h-3.5 text-amber-600" /> Table
            </button>

            <button type="button" onClick={onOpenChartModal} className={btnCls}>
              <BarChart3 className="w-3.5 h-3.5 text-violet-600" /> Chart
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowIconsMenu((v) => !v);
                  setShowShapesMenu(false);
                }}
                className={btnCls}
              >
                <Sparkles className="w-3.5 h-3.5 text-pink-600" /> Icons
              </button>
              {showIconsMenu && (
                <div className="absolute left-0 top-full mt-1 z-40 w-44 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-1.5 space-y-0.5">
                  {ICON_PRESETS.map((ic) => (
                    <button
                      key={ic.name}
                      type="button"
                      onClick={() => {
                        addElement({
                          id: uid('icn'),
                          name: ic.name,
                          type: 'icon',
                          iconName: ic.name,
                          svgPath: ic.path,
                          color: project.theme.primary,
                          x: 380,
                          y: 200,
                          width: 64,
                          height: 64,
                          rotation: 0,
                          opacity: 1,
                          locked: false,
                          visible: true,
                        });
                        setShowIconsMenu(false);
                      }}
                      className="w-full px-2.5 py-1.5 text-left text-xs rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {ic.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                disabled={!selectedEl}
                onClick={() => {
                  setHyperlinkInput(selectedEl?.hyperlink || 'https://');
                  setShowLinkPop((v) => !v);
                }}
                className={`${btnCls} disabled:opacity-45`}
              >
                <Link className="w-3.5 h-3.5" /> Hyperlink
              </button>
              {showLinkPop && selectedEl && (
                <div className="absolute left-0 top-full mt-1 z-40 w-64 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-3 space-y-2">
                  <input
                    type="url"
                    value={hyperlinkInput}
                    onChange={(e) => setHyperlinkInput(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowLinkPop(false)}
                      className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateElement(selectedEl.id, { hyperlink: hyperlinkInput.trim() || undefined });
                        setShowLinkPop(false);
                        pushToast({ title: 'Hyperlink updated', variant: 'success' });
                      }}
                      className="px-2.5 py-1 text-xs rounded bg-violet-600 text-white"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => updateMaster({ showSlideNumbers: !project.master.showSlideNumbers })}
              className={btnCls}
            >
              <Hash className="w-3.5 h-3.5" /> Slide #
            </button>
            <button
              type="button"
              onClick={() => updateMaster({ showDate: !project.master.showDate })}
              className={btnCls}
            >
              <Calendar className="w-3.5 h-3.5" /> Date &amp; Time
            </button>
            <button type="button" onClick={onOpenSlideMaster} className={btnCls}>
              <Layout className="w-3.5 h-3.5" /> Header &amp; Footer
            </button>

            <label className={`${btnCls} cursor-pointer`}>
              <Music className="w-3.5 h-3.5" /> Audio
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => handleMediaFile(e, 'audio')}
                className="hidden"
              />
            </label>
            <label className={`${btnCls} cursor-pointer`}>
              <Video className="w-3.5 h-3.5" /> Video
              <input
                type="file"
                accept="video/*"
                onChange={(e) => handleMediaFile(e, 'video')}
                className="hidden"
              />
            </label>
          </>
        )}

        {activeRibbonTab === 'design' && activeSlide && (
          <>
            <div className="flex items-center gap-1.5 text-xs">
              <Palette className="w-3.5 h-3.5 text-violet-600" />
              <span className="font-medium">Theme:</span>
              <select
                aria-label="Select design theme"
                value={project.theme.id}
                onChange={(e) => {
                  const found = TEMPLATES.find((t) => t.theme.id === e.target.value);
                  if (found) applyTheme(found.theme, true);
                }}
                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs max-w-[160px]"
              >
                {TEMPLATES.slice(0, 12).map((t) => (
                  <option key={t.id} value={t.theme.id}>
                    {t.theme.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />

            <label className="inline-flex items-center gap-1.5 text-xs">
              Solid Bg
              <input
                type="color"
                value={activeSlide.background.type === 'solid' ? activeSlide.background.color : '#FFFFFF'}
                onChange={(e) =>
                  setSlideBackground(activeSlide.id, { type: 'solid', color: e.target.value })
                }
                className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
              />
            </label>

            <div className="inline-flex items-center gap-1.5 text-xs">
              <span>Gradient</span>
              <input
                type="color"
                value={gradFrom}
                onChange={(e) => setGradFrom(e.target.value)}
                className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
              />
              <input
                type="color"
                value={gradTo}
                onChange={(e) => setGradTo(e.target.value)}
                className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
              />
              <input
                type="number"
                min={0}
                max={360}
                value={gradAngle}
                onChange={(e) => setGradAngle(Number(e.target.value) || 135)}
                className="w-12 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs tabular-nums"
              />
              <button
                type="button"
                onClick={() =>
                  setSlideBackground(activeSlide.id, {
                    type: 'gradient',
                    from: gradFrom,
                    to: gradTo,
                    angle: gradAngle,
                  })
                }
                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Apply Gradient
              </button>
            </div>

            <label className={`${btnCls} cursor-pointer`}>
              <ImageIcon className="w-3.5 h-3.5" /> Bg Image
              <input type="file" accept="image/*" onChange={handleBackgroundImageFile} className="hidden" />
            </label>

            <button
              type="button"
              onClick={() => setSlideBackground(activeSlide.id, activeSlide.background, true)}
              className={btnCls}
            >
              Apply Bg to All
            </button>

            <button type="button" onClick={onOpenSlideMaster} className={btnCls}>
              <Layout className="w-3.5 h-3.5" /> Dimensions ({project.dimensions.aspectRatio})
            </button>
          </>
        )}

        {activeRibbonTab === 'transitions' && activeSlide && (
          <>
            <div className="flex flex-wrap items-center gap-1">
              {SLIDE_TRANSITIONS.map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  title={tr.description}
                  onClick={() =>
                    setSlideTransition(activeSlide.id, {
                      effect: tr.id as TransitionEffect,
                      duration: activeSlide.transition.duration || 500,
                    })
                  }
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    activeSlide.transition.effect === tr.id
                      ? 'bg-violet-600 text-white border-violet-600'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tr.label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs ml-2">
              Duration (ms)
              <input
                type="number"
                min={150}
                max={3000}
                step={50}
                value={activeSlide.transition.duration}
                onChange={(e) =>
                  setSlideTransition(activeSlide.id, {
                    ...activeSlide.transition,
                    duration: Math.max(150, Number(e.target.value) || 500),
                  })
                }
                className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs tabular-nums"
              />
            </label>

            <button type="button" onClick={onPreviewTransition} className={btnCls}>
              <Play className="w-3.5 h-3.5 text-violet-600" /> Preview
            </button>

            <button
              type="button"
              onClick={() => {
                setSlideTransition(activeSlide.id, activeSlide.transition, true);
                pushToast({ title: 'Transition applied to all slides', variant: 'success' });
              }}
              className={btnCls}
            >
              Apply to All
            </button>
          </>
        )}

        {activeRibbonTab === 'animations' && (
          <>
            {!selectedEl ? (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Select any object on the slide canvas to configure entrance, emphasis, or exit animations.
              </span>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="inline-flex items-center gap-1.5">
                  Effect
                  <select
                    value={selectedEl.animation?.effect || 'none'}
                    onChange={(e) =>
                      updateElement(selectedEl.id, {
                        animation: {
                          effect: e.target.value as AnimationEffect,
                          duration: selectedEl.animation?.duration ?? 600,
                          delay: selectedEl.animation?.delay ?? 0,
                          direction: selectedEl.animation?.direction ?? 'bottom',
                          order: selectedEl.animation?.order ?? 1,
                          trigger: selectedEl.animation?.trigger ?? 'onClick',
                        },
                      })
                    }
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    {OBJECT_ANIMATIONS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label} {a.pptxSupported ? '' : '(Paradox native)'}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="inline-flex items-center gap-1.5">
                  Direction
                  <select
                    value={selectedEl.animation?.direction || 'bottom'}
                    onChange={(e) =>
                      updateElement(selectedEl.id, {
                        animation: {
                          ...(selectedEl.animation || {
                            effect: 'flyIn',
                            duration: 600,
                            delay: 0,
                            order: 1,
                            trigger: 'onClick',
                          }),
                          direction: e.target.value as AnimationDirection,
                        },
                      })
                    }
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="left">From Left</option>
                    <option value="right">From Right</option>
                    <option value="top">From Top</option>
                    <option value="bottom">From Bottom</option>
                    <option value="center">Center</option>
                  </select>
                </label>

                <label className="inline-flex items-center gap-1.5">
                  Duration (ms)
                  <input
                    type="number"
                    min={150}
                    max={4000}
                    step={50}
                    value={selectedEl.animation?.duration ?? 600}
                    onChange={(e) =>
                      updateElement(selectedEl.id, {
                        animation: {
                          ...(selectedEl.animation || {
                            effect: 'fadeIn',
                            delay: 0,
                            direction: 'bottom',
                            order: 1,
                            trigger: 'onClick',
                          }),
                          duration: Math.max(150, Number(e.target.value) || 600),
                        },
                      })
                    }
                    className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                  />
                </label>

                <label className="inline-flex items-center gap-1.5">
                  Delay (ms)
                  <input
                    type="number"
                    min={0}
                    max={5000}
                    step={50}
                    value={selectedEl.animation?.delay ?? 0}
                    onChange={(e) =>
                      updateElement(selectedEl.id, {
                        animation: {
                          ...(selectedEl.animation || {
                            effect: 'fadeIn',
                            duration: 600,
                            direction: 'bottom',
                            order: 1,
                            trigger: 'onClick',
                          }),
                          delay: Math.max(0, Number(e.target.value) || 0),
                        },
                      })
                    }
                    className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                  />
                </label>

                <label className="inline-flex items-center gap-1.5">
                  Order
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={selectedEl.animation?.order ?? 1}
                    onChange={(e) =>
                      updateElement(selectedEl.id, {
                        animation: {
                          ...(selectedEl.animation || {
                            effect: 'fadeIn',
                            duration: 600,
                            delay: 0,
                            direction: 'bottom',
                            trigger: 'onClick',
                          }),
                          order: Math.max(1, Number(e.target.value) || 1),
                        },
                      })
                    }
                    className="w-12 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                  />
                </label>
              </div>
            )}
          </>
        )}

        {activeRibbonTab === 'slideshow' && (
          <>
            <button
              type="button"
              onClick={() => setViewMode('present', true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-violet-600 text-white hover:bg-violet-700"
            >
              <Play className="w-3.5 h-3.5 fill-current" /> From Beginning (F5)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('present', false)}
              className={btnCls}
            >
              <Play className="w-3.5 h-3.5" /> From Current Slide
            </button>
            {activeSlide && (
              <button
                type="button"
                onClick={() => toggleHideSlide(activeSlide.id)}
                className={btnCls}
              >
                <EyeOff className="w-3.5 h-3.5" /> {activeSlide.hidden ? 'Unhide Slide' : 'Hide Slide'}
              </button>
            )}
            <button type="button" onClick={onOpenSlideMaster} className={btnCls}>
              <Layout className="w-3.5 h-3.5" /> Slide Master Setup
            </button>
          </>
        )}

        {activeRibbonTab === 'review' && (
          <>
            <button type="button" onClick={onOpenFindReplace} className={btnCls}>
              <Replace className="w-3.5 h-3.5 text-violet-600" /> Find &amp; Replace (Ctrl+F)
            </button>
            <button type="button" onClick={onOpenAccessibility} className={btnCls}>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Accessibility Checker
            </button>
            <button type="button" onClick={toggleNotes} className={btnCls}>
              <MessageSquareText className="w-3.5 h-3.5" /> {showNotes ? 'Hide Speaker Notes' : 'Show Speaker Notes'}
            </button>
          </>
        )}

        {activeRibbonTab === 'view' && (
          <>
            <button type="button" onClick={triggerFitToScreen} className={btnCls}>
              <Maximize className="w-3.5 h-3.5" /> Fit to Screen
            </button>
            <button type="button" onClick={toggleGrid} className={iconBtnCls(showGrid)}>
              <Grid3X3 className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={toggleGrid} className={btnCls}>
              {showGrid ? 'Hide Gridlines' : 'Show Gridlines'}
            </button>
            <button type="button" onClick={toggleRulers} className={btnCls}>
              <Ruler className="w-3.5 h-3.5" /> {showRulers ? 'Hide Rulers' : 'Show Rulers'}
            </button>
            <button type="button" onClick={toggleSnapToGrid} className={btnCls}>
              Snap to Grid: {snapToGrid ? 'On' : 'Off'}
            </button>
            <button type="button" onClick={toggleSnapToGuides} className={btnCls}>
              Smart Guides: {snapToGuides ? 'On' : 'Off'}
            </button>
            <button type="button" onClick={() => setLeftSidebarOpen(true)} className={btnCls}>
              Show Slides Panel
            </button>
            <button type="button" onClick={() => setRightPanelOpen(true)} className={btnCls}>
              Show Properties
            </button>
            <button type="button" onClick={toggleDistractionFree} className={btnCls}>
              {distractionFree ? 'Exit Distraction-Free' : 'Distraction-Free Mode'}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
