import React from 'react';
import type { Slide, SlideDimensions, SlideElement } from '../types/presentation';

interface SlideThumbnailProps {
  slide: Slide;
  dimensions: SlideDimensions;
  className?: string;
}

function getBackgroundStyle(slide: Slide): React.CSSProperties {
  if (slide.background.type === 'solid') {
    return { backgroundColor: slide.background.color };
  }
  if (slide.background.type === 'gradient') {
    return {
      backgroundImage: `linear-gradient(${slide.background.angle}deg, ${slide.background.from}, ${slide.background.to})`,
    };
  }
  return {
    backgroundImage: `url(${slide.background.src})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}

function renderMiniElement(el: SlideElement): React.ReactNode {
  if (!el.visible) return null;

  const style: React.CSSProperties = {
    position: 'absolute',
    left: el.x,
    top: el.y,
    width: el.width,
    height: el.height,
    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
    opacity: el.opacity,
    overflow: 'hidden',
  };

  if (el.type === 'text') {
    return (
      <div
        key={el.id}
        style={{
          ...style,
          fontFamily: el.fontFamily,
          fontSize: el.fontSize,
          fontWeight: el.fontWeight,
          fontStyle: el.fontStyle,
          color: el.color,
          backgroundColor: el.backgroundColor || 'transparent',
          textAlign: el.textAlign,
          lineHeight: el.lineHeight,
          padding: el.padding,
          whiteSpace: 'pre-wrap',
        }}
      >
        {el.text}
      </div>
    );
  }

  if (el.type === 'shape') {
    const isCircle = el.shapeKind === 'circle' || el.shapeKind === 'ellipse';
    return (
      <div
        key={el.id}
        style={{
          ...style,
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
          fontSize: el.fontSize || 14,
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
    return (
      <img
        key={el.id}
        src={el.src}
        alt={el.alt}
        referrerPolicy="no-referrer"
        style={{
          ...style,
          objectFit: 'cover',
          borderRadius: el.cornerRadius,
          border: el.borderWidth > 0 ? `${el.borderWidth}px solid ${el.borderColor}` : undefined,
        }}
      />
    );
  }

  if (el.type === 'chart') {
    const maxVal = Math.max(1, ...el.chart.datasets.flatMap((d) => d.data));
    return (
      <div
        key={el.id}
        style={{
          ...style,
          backgroundColor: 'rgba(248,250,252,0.85)',
          border: '1px solid rgba(148,163,184,0.35)',
          borderRadius: 10,
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>{el.chart.title}</div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: '72%' }}>
          {el.chart.labels.slice(0, 6).map((lbl, idx) => {
            const val = el.chart.datasets[0]?.data[idx] || 0;
            const pct = Math.max(12, Math.round((val / maxVal) * 100));
            return (
              <div
                key={lbl + idx}
                style={{
                  flex: 1,
                  height: `${pct}%`,
                  backgroundColor: el.chart.datasets[0]?.color || '#7C3AED',
                  borderRadius: '4px 4px 0 0',
                }}
              />
            );
          })}
        </div>
      </div>
    );
  }

  if (el.type === 'table') {
    return (
      <div
        key={el.id}
        style={{
          ...style,
          display: 'grid',
          gridTemplateRows: `repeat(${el.table.rows}, 1fr)`,
          gridTemplateColumns: `repeat(${el.table.cols}, 1fr)`,
          border: `1px solid ${el.table.borderColor}`,
        }}
      >
        {el.table.cells.flatMap((row, r) =>
          row.map((cell, c) => (
            <div
              key={`${r}-${c}`}
              style={{
                backgroundColor: r === 0 ? el.table.headerBg : el.table.cellBg,
                color: r === 0 ? el.table.headerTextColor : el.table.cellTextColor,
                border: `1px solid ${el.table.borderColor}`,
                fontSize: Math.max(10, el.table.fontSize - 2),
                fontWeight: r === 0 ? 700 : 400,
                padding: '3px 6px',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
              }}
            >
              {cell.text}
            </div>
          ))
        )}
      </div>
    );
  }

  if (el.type === 'group') {
    return (
      <div key={el.id} style={style}>
        {el.children.map((child) => renderMiniElement(child))}
      </div>
    );
  }

  return (
    <div
      key={el.id}
      style={{
        ...style,
        border: '1px dashed rgba(99,102,241,0.5)',
        borderRadius: 8,
      }}
    />
  );
}

export const SlideThumbnail: React.FC<SlideThumbnailProps> = ({
  slide,
  dimensions,
  className = '',
}) => {
  const aspect = dimensions.width / dimensions.height;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-md border border-slate-200 dark:border-slate-700 bg-white select-none ${className}`}
      style={{ aspectRatio: String(aspect) }}
    >
      <div
        className="origin-top-left pointer-events-none"
        style={{
          width: dimensions.width,
          height: dimensions.height,
          transform: `scale(var(--thumb-scale, 0.2))`,
          ...getBackgroundStyle(slide),
        }}
        ref={(node) => {
          if (!node || !node.parentElement) return;
          const parentW = node.parentElement.clientWidth || 192;
          node.style.setProperty('--thumb-scale', String(parentW / dimensions.width));
        }}
      >
        {slide.elements.map((el) => renderMiniElement(el))}
      </div>
    </div>
  );
};
