import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eraser,
  Grid,
  MessageSquareText,
  Pause,
  Pen,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { usePresentationStore } from '../stores/usePresentationStore';
import { getTransitionStyle } from '../transitions/transitionEngine';
import { playWebAnimation } from '../animations/animationEngine';
import { renderChartToDataUrl } from '../canvas/chartRenderer';
import type { Slide, SlideElement } from '../types/presentation';

interface StrokePath {
  color: string;
  points: { x: number; y: number }[];
}

export const PresentationMode: React.FC = () => {
  const project = usePresentationStore((s) => s.activeProject);
  const activeSlideId = usePresentationStore((s) => s.activeSlideId);
  const startFromBeginning = usePresentationStore((s) => s.presentStartFromBeginning);
  const setViewMode = usePresentationStore((s) => s.setViewMode);

  const visibleSlides: Slide[] = React.useMemo(() => {
    if (!project) return [];
    const filtered = project.slides.filter((s) => !s.hidden);
    return filtered.length > 0 ? filtered : project.slides;
  }, [project]);

  const initialIdx = React.useMemo(() => {
    if (startFromBeginning || !activeSlideId) return 0;
    const idx = visibleSlides.findIndex((s) => s.id === activeSlideId);
    return idx >= 0 ? idx : 0;
  }, [startFromBeginning, activeSlideId, visibleSlides]);

  const [slideIndex, setSlideIndex] = useState(initialIdx);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);
  const [showNotesDrawer, setShowNotesDrawer] = useState(false);
  const [showNavigator, setShowNavigator] = useState(false);
  const [tool, setTool] = useState<'none' | 'laser' | 'pen'>('none');
  const [penColor, setPenColor] = useState('#EF4444');
  const [strokes, setStrokes] = useState<StrokePath[]>([]);
  const [drawingNow, setDrawingNow] = useState(false);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null);
  const [chartUrls, setChartUrls] = useState<Record<string, string>>({});

  const stageRef = useRef<HTMLDivElement | null>(null);
  const elemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const currentSlide = visibleSlides[slideIndex] || visibleSlides[0];

  // Attempt native browser fullscreen cleanly
  useEffect(() => {
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        void document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // Ignore iframe fullscreen restrictions
    }
    return () => {
      try {
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        }
      } catch {
        // Ignore
      }
    };
  }, []);

  // Timer tick
  useEffect(() => {
    if (timerPaused) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerPaused]);

  const exitPresentation = useCallback(() => {
    setViewMode('editor');
  }, [setViewMode]);

  const goNext = useCallback(() => {
    setStrokes([]);
    setSlideIndex((i) => Math.min(visibleSlides.length - 1, i + 1));
  }, [visibleSlides.length]);

  const goPrev = useCallback(() => {
    setStrokes([]);
    setSlideIndex((i) => Math.max(0, i - 1));
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        exitPresentation();
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter' || e.key === 'PageDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exitPresentation, goNext, goPrev]);

  // Render charts and play object animations on slide entry
  useEffect(() => {
    if (!currentSlide) return;
    let cancelled = false;

    const loadCharts = async () => {
      const nextMap: Record<string, string> = {};
      for (const el of currentSlide.elements) {
        if (el.type === 'chart') {
          nextMap[el.id] =
            el.renderedDataUrl ||
            (await renderChartToDataUrl(el.chart, Math.round(el.width), Math.round(el.height), false));
        }
      }
      if (!cancelled) setChartUrls(nextMap);
    };
    void loadCharts();

    const animated = currentSlide.elements
      .filter((e) => e.animation && e.animation.effect !== 'none')
      .sort((a, b) => (a.animation?.order || 1) - (b.animation?.order || 1));

    animated.forEach((el, idx) => {
      const dom = elemRefs.current[el.id];
      if (!dom || !el.animation) return;
      const effectiveDelay =
        el.animation.delay + (el.animation.trigger === 'afterPrevious' ? idx * 250 : 0);
      playWebAnimation(dom, { ...el.animation, delay: effectiveDelay });
    });

    return () => {
      cancelled = true;
    };
  }, [currentSlide]);

  if (!project || !currentSlide) return null;

  const { width: slideW, height: slideH } = project.dimensions;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const getStageCoords = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: ((e.clientX - rect.left) / rect.width) * slideW,
      y: ((e.clientY - rect.top) / rect.height) * slideH,
    };
  };

  const bgStyle: React.CSSProperties =
    currentSlide.background.type === 'solid'
      ? { backgroundColor: currentSlide.background.color }
      : currentSlide.background.type === 'gradient'
        ? {
            backgroundImage: `linear-gradient(${currentSlide.background.angle}deg, ${currentSlide.background.from}, ${currentSlide.background.to})`,
          }
        : {
            backgroundImage: `url(${currentSlide.background.src})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          };

  const renderElement = (el: SlideElement): React.ReactNode => {
    if (!el.visible) return null;

    const baseStyle: React.CSSProperties = {
      position: 'absolute',
      left: el.x,
      top: el.y,
      width: el.width,
      height: el.height,
      transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
      opacity: el.opacity,
    };

    const wrap = (content: React.ReactNode) => (
      <div
        key={el.id}
        ref={(node) => {
          elemRefs.current[el.id] = node;
        }}
        style={baseStyle}
      >
        {el.hyperlink ? (
          <a
            href={el.hyperlink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="block w-full h-full"
          >
            {content}
          </a>
        ) : (
          content
        )}
      </div>
    );

    if (el.type === 'text') {
      const lines = el.text.split('\n');
      const formatted =
        el.listType === 'bullet'
          ? lines.map((l) => `• ${l}`).join('\n')
          : el.listType === 'numbered'
            ? lines.map((l, i) => `${i + 1}. ${l}`).join('\n')
            : el.text;

      return wrap(
        <div
          style={{
            width: '100%',
            height: '100%',
            fontFamily: el.fontFamily,
            fontSize: el.scriptMode === 'normal' ? el.fontSize : el.fontSize * 0.72,
            fontWeight: el.fontWeight,
            fontStyle: el.fontStyle,
            textDecoration: `${el.underline ? 'underline' : ''} ${el.linethrough ? 'line-through' : ''}`.trim(),
            color: el.color,
            backgroundColor: el.highlightColor || el.backgroundColor || 'transparent',
            textAlign: el.textAlign,
            lineHeight: el.lineHeight,
            letterSpacing: el.charSpacing ? `${el.charSpacing / 1000}em` : undefined,
            padding: el.padding,
            whiteSpace: 'pre-wrap',
          }}
        >
          {formatted}
        </div>
      );
    }

    if (el.type === 'shape') {
      const isCircle = el.shapeKind === 'circle' || el.shapeKind === 'ellipse';
      return wrap(
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: el.shapeKind === 'line' ? undefined : el.fill,
            border:
              el.stroke && el.stroke !== 'transparent' && el.strokeWidth > 0
                ? `${el.strokeWidth}px solid ${el.stroke}`
                : undefined,
            borderRadius: isCircle ? '9999px' : el.shapeKind === 'roundedRectangle' ? 14 : 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: el.textColor || '#FFFFFF',
            fontSize: el.fontSize || 16,
            fontWeight: 600,
          }}
        >
          {el.shapeKind === 'line' ? (
            <div style={{ width: '100%', height: Math.max(3, el.strokeWidth), backgroundColor: el.fill }} />
          ) : (
            el.text || null
          )}
        </div>
      );
    }

    if (el.type === 'image') {
      return wrap(
        <img
          src={el.src}
          alt={el.alt}
          referrerPolicy="no-referrer"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            borderRadius: el.cornerRadius,
            border: el.borderWidth > 0 ? `${el.borderWidth}px solid ${el.borderColor}` : undefined,
          }}
        />
      );
    }

    if (el.type === 'chart') {
      const src = chartUrls[el.id] || el.renderedDataUrl;
      return wrap(
        src ? (
          <img src={src} alt={el.chart.title} className="w-full h-full object-contain" />
        ) : null
      );
    }

    if (el.type === 'table') {
      return wrap(
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'grid',
            gridTemplateRows: `repeat(${el.table.rows}, 1fr)`,
            gridTemplateColumns: `repeat(${el.table.cols}, 1fr)`,
            border: `${el.table.borderWidth}px solid ${el.table.borderColor}`,
          }}
        >
          {el.table.cells.flatMap((row, r) =>
            row.map((cell, c) => (
              <div
                key={`${r}-${c}`}
                style={{
                  backgroundColor: cell.bgColor || (r === 0 ? el.table.headerBg : el.table.cellBg),
                  color: cell.textColor || (r === 0 ? el.table.headerTextColor : el.table.cellTextColor),
                  border: `${el.table.borderWidth}px solid ${el.table.borderColor}`,
                  fontSize: el.table.fontSize,
                  fontWeight: cell.bold || r === 0 ? 700 : 400,
                  padding: '6px 8px',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {cell.text}
              </div>
            ))
          )}
        </div>
      );
    }

    if (el.type === 'media') {
      return wrap(
        el.media.mediaType === 'video' ? (
          <video
            src={el.media.dataUrl}
            controls
            onClick={(e) => e.stopPropagation()}
            className="w-full h-full rounded-xl bg-black"
          />
        ) : (
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full h-full rounded-xl bg-slate-900/90 border border-slate-700 p-3 flex flex-col justify-center gap-2 text-white"
          >
            <span className="text-xs font-medium truncate">{el.media.fileName}</span>
            <audio src={el.media.dataUrl} controls className="w-full" />
          </div>
        )
      );
    }

    if (el.type === 'icon') {
      return wrap(
        <svg viewBox="0 0 24 24" fill="none" stroke={el.color} strokeWidth={2} className="w-full h-full">
          <path d={el.svgPath} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }

    if (el.type === 'group') {
      return wrap(
        <div className="relative w-full h-full">
          {el.children.map((ch) => renderElement(ch))}
        </div>
      );
    }

    return null;
  };

  return (
    <div
      data-testid="presentation-mode"
      className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center overflow-hidden select-none"
    >
      {/* Slide Stage */}
      <div className="flex-1 w-full flex items-center justify-center p-4 overflow-hidden">
        <div
          ref={stageRef}
          key={currentSlide.id}
          onClick={() => {
            if (tool === 'none') goNext();
          }}
          onPointerDown={(e) => {
            if (tool === 'pen') {
              setDrawingNow(true);
              const pt = getStageCoords(e);
              setStrokes((prev) => [...prev, { color: penColor, points: [pt] }]);
            }
          }}
          onPointerMove={(e) => {
            const pt = getStageCoords(e);
            if (tool === 'laser') {
              setLaserPos(pt);
            } else if (tool === 'pen' && drawingNow) {
              setStrokes((prev) => {
                const copy = [...prev];
                const last = copy[copy.length - 1];
                if (last) last.points = [...last.points, pt];
                return copy;
              });
            }
          }}
          onPointerUp={() => setDrawingNow(false)}
          onPointerLeave={() => {
            setDrawingNow(false);
            setLaserPos(null);
          }}
          style={{
            width: 'min(92vw, calc(84vh * 16 / 9))',
            aspectRatio: `${slideW} / ${slideH}`,
            cursor: tool === 'laser' ? 'none' : tool === 'pen' ? 'crosshair' : 'pointer',
            ...getTransitionStyle(currentSlide.transition),
          }}
          className="relative rounded-lg shadow-2xl overflow-hidden bg-white"
        >
          <div
            className="origin-top-left"
            style={{
              width: slideW,
              height: slideH,
              ...bgStyle,
            }}
            ref={(node) => {
              if (!node || !node.parentElement) return;
              const scale = node.parentElement.clientWidth / slideW;
              node.style.transform = `scale(${scale})`;
            }}
          >
            {currentSlide.elements.map((el) => renderElement(el))}

            {/* Freehand Pen Strokes Overlay */}
            <svg
              viewBox={`0 0 ${slideW} ${slideH}`}
              className="pointer-events-none absolute inset-0 w-full h-full"
            >
              {strokes.map((st, idx) => (
                <polyline
                  key={idx}
                  fill="none"
                  stroke={st.color}
                  strokeWidth={4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={st.points.map((p) => `${p.x},${p.y}`).join(' ')}
                />
              ))}
              {tool === 'laser' && laserPos && (
                <g>
                  <circle cx={laserPos.x} cy={laserPos.y} r={10} fill="rgba(239,68,68,0.28)" />
                  <circle cx={laserPos.x} cy={laserPos.y} r={4.5} fill="#EF4444" />
                </g>
              )}
            </svg>
          </div>
        </div>
      </div>

      {/* Speaker Notes Overlay */}
      {showNotesDrawer && (
        <div className="w-full max-w-3xl mb-2 px-4 py-3 rounded-xl bg-slate-900/95 border border-slate-700 text-slate-200 text-xs max-h-32 overflow-y-auto">
          <div className="font-semibold text-slate-400 mb-1">Speaker Notes</div>
          <p className="whitespace-pre-wrap">
            {currentSlide.notes.trim() || 'No speaker notes for this slide.'}
          </p>
        </div>
      )}

      {/* Slide Navigator Drawer */}
      {showNavigator && (
        <div className="fixed inset-x-0 bottom-16 mx-auto max-w-4xl rounded-xl bg-slate-900/95 border border-slate-700 p-3 flex gap-2.5 overflow-x-auto shadow-2xl">
          {visibleSlides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSlideIndex(idx);
                setShowNavigator(false);
              }}
              className={`px-3 py-2 rounded-lg border text-xs text-left shrink-0 min-w-[120px] ${
                idx === slideIndex
                  ? 'border-violet-500 bg-violet-600/20 text-white'
                  : 'border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <div className="font-mono text-[10px] text-slate-400">Slide {idx + 1}</div>
              <div className="font-medium truncate mt-0.5">{s.title}</div>
            </button>
          ))}
        </div>
      )}

      {/* Presenter Control Bar */}
      <div className="mb-3 px-4 py-2 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center gap-2 text-xs text-slate-200 shadow-xl">
        <button
          type="button"
          onClick={goPrev}
          disabled={slideIndex === 0}
          aria-label="Previous slide"
          className="p-1.5 rounded-lg hover:bg-slate-800 disabled:opacity-35"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="font-mono tabular-nums px-1">
          {slideIndex + 1} / {visibleSlides.length}
        </span>
        <button
          type="button"
          onClick={goNext}
          disabled={slideIndex >= visibleSlides.length - 1}
          aria-label="Next slide"
          className="p-1.5 rounded-lg hover:bg-slate-800 disabled:opacity-35"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="h-4 w-px bg-slate-700 mx-1" />

        <span className="font-mono tabular-nums text-slate-300">{formatTimer(elapsedSec)}</span>
        <button
          type="button"
          onClick={() => setTimerPaused((p) => !p)}
          aria-label={timerPaused ? 'Resume timer' : 'Pause timer'}
          className="p-1 rounded hover:bg-slate-800"
        >
          {timerPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => setElapsedSec(0)}
          aria-label="Reset timer"
          className="p-1 rounded hover:bg-slate-800"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-slate-700 mx-1" />

        <button
          type="button"
          onClick={() => setTool((t) => (t === 'laser' ? 'none' : 'laser'))}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${
            tool === 'laser' ? 'bg-rose-600 text-white' : 'hover:bg-slate-800'
          }`}
        >
          <Crosshair className="w-3.5 h-3.5" /> Laser
        </button>
        <button
          type="button"
          onClick={() => setTool((t) => (t === 'pen' ? 'none' : 'pen'))}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${
            tool === 'pen' ? 'bg-violet-600 text-white' : 'hover:bg-slate-800'
          }`}
        >
          <Pen className="w-3.5 h-3.5" /> Draw
        </button>
        {tool === 'pen' && (
          <input
            type="color"
            value={penColor}
            onChange={(e) => setPenColor(e.target.value)}
            className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
          />
        )}
        {strokes.length > 0 && (
          <button
            type="button"
            onClick={() => setStrokes([])}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-800"
          >
            <Eraser className="w-3.5 h-3.5" /> Clear
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowNotesDrawer((v) => !v)}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${
            showNotesDrawer ? 'bg-slate-700 text-white' : 'hover:bg-slate-800'
          }`}
        >
          <MessageSquareText className="w-3.5 h-3.5" /> Notes
        </button>
        <button
          type="button"
          onClick={() => setShowNavigator((v) => !v)}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${
            showNavigator ? 'bg-slate-700 text-white' : 'hover:bg-slate-800'
          }`}
        >
          <Grid className="w-3.5 h-3.5" /> Slides
        </button>

        <div className="h-4 w-px bg-slate-700 mx-1" />

        <button
          type="button"
          onClick={exitPresentation}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
        >
          <X className="w-3.5 h-3.5" /> Exit (Esc)
        </button>
      </div>
    </div>
  );
};
