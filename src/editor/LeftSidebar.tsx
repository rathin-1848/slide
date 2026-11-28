import React, { useState } from 'react';
import {
  ChevronLeft,
  ClipboardPaste,
  Copy,
  Eye,
  EyeOff,
  ListTree,
  Plus,
  Trash2,
} from 'lucide-react';
import { usePresentationStore } from '../stores/usePresentationStore';
import { SlideThumbnail } from '../canvas/SlideThumbnail';

interface LeftSidebarProps {
  width: number;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({ width }) => {
  const project = usePresentationStore((s) => s.activeProject);
  const activeSlideId = usePresentationStore((s) => s.activeSlideId);
  const slideClipboard = usePresentationStore((s) => s.slideClipboard);

  const setActiveSlide = usePresentationStore((s) => s.setActiveSlide);
  const addSlide = usePresentationStore((s) => s.addSlide);
  const deleteSlide = usePresentationStore((s) => s.deleteSlide);
  const duplicateSlide = usePresentationStore((s) => s.duplicateSlide);
  const reorderSlides = usePresentationStore((s) => s.reorderSlides);
  const copySlide = usePresentationStore((s) => s.copySlide);
  const pasteSlide = usePresentationStore((s) => s.pasteSlide);
  const toggleHideSlide = usePresentationStore((s) => s.toggleHideSlide);
  const setLeftSidebarOpen = usePresentationStore((s) => s.setLeftSidebarOpen);

  const [tab, setTab] = useState<'slides' | 'outline'>('slides');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    slideId: string;
  } | null>(null);

  if (!project) return null;

  return (
    <aside
      style={{ width }}
      onClick={() => setContextMenu(null)}
      className="h-full border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shrink-0 select-none"
    >
      {/* Header & Mode Switch */}
      <div className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('slides')}
            className={`px-2 py-1 rounded-md text-xs font-medium transition-colors ${
              tab === 'slides'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Slides
          </button>
          <button
            type="button"
            onClick={() => setTab('outline')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors ${
              tab === 'outline'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <ListTree className="w-3 h-3" />
            Outline
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => addSlide('titleAndContent', true)}
            title="New Slide (Ctrl+M)"
            aria-label="Add new slide"
            className="p-1.5 rounded-lg bg-violet-600 text-white hover:bg-violet-700 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setLeftSidebarOpen(false)}
            title="Collapse slides sidebar"
            aria-label="Collapse slides sidebar"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Slide List or Outline */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {tab === 'slides' ? (
          project.slides.map((slide, index) => {
            const isSelected = slide.id === activeSlideId;
            return (
              <div
                key={slide.id}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== index) {
                    reorderSlides(dragIndex, index);
                  }
                  setDragIndex(null);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setActiveSlide(slide.id);
                  setContextMenu({ x: e.clientX, y: e.clientY, slideId: slide.id });
                }}
                className={`group relative rounded-lg p-1.5 transition-colors ${
                  isSelected
                    ? 'bg-violet-50 dark:bg-violet-950/40 ring-2 ring-violet-600'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                } ${slide.hidden ? 'opacity-50' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => setActiveSlide(slide.id)}
                  aria-label={`Select slide ${index + 1}: ${slide.title}`}
                  className="w-full text-left flex items-start gap-2"
                >
                  <span className="w-5 text-[11px] font-mono tabular-nums text-slate-400 pt-0.5 shrink-0">
                    {index + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <SlideThumbnail slide={slide} dimensions={project.dimensions} />
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      <span className="truncate">{slide.title || `Slide ${index + 1}`}</span>
                      {slide.hidden && <EyeOff className="w-3 h-3 shrink-0 ml-1" />}
                    </div>
                  </div>
                </button>

                <div className="absolute top-2 right-2 hidden group-hover:flex items-center gap-0.5 bg-white/95 dark:bg-slate-900/95 rounded-md border border-slate-200 dark:border-slate-700 p-0.5 shadow-sm">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      duplicateSlide(slide.id);
                    }}
                    title="Duplicate slide"
                    aria-label={`Duplicate slide ${index + 1}`}
                    className="p-1 text-slate-500 hover:text-violet-600 rounded"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleHideSlide(slide.id);
                    }}
                    title={slide.hidden ? 'Show slide' : 'Hide slide'}
                    aria-label={slide.hidden ? `Show slide ${index + 1}` : `Hide slide ${index + 1}`}
                    className="p-1 text-slate-500 hover:text-violet-600 rounded"
                  >
                    {slide.hidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSlide(slide.id);
                    }}
                    title="Delete slide"
                    aria-label={`Delete slide ${index + 1}`}
                    className="p-1 text-slate-500 hover:text-rose-600 rounded"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="space-y-2">
            {project.slides.map((slide, idx) => {
              const texts = slide.elements.filter((e) => e.type === 'text');
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveSlide(slide.id)}
                  className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors ${
                    slide.id === activeSlideId
                      ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <span className="font-mono text-slate-400 tabular-nums">{idx + 1}.</span>
                    <span className="truncate">{slide.title || `Slide ${idx + 1}`}</span>
                  </div>
                  {texts.slice(0, 2).map((t) => (
                    <p
                      key={t.id}
                      className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 pl-4"
                    >
                      {t.type === 'text' ? t.text : ''}
                    </p>
                  ))}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right-click Slide Context Menu */}
      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed z-50 w-44 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl py-1.5 text-xs text-slate-700 dark:text-slate-200"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => {
              addSlide('titleAndContent', true);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
          >
            <Plus className="w-3.5 h-3.5" /> New Slide
          </button>
          <button
            type="button"
            onClick={() => {
              duplicateSlide(contextMenu.slideId);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
          >
            <Copy className="w-3.5 h-3.5" /> Duplicate Slide
          </button>
          <button
            type="button"
            onClick={() => {
              copySlide(contextMenu.slideId);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
          >
            <Copy className="w-3.5 h-3.5" /> Copy Slide
          </button>
          {slideClipboard && (
            <button
              type="button"
              onClick={() => {
                pasteSlide(contextMenu.slideId);
                setContextMenu(null);
              }}
              className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
            >
              <ClipboardPaste className="w-3.5 h-3.5" /> Paste Slide
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              toggleHideSlide(contextMenu.slideId);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
          >
            <EyeOff className="w-3.5 h-3.5" /> Toggle Hide Slide
          </button>
          <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
          <button
            type="button"
            onClick={() => {
              deleteSlide(contextMenu.slideId);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 flex items-center gap-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-left"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete Slide
          </button>
        </div>
      )}
    </aside>
  );
};
