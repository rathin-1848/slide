import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActiveSelection, Canvas, type FabricObject, type Textbox } from 'fabric';
import {
  Copy,
  Crop,
  Group as GroupIcon,
  Lock,
  Scissors,
  Trash2,
  Ungroup,
  Unlock,
} from 'lucide-react';
import { usePresentationStore } from '../stores/usePresentationStore';
import {
  applySlideBackgroundToCanvas,
  createFabricObjectFromElement,
  stripListPrefix,
} from './shapeFactory';
import { computeSmartSnap, snapValueToGrid, type SnapGuide } from '../utils/geometry';
import type { ImageSlideElement, SlideElement } from '../types/presentation';
import { uid } from '../templates/templates';

interface SlideCanvasProps {
  onEditChart: (elementId: string) => void;
  onEditTable: (elementId: string) => void;
  croppingElementId: string | null;
  onStopCrop: () => void;
}

type TaggedFabricObject = FabricObject & { data?: { elementId: string } };

export const SlideCanvas: React.FC<SlideCanvasProps> = ({
  onEditChart,
  onEditTable,
  croppingElementId,
  onStopCrop,
}) => {
  const project = usePresentationStore((s) => s.activeProject);
  const activeSlideId = usePresentationStore((s) => s.activeSlideId);
  const selectedElementIds = usePresentationStore((s) => s.selectedElementIds);
  const zoom = usePresentationStore((s) => s.zoom);
  const fitNonce = usePresentationStore((s) => s.fitNonce);
  const showGrid = usePresentationStore((s) => s.showGrid);
  const showRulers = usePresentationStore((s) => s.showRulers);
  const snapToGrid = usePresentationStore((s) => s.snapToGrid);
  const snapToGuides = usePresentationStore((s) => s.snapToGuides);
  const settings = usePresentationStore((s) => s.settings);
  const formatPainterStyle = usePresentationStore((s) => s.formatPainterStyle);

  const setZoom = usePresentationStore((s) => s.setZoom);
  const setSelectedElements = usePresentationStore((s) => s.setSelectedElements);
  const updateElement = usePresentationStore((s) => s.updateElement);
  const updateMultipleElements = usePresentationStore((s) => s.updateMultipleElements);
  const addElement = usePresentationStore((s) => s.addElement);
  const applyFormatPainterTo = usePresentationStore((s) => s.applyFormatPainterTo);
  const copySelectedElements = usePresentationStore((s) => s.copySelectedElements);
  const cutSelectedElements = usePresentationStore((s) => s.cutSelectedElements);
  const duplicateSelectedElements = usePresentationStore((s) => s.duplicateSelectedElements);
  const deleteSelectedElements = usePresentationStore((s) => s.deleteSelectedElements);
  const bringLayer = usePresentationStore((s) => s.bringLayer);
  const groupSelectedElements = usePresentationStore((s) => s.groupSelectedElements);
  const ungroupSelectedElements = usePresentationStore((s) => s.ungroupSelectedElements);
  const toggleLockSelectedElements = usePresentationStore((s) => s.toggleLockSelectedElements);
  const pushToast = usePresentationStore((s) => s.pushToast);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const isSyncingFromStoreRef = useRef(false);
  const isEditingTextRef = useRef(false);

  const [guides, setGuides] = useState<SnapGuide[]>([]);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [cropBox, setCropBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  const activeSlide = project?.slides.find((s) => s.id === activeSlideId) || null;
  const slideW = project?.dimensions.width || 960;
  const slideH = project?.dimensions.height || 540;

  // Fit-to-screen calculation
  const computeFitZoom = useCallback(() => {
    const container = wrapperRef.current;
    if (!container) return;
    const availW = Math.max(320, container.clientWidth - 72);
    const availH = Math.max(220, container.clientHeight - 72);
    const nextZoom = Math.min(availW / slideW, availH / slideH, 1.35);
    setZoom(Math.round(nextZoom * 100) / 100);
  }, [slideW, slideH, setZoom]);

  useEffect(() => {
    computeFitZoom();
  }, [fitNonce, slideW, slideH, computeFitZoom]);

  // Initialize Fabric.Canvas once
  useEffect(() => {
    const el = canvasElRef.current;
    if (!el) return;

    const fc = new Canvas(el, {
      preserveObjectStacking: true,
      selection: true,
      stopContextMenu: true,
      fireRightClick: true,
    });
    fabricRef.current = fc;

    return () => {
      void fc.dispose();
      fabricRef.current = null;
    };
  }, []);

  // Keep canvas zoom & viewport dimensions synced
  useEffect(() => {
    const fc = fabricRef.current;
    if (!fc) return;
    fc.setDimensions({ width: Math.round(slideW * zoom), height: Math.round(slideH * zoom) });
    fc.setZoom(zoom);
    fc.requestRenderAll();
  }, [slideW, slideH, zoom]);

  // Wire Fabric events
  useEffect(() => {
    const fc = fabricRef.current;
    if (!fc) return;

    const getIdsFromTargets = (targets: FabricObject[]): string[] =>
      targets
        .map((t) => (t as TaggedFabricObject).data?.elementId)
        .filter((id): id is string => Boolean(id));

    const handleSelection = () => {
      if (isSyncingFromStoreRef.current) return;
      const activeObjs = fc.getActiveObjects();
      const ids = getIdsFromTargets(activeObjs);
      setSelectedElements(ids);

      const fp = usePresentationStore.getState().formatPainterStyle;
      if (fp && ids.length === 1) {
        applyFormatPainterTo(ids[0]);
      }
    };

    const handleSelectionCleared = () => {
      if (isSyncingFromStoreRef.current) return;
      setSelectedElements([]);
    };

    const handleMoving = (opt: { target?: FabricObject }) => {
      const target = opt.target;
      if (!target) return;
      const store = usePresentationStore.getState();
      const slide = store.activeProject?.slides.find((s) => s.id === store.activeSlideId);
      if (!slide) return;

      const tId = (target as TaggedFabricObject).data?.elementId;
      const w = target.getScaledWidth();
      const h = target.getScaledHeight();
      let x = target.left ?? 0;
      let y = target.top ?? 0;

      if (store.snapToGrid) {
        const gs = store.settings.gridSize || 20;
        x = snapValueToGrid(x, gs);
        y = snapValueToGrid(y, gs);
      }

      if (store.snapToGuides && tId) {
        const others = slide.elements
          .filter((e) => e.id !== tId && e.visible)
          .map((e) => ({ id: e.id, x: e.x, y: e.y, width: e.width, height: e.height }));
        const snap = computeSmartSnap({ id: tId, x, y, width: w, height: h }, others, slideW, slideH, 7);
        x = snap.x;
        y = snap.y;
        setGuides(snap.guides);
      } else {
        setGuides([]);
      }

      target.set({ left: x, top: y });
    };

    const handleModified = (opt: { target?: FabricObject }) => {
      setGuides([]);
      const target = opt.target;
      if (!target || isSyncingFromStoreRef.current) return;

      const store = usePresentationStore.getState();
      const slide = store.activeProject?.slides.find((s) => s.id === store.activeSlideId);
      if (!slide) return;

      if (target instanceof ActiveSelection) {
        const patches: Record<string, Partial<SlideElement>> = {};
        const groupMatrix = target.calcTransformMatrix();
        for (const child of target.getObjects()) {
          const id = (child as TaggedFabricObject).data?.elementId;
          if (!id) continue;
          const rect = child.getBoundingRect();
          patches[id] = {
            x: Math.round(rect.left / zoom),
            y: Math.round(rect.top / zoom),
            width: Math.max(12, Math.round(child.getScaledWidth() * (target.scaleX || 1))),
            height: Math.max(8, Math.round(child.getScaledHeight() * (target.scaleY || 1))),
          };
          void groupMatrix;
        }
        updateMultipleElements(patches);
        return;
      }

      const id = (target as TaggedFabricObject).data?.elementId;
      if (!id) return;
      const existing = slide.elements.find((e) => e.id === id);
      if (!existing) return;

      const nextW = Math.max(16, Math.round(target.getScaledWidth()));
      const nextH = Math.max(8, Math.round(target.getScaledHeight()));
      const nextX = Math.round(target.left ?? existing.x);
      const nextY = Math.round(target.top ?? existing.y);
      const nextRot = Math.round(target.angle ?? 0);

      if (existing.type === 'text') {
        const tb = target as Textbox;
        // Preserve textbox width cleanly without distorting font scale
        const newWidth = Math.max(40, Math.round((tb.width || existing.width) * (tb.scaleX || 1)));
        const newHeight = Math.max(24, Math.round((tb.height || existing.height) * (tb.scaleY || 1)));
        tb.set({ scaleX: 1, scaleY: 1, width: newWidth });
        updateElement(id, {
          x: nextX,
          y: nextY,
          width: newWidth,
          height: newHeight,
          rotation: nextRot,
        });
      } else {
        updateElement(id, {
          x: nextX,
          y: nextY,
          width: nextW,
          height: nextH,
          rotation: nextRot,
        });
      }
    };

    const handleTextEntered = () => {
      isEditingTextRef.current = true;
    };

    const handleTextExited = (opt: { target?: FabricObject }) => {
      isEditingTextRef.current = false;
      const tb = opt.target as (Textbox & TaggedFabricObject) | undefined;
      const id = tb?.data?.elementId;
      if (!tb || !id) return;
      const rawText = stripListPrefix(tb.text || '');
      updateElement(id, {
        text: rawText,
        height: Math.max(28, Math.round(tb.height || 60)),
      });
    };

    const handleDblClick = (opt: { target?: FabricObject }) => {
      const id = (opt.target as TaggedFabricObject | undefined)?.data?.elementId;
      if (!id) return;
      const slide = usePresentationStore
        .getState()
        .activeProject?.slides.find((s) => s.id === usePresentationStore.getState().activeSlideId);
      const el = slide?.elements.find((e) => e.id === id);
      if (!el) return;
      if (el.type === 'chart') onEditChart(el.id);
      if (el.type === 'table') onEditTable(el.id);
    };

    const handleMouseDown = (opt: { e: MouseEvent | PointerEvent | TouchEvent; target?: FabricObject }) => {
      setContextMenu(null);
      const me = opt.e as MouseEvent;
      if (me.button === 2) {
        const id = (opt.target as TaggedFabricObject | undefined)?.data?.elementId;
        if (id) {
          setSelectedElements([id]);
          setContextMenu({ x: me.clientX, y: me.clientY });
        }
      }
    };

    fc.on('selection:created', handleSelection);
    fc.on('selection:updated', handleSelection);
    fc.on('selection:cleared', handleSelectionCleared);
    fc.on('object:moving', handleMoving);
    fc.on('object:modified', handleModified);
    fc.on('text:editing:entered', handleTextEntered);
    fc.on('text:editing:exited', handleTextExited);
    fc.on('mouse:dblclick', handleDblClick);
    fc.on('mouse:down', handleMouseDown);

    return () => {
      fc.off('selection:created', handleSelection);
      fc.off('selection:updated', handleSelection);
      fc.off('selection:cleared', handleSelectionCleared);
      fc.off('object:moving', handleMoving);
      fc.off('object:modified', handleModified);
      fc.off('text:editing:entered', handleTextEntered);
      fc.off('text:editing:exited', handleTextExited);
      fc.off('mouse:dblclick', handleDblClick);
      fc.off('mouse:down', handleMouseDown);
    };
  }, [
    slideW,
    slideH,
    zoom,
    setSelectedElements,
    updateElement,
    updateMultipleElements,
    applyFormatPainterTo,
    onEditChart,
    onEditTable,
  ]);

  // Render active slide elements & background onto Fabric canvas
  useEffect(() => {
    const fc = fabricRef.current;
    if (!fc || !activeSlide || isEditingTextRef.current) return;

    let cancelled = false;

    const renderSlide = async () => {
      isSyncingFromStoreRef.current = true;
      try {
        const isDarkSlide =
          (activeSlide.background.type === 'solid' &&
            ['#0F172A', '#1E293B', '#09090B', '#18181B'].includes(
              activeSlide.background.color.toUpperCase()
            )) ||
          activeSlide.background.type === 'gradient';

        fc.clear();
        await applySlideBackgroundToCanvas(fc, activeSlide, slideW, slideH);
        if (cancelled) return;

        for (const el of activeSlide.elements) {
          const obj = await createFabricObjectFromElement(el, isDarkSlide);
          if (cancelled) return;
          if (obj) fc.add(obj);
        }

        // Restore selection
        const currentSel = usePresentationStore.getState().selectedElementIds;
        if (currentSel.length === 1) {
          const found = fc
            .getObjects()
            .find((o) => (o as TaggedFabricObject).data?.elementId === currentSel[0]);
          if (found) fc.setActiveObject(found);
        } else if (currentSel.length > 1) {
          const found = fc
            .getObjects()
            .filter((o) => currentSel.includes((o as TaggedFabricObject).data?.elementId || ''));
          if (found.length > 1) {
            fc.setActiveObject(new ActiveSelection(found, { canvas: fc }));
          }
        }

        fc.requestRenderAll();
      } finally {
        isSyncingFromStoreRef.current = false;
      }
    };

    void renderSlide();
    return () => {
      cancelled = true;
    };
  }, [activeSlide, slideW, slideH]);

  // Sync external selection changes (e.g. clicking in Layers panel) to Fabric
  useEffect(() => {
    const fc = fabricRef.current;
    if (!fc || isEditingTextRef.current) return;
    const currentFabricIds = fc
      .getActiveObjects()
      .map((o) => (o as TaggedFabricObject).data?.elementId);

    const same =
      currentFabricIds.length === selectedElementIds.length &&
      currentFabricIds.every((id, i) => id === selectedElementIds[i]);
    if (same) return;

    isSyncingFromStoreRef.current = true;
    try {
      fc.discardActiveObject();
      if (selectedElementIds.length === 1) {
        const match = fc
          .getObjects()
          .find((o) => (o as TaggedFabricObject).data?.elementId === selectedElementIds[0]);
        if (match) fc.setActiveObject(match);
      } else if (selectedElementIds.length > 1) {
        const matches = fc
          .getObjects()
          .filter((o) => selectedElementIds.includes((o as TaggedFabricObject).data?.elementId || ''));
        if (matches.length > 1) {
          fc.setActiveObject(new ActiveSelection(matches, { canvas: fc }));
        }
      }
      fc.requestRenderAll();
    } finally {
      isSyncingFromStoreRef.current = false;
    }
  }, [selectedElementIds]);

  // Setup image crop box when croppingElementId is active
  const croppingEl = activeSlide?.elements.find(
    (e): e is ImageSlideElement => e.id === croppingElementId && e.type === 'image'
  );

  useEffect(() => {
    if (croppingEl) {
      setCropBox({
        left: croppingEl.x + 20,
        top: croppingEl.y + 20,
        width: Math.max(40, croppingEl.width - 40),
        height: Math.max(40, croppingEl.height - 40),
      });
    } else {
      setCropBox(null);
    }
  }, [croppingElementId, croppingEl?.id]);

  const applyCrop = () => {
    if (!croppingEl || !cropBox) return;
    const imgEl = new Image();
    imgEl.onload = () => {
      const natW = imgEl.naturalWidth || croppingEl.width;
      const natH = imgEl.naturalHeight || croppingEl.height;
      const scaleX = natW / croppingEl.width;
      const scaleY = natH / croppingEl.height;
      const relX = Math.max(0, cropBox.left - croppingEl.x);
      const relY = Math.max(0, cropBox.top - croppingEl.y);

      updateElement(croppingEl.id, {
        x: Math.round(cropBox.left),
        y: Math.round(cropBox.top),
        width: Math.round(cropBox.width),
        height: Math.round(cropBox.height),
        cropX: Math.round(relX * scaleX),
        cropY: Math.round(relY * scaleY),
        cropWidth: Math.max(20, Math.round(cropBox.width * scaleX)),
        cropHeight: Math.max(20, Math.round(cropBox.height * scaleY)),
      });
      onStopCrop();
      pushToast({ title: 'Image cropped', variant: 'success' });
    };
    imgEl.src = croppingEl.src;
  };

  // Handle drag-and-drop image files onto canvas
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    const imgFile = files.find((f) => f.type.startsWith('image/'));
    if (!imgFile) return;

    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const maxW = 420;
        const ratio = img.naturalHeight / Math.max(1, img.naturalWidth);
        const w = Math.min(maxW, img.naturalWidth || 320);
        const h = Math.round(w * ratio);
        addElement({
          id: uid('img'),
          name: imgFile.name.replace(/\.[^.]+$/, ''),
          type: 'image',
          src,
          alt: imgFile.name,
          x: Math.round((slideW - w) / 2),
          y: Math.round((slideH - h) / 2),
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
    reader.readAsDataURL(imgFile);
  };

  const scaledW = Math.round(slideW * zoom);
  const scaledH = Math.round(slideH * zoom);
  const gridPx = (settings.gridSize || 20) * zoom;

  const selectedEl = activeSlide?.elements.find((e) => e.id === selectedElementIds[0]);

  return (
    <div
      ref={wrapperRef}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      onClick={() => setContextMenu(null)}
      className={`relative flex-1 overflow-auto flex items-center justify-center bg-slate-200/75 dark:bg-slate-950 p-6 select-none ${
        formatPainterStyle ? 'cursor-crosshair' : ''
      }`}
    >
      {/* Top & Left Rulers */}
      {showRulers && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-6 right-0 h-5 bg-slate-100/90 dark:bg-slate-900/90 border-b border-slate-300 dark:border-slate-800 flex items-end text-[9px] font-mono text-slate-400 overflow-hidden"
          >
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                style={{ width: Math.round(100 * zoom) }}
                className="shrink-0 border-l border-slate-300 dark:border-slate-700 pl-1 pb-0.5 tabular-nums whitespace-nowrap"
              >
                {i * 100}
              </div>
            ))}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-5 left-0 bottom-0 w-6 bg-slate-100/90 dark:bg-slate-900/90 border-r border-slate-300 dark:border-slate-800 flex flex-col text-[9px] font-mono text-slate-400 overflow-hidden"
          >
            {Array.from({ length: 10 }).map((_, i) => (
              <div
                key={i}
                style={{ height: Math.round(100 * zoom) }}
                className="shrink-0 border-t border-slate-300 dark:border-slate-700 pt-0.5 pl-0.5 tabular-nums whitespace-nowrap"
              >
                {i * 100}
              </div>
            ))}
          </div>
        </>
      )}

      {/* Slide Canvas Stage */}
      <div
        data-testid="slide-canvas-stage"
        className="relative shadow-2xl ring-1 ring-slate-300/80 dark:ring-slate-700/80 bg-white"
        style={{ width: scaledW, height: scaledH }}
      >
        <canvas ref={canvasElRef} data-testid="fabric-slide-canvas" />

        {/* Subtle Grid Overlay */}
        {showGrid && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(to right, rgba(124,58,237,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(124,58,237,0.14) 1px, transparent 1px)`,
              backgroundSize: `${gridPx}px ${gridPx}px`,
            }}
          />
        )}

        {/* Smart Snap Guides */}
        {guides.length > 0 && (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full"
          >
            {guides.map((g, idx) =>
              g.orientation === 'vertical' ? (
                <line
                  key={idx}
                  x1={g.position * zoom}
                  y1={0}
                  x2={g.position * zoom}
                  y2={scaledH}
                  stroke="#7C3AED"
                  strokeWidth={1.25}
                  strokeDasharray="4 3"
                />
              ) : (
                <line
                  key={idx}
                  x1={0}
                  y1={g.position * zoom}
                  x2={scaledW}
                  y2={g.position * zoom}
                  stroke="#7C3AED"
                  strokeWidth={1.25}
                  strokeDasharray="4 3"
                />
              )
            )}
          </svg>
        )}

        {/* Image Crop Overlay */}
        {croppingEl && cropBox && (
          <div className="absolute inset-0 bg-slate-950/45 z-20">
            <div
              className="absolute border-2 border-violet-400 bg-transparent shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]"
              style={{
                left: cropBox.left * zoom,
                top: cropBox.top * zoom,
                width: cropBox.width * zoom,
                height: cropBox.height * zoom,
              }}
            />
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-lg bg-slate-900 text-white px-3 py-2 shadow-xl text-xs">
              <Crop className="w-3.5 h-3.5 text-violet-400" />
              <span>Inset Crop:</span>
              <input
                type="range"
                min={5}
                max={45}
                defaultValue={15}
                onChange={(e) => {
                  const pct = Number(e.target.value) / 100;
                  setCropBox({
                    left: croppingEl.x + croppingEl.width * pct,
                    top: croppingEl.y + croppingEl.height * pct,
                    width: Math.max(30, croppingEl.width * (1 - pct * 2)),
                    height: Math.max(30, croppingEl.height * (1 - pct * 2)),
                  });
                }}
                className="w-24 accent-violet-500"
              />
              <button
                type="button"
                onClick={applyCrop}
                className="px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-700 font-medium"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={onStopCrop}
                className="px-2 py-1 rounded bg-slate-700 hover:bg-slate-600"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right-click Object Context Menu */}
      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed z-50 w-48 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl py-1.5 text-xs text-slate-700 dark:text-slate-200"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => {
              copySelectedElements();
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
          >
            <Copy className="w-3.5 h-3.5" /> Copy
          </button>
          <button
            type="button"
            onClick={() => {
              cutSelectedElements();
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
          >
            <Scissors className="w-3.5 h-3.5" /> Cut
          </button>
          <button
            type="button"
            onClick={() => {
              duplicateSelectedElements();
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
          >
            <Copy className="w-3.5 h-3.5" /> Duplicate
          </button>
          <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
          <button
            type="button"
            onClick={() => {
              bringLayer('front');
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
          >
            Bring to Front
          </button>
          <button
            type="button"
            onClick={() => {
              bringLayer('back');
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
          >
            Send to Back
          </button>
          {selectedElementIds.length > 1 && (
            <button
              type="button"
              onClick={() => {
                groupSelectedElements();
                setContextMenu(null);
              }}
              className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
            >
              <GroupIcon className="w-3.5 h-3.5" /> Group
            </button>
          )}
          {selectedEl?.type === 'group' && (
            <button
              type="button"
              onClick={() => {
                ungroupSelectedElements();
                setContextMenu(null);
              }}
              className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
            >
              <Ungroup className="w-3.5 h-3.5" /> Ungroup
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              toggleLockSelectedElements();
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
          >
            {selectedEl?.locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            {selectedEl?.locked ? 'Unlock' : 'Lock'}
          </button>
          <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
          <button
            type="button"
            onClick={() => {
              deleteSelectedElements();
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 flex items-center gap-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-left"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
      )}
    </div>
  );
};
