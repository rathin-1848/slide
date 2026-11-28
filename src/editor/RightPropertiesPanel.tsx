import React from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Crop,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Sliders,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import { usePresentationStore } from '../stores/usePresentationStore';
import type { ImageSlideElement, ShapeSlideElement, TextSlideElement } from '../types/presentation';

interface RightPropertiesPanelProps {
  width: number;
  onEditChart: (id: string) => void;
  onEditTable: (id: string) => void;
  onStartCrop: (id: string) => void;
}

export const RightPropertiesPanel: React.FC<RightPropertiesPanelProps> = ({
  width,
  onEditChart,
  onEditTable,
  onStartCrop,
}) => {
  const project = usePresentationStore((s) => s.activeProject);
  const activeSlideId = usePresentationStore((s) => s.activeSlideId);
  const selectedElementIds = usePresentationStore((s) => s.selectedElementIds);
  const rightPanelTab = usePresentationStore((s) => s.rightPanelTab);

  const setRightPanelTab = usePresentationStore((s) => s.setRightPanelTab);
  const setRightPanelOpen = usePresentationStore((s) => s.setRightPanelOpen);
  const setSelectedElements = usePresentationStore((s) => s.setSelectedElements);
  const updateElement = usePresentationStore((s) => s.updateElement);
  const bringLayer = usePresentationStore((s) => s.bringLayer);
  const reorderElementLayer = usePresentationStore((s) => s.reorderElementLayer);
  const alignSelected = usePresentationStore((s) => s.alignSelected);
  const distributeSelected = usePresentationStore((s) => s.distributeSelected);
  const groupSelectedElements = usePresentationStore((s) => s.groupSelectedElements);
  const ungroupSelectedElements = usePresentationStore((s) => s.ungroupSelectedElements);
  const deleteSelectedElements = usePresentationStore((s) => s.deleteSelectedElements);

  if (!project) return null;

  const activeSlide = project.slides.find((s) => s.id === activeSlideId);
  if (!activeSlide) return null;

  const selectedEl = activeSlide.elements.find((e) => e.id === selectedElementIds[0]) || null;

  const handleReplaceImage = (e: React.ChangeEvent<HTMLInputElement>, imgEl: ImageSlideElement) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateElement(imgEl.id, { src: String(reader.result || ''), alt: file.name });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <aside
      style={{ width }}
      className="h-full border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shrink-0 select-none"
    >
      {/* Tabs & Collapse */}
      <div className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() => setRightPanelTab('properties')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium ${
              rightPanelTab === 'properties'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Sliders className="w-3 h-3" /> Props
          </button>
          <button
            type="button"
            onClick={() => setRightPanelTab('layers')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium ${
              rightPanelTab === 'layers'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Layers className="w-3 h-3" /> Layers
          </button>
          <button
            type="button"
            onClick={() => setRightPanelTab('animations')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium ${
              rightPanelTab === 'animations'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Sparkles className="w-3 h-3" /> Anim
          </button>
        </div>

        <button
          type="button"
          onClick={() => setRightPanelOpen(false)}
          title="Collapse properties panel"
          aria-label="Collapse properties panel"
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3 text-xs space-y-4">
        {rightPanelTab === 'properties' && (
          <>
            {!selectedEl ? (
              <div className="py-10 text-center space-y-2 text-slate-400">
                <p className="font-medium text-slate-600 dark:text-slate-300">No object selected</p>
                <p>Click any element on the slide canvas to inspect geometry, colors, shadows, and layering.</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {selectedEl.name}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateElement(selectedEl.id, { locked: !selectedEl.locked })}
                      title={selectedEl.locked ? 'Unlock' : 'Lock'}
                      aria-label={selectedEl.locked ? 'Unlock element' : 'Lock element'}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {selectedEl.locked ? (
                        <Lock className="w-3.5 h-3.5 text-amber-500" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={deleteSelectedElements}
                      title="Delete"
                      aria-label="Delete selected element"
                      className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Transform */}
                <section className="space-y-2">
                  <h4 className="font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px]">
                    Transform
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-slate-500">X</span>
                      <input
                        type="number"
                        value={Math.round(selectedEl.x)}
                        onChange={(e) => updateElement(selectedEl.id, { x: Number(e.target.value) || 0 })}
                        className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-slate-500">Y</span>
                      <input
                        type="number"
                        value={Math.round(selectedEl.y)}
                        onChange={(e) => updateElement(selectedEl.id, { y: Number(e.target.value) || 0 })}
                        className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-slate-500">Width</span>
                      <input
                        type="number"
                        min={12}
                        value={Math.round(selectedEl.width)}
                        onChange={(e) =>
                          updateElement(selectedEl.id, { width: Math.max(12, Number(e.target.value) || 50) })
                        }
                        className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-slate-500">Height</span>
                      <input
                        type="number"
                        min={8}
                        value={Math.round(selectedEl.height)}
                        onChange={(e) =>
                          updateElement(selectedEl.id, { height: Math.max(8, Number(e.target.value) || 40) })
                        }
                        className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-slate-500">Rotation (°)</span>
                      <input
                        type="number"
                        value={Math.round(selectedEl.rotation)}
                        onChange={(e) =>
                          updateElement(selectedEl.id, { rotation: Number(e.target.value) || 0 })
                        }
                        className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-slate-500">Opacity ({Math.round(selectedEl.opacity * 100)}%)</span>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={Math.round(selectedEl.opacity * 100)}
                        onChange={(e) =>
                          updateElement(selectedEl.id, { opacity: Number(e.target.value) / 100 })
                        }
                        className="mt-2 w-full accent-violet-600"
                      />
                    </label>
                  </div>
                </section>

                {/* Shape properties */}
                {selectedEl.type === 'shape' && (
                  <section className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <h4 className="font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px]">
                      Shape Fill &amp; Border
                    </h4>
                    <div className="flex items-center justify-between">
                      <span>Fill Color</span>
                      <input
                        type="color"
                        value={
                          (selectedEl as ShapeSlideElement).fill === 'transparent'
                            ? '#7C3AED'
                            : (selectedEl as ShapeSlideElement).fill
                        }
                        onChange={(e) => updateElement(selectedEl.id, { fill: e.target.value })}
                        className="w-7 h-6 rounded cursor-pointer border-0 bg-transparent"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Border Color</span>
                      <input
                        type="color"
                        value={
                          (selectedEl as ShapeSlideElement).stroke === 'transparent'
                            ? '#0F172A'
                            : (selectedEl as ShapeSlideElement).stroke
                        }
                        onChange={(e) => updateElement(selectedEl.id, { stroke: e.target.value })}
                        className="w-7 h-6 rounded cursor-pointer border-0 bg-transparent"
                      />
                    </div>
                    <label className="flex items-center justify-between">
                      <span>Border Width</span>
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={(selectedEl as ShapeSlideElement).strokeWidth}
                        onChange={(e) =>
                          updateElement(selectedEl.id, { strokeWidth: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-slate-500">Shape Label</span>
                      <input
                        type="text"
                        value={(selectedEl as ShapeSlideElement).text || ''}
                        onChange={(e) => updateElement(selectedEl.id, { text: e.target.value })}
                        placeholder="Optional label..."
                        className="mt-1 w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </label>
                  </section>
                )}

                {/* Text spacing & color extras */}
                {selectedEl.type === 'text' && (
                  <section className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <h4 className="font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px]">
                      Typography Extras
                    </h4>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="text-slate-500">Line Height</span>
                        <input
                          type="number"
                          step={0.1}
                          min={0.8}
                          max={3}
                          value={(selectedEl as TextSlideElement).lineHeight}
                          onChange={(e) =>
                            updateElement(selectedEl.id, {
                              lineHeight: Math.max(0.8, Number(e.target.value) || 1.3),
                            })
                          }
                          className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-slate-500">Letter Spacing</span>
                        <input
                          type="number"
                          step={20}
                          min={-100}
                          max={600}
                          value={(selectedEl as TextSlideElement).charSpacing}
                          onChange={(e) =>
                            updateElement(selectedEl.id, { charSpacing: Number(e.target.value) || 0 })
                          }
                          className="mt-0.5 w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                        />
                      </label>
                    </div>
                  </section>
                )}

                {/* Image properties */}
                {selectedEl.type === 'image' && (
                  <section className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <h4 className="font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px]">
                      Image Properties
                    </h4>
                    <label className="block">
                      <span className="text-slate-500">Alt Description (Accessibility)</span>
                      <input
                        type="text"
                        value={(selectedEl as ImageSlideElement).alt}
                        onChange={(e) => updateElement(selectedEl.id, { alt: e.target.value })}
                        placeholder="Describe image for screen readers"
                        className="mt-1 w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </label>
                    <div className="flex items-center justify-between">
                      <span>Border Color / Width</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={
                            (selectedEl as ImageSlideElement).borderColor === 'transparent'
                              ? '#7C3AED'
                              : (selectedEl as ImageSlideElement).borderColor
                          }
                          onChange={(e) => updateElement(selectedEl.id, { borderColor: e.target.value })}
                          className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                        />
                        <input
                          type="number"
                          min={0}
                          max={20}
                          value={(selectedEl as ImageSlideElement).borderWidth}
                          onChange={(e) =>
                            updateElement(selectedEl.id, { borderWidth: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-12 px-1.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onStartCrop(selectedEl.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                      >
                        <Crop className="w-3.5 h-3.5" /> Crop
                      </button>
                      <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium cursor-pointer">
                        Replace
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleReplaceImage(e, selectedEl as ImageSlideElement)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </section>
                )}

                {/* Chart & Table quick edit */}
                {selectedEl.type === 'chart' && (
                  <button
                    type="button"
                    onClick={() => onEditChart(selectedEl.id)}
                    className="w-full py-2 rounded-lg bg-violet-600 text-white font-semibold hover:bg-violet-700"
                  >
                    Edit Chart Data &amp; Style
                  </button>
                )}
                {selectedEl.type === 'table' && (
                  <button
                    type="button"
                    onClick={() => onEditTable(selectedEl.id)}
                    className="w-full py-2 rounded-lg bg-violet-600 text-white font-semibold hover:bg-violet-700"
                  >
                    Edit Table Cells &amp; Rows
                  </button>
                )}

                {/* Shadow */}
                <section className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px]">
                      Drop Shadow
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(selectedEl.shadow?.enabled)}
                      onChange={(e) =>
                        updateElement(selectedEl.id, {
                          shadow: {
                            enabled: e.target.checked,
                            color: selectedEl.shadow?.color || 'rgba(15,23,42,0.28)',
                            blur: selectedEl.shadow?.blur ?? 14,
                            offsetX: selectedEl.shadow?.offsetX ?? 0,
                            offsetY: selectedEl.shadow?.offsetY ?? 6,
                          },
                        })
                      }
                      className="accent-violet-600"
                    />
                  </label>
                </section>

                {/* Align & Layer Arrangement */}
                <section className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <h4 className="font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px]">
                    Align &amp; Arrange
                  </h4>
                  <div className="grid grid-cols-6 gap-1">
                    <button type="button" title="Align Left" onClick={() => alignSelected('left')} className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center">
                      <AlignStartHorizontal className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" title="Align Center" onClick={() => alignSelected('center')} className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center">
                      <AlignCenterHorizontal className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" title="Align Right" onClick={() => alignSelected('right')} className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center">
                      <AlignEndHorizontal className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" title="Align Top" onClick={() => alignSelected('top')} className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center">
                      <AlignStartVertical className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" title="Align Middle" onClick={() => alignSelected('middle')} className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center">
                      <AlignCenterVertical className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" title="Align Bottom" onClick={() => alignSelected('bottom')} className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center">
                      <AlignEndVertical className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {selectedElementIds.length >= 3 && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => distributeSelected('horizontal')}
                        className="py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Distribute H
                      </button>
                      <button
                        type="button"
                        onClick={() => distributeSelected('vertical')}
                        className="py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Distribute V
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => bringLayer('front')}
                      className="py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Bring to Front
                    </button>
                    <button
                      type="button"
                      onClick={() => bringLayer('back')}
                      className="py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Send to Back
                    </button>
                  </div>

                  {selectedElementIds.length > 1 && (
                    <button
                      type="button"
                      onClick={groupSelectedElements}
                      className="w-full py-1.5 rounded border border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 font-medium hover:bg-violet-50 dark:hover:bg-violet-950/30"
                    >
                      Group Selected (Ctrl+G)
                    </button>
                  )}
                  {selectedEl.type === 'group' && (
                    <button
                      type="button"
                      onClick={ungroupSelectedElements}
                      className="w-full py-1.5 rounded border border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 font-medium hover:bg-violet-50 dark:hover:bg-violet-950/30"
                    >
                      Ungroup (Ctrl+Shift+G)
                    </button>
                  )}
                </section>
              </>
            )}
          </>
        )}

        {rightPanelTab === 'layers' && (
          <div className="space-y-1.5">
            {activeSlide.elements.length === 0 ? (
              <p className="text-center text-slate-400 py-8">No elements on this slide.</p>
            ) : (
              [...activeSlide.elements].reverse().map((el, revIdx) => {
                const actualIdx = activeSlide.elements.length - 1 - revIdx;
                const isSel = selectedElementIds.includes(el.id);
                return (
                  <div
                    key={el.id}
                    className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg border transition-colors ${
                      isSel
                        ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/40'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedElements([el.id])}
                      className="flex-1 text-left truncate font-medium text-slate-800 dark:text-slate-200"
                    >
                      {el.name}
                    </button>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={actualIdx >= activeSlide.elements.length - 1}
                        onClick={() => reorderElementLayer(actualIdx, actualIdx + 1)}
                        title="Move layer up"
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={actualIdx <= 0}
                        onClick={() => reorderElementLayer(actualIdx, actualIdx - 1)}
                        title="Move layer down"
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateElement(el.id, { visible: !el.visible })}
                        title={el.visible ? 'Hide' : 'Show'}
                        className="p-1 text-slate-400 hover:text-slate-700"
                      >
                        {el.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateElement(el.id, { locked: !el.locked })}
                        title={el.locked ? 'Unlock' : 'Lock'}
                        className="p-1 text-slate-400 hover:text-slate-700"
                      >
                        {el.locked ? <Lock className="w-3 h-3 text-amber-500" /> : <Unlock className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {rightPanelTab === 'animations' && (
          <div className="space-y-2">
            {activeSlide.elements.filter((e) => e.animation && e.animation.effect !== 'none').length === 0 ? (
              <p className="text-center text-slate-400 py-8">
                No object animations configured on this slide. Select an object and open the Animations ribbon tab.
              </p>
            ) : (
              activeSlide.elements
                .filter((e) => e.animation && e.animation.effect !== 'none')
                .sort((a, b) => (a.animation?.order || 1) - (b.animation?.order || 1))
                .map((el) => (
                  <button
                    key={el.id}
                    type="button"
                    onClick={() => setSelectedElements([el.id])}
                    className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {el.name}
                      </span>
                      <span className="font-mono text-[11px] text-violet-600 tabular-nums">
                        #{el.animation?.order || 1}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {el.animation?.effect} · {el.animation?.duration}ms · delay {el.animation?.delay}ms
                    </div>
                  </button>
                ))
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
