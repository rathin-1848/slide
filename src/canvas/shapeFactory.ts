import {
  Circle,
  Ellipse,
  FabricImage,
  FabricObject,
  Gradient,
  Group,
  Line,
  Path,
  Polygon,
  Rect,
  Shadow,
  StaticCanvas,
  Textbox,
  Triangle,
} from 'fabric';
import type {
  PresentationProject,
  ShapeKind,
  ShapeSlideElement,
  Slide,
  SlideElement,
  TextSlideElement,
} from '../types/presentation';
import { renderChartToDataUrl } from './chartRenderer';

export function formatListText(text: string, listType: TextSlideElement['listType']): string {
  if (listType === 'none') return text;
  const lines = text.split('\n');
  if (listType === 'bullet') {
    return lines.map((l) => (l.startsWith('• ') ? l : `• ${l}`)).join('\n');
  }
  return lines.map((l, idx) => (/^\d+\.\s/.test(l) ? l : `${idx + 1}. ${l}`)).join('\n');
}

export function stripListPrefix(text: string): string {
  return text
    .split('\n')
    .map((l) => l.replace(/^•\s+/, '').replace(/^\d+\.\s+/, ''))
    .join('\n');
}

function buildShadow(el: SlideElement): Shadow | undefined {
  if (!el.shadow?.enabled) return undefined;
  return new Shadow({
    color: el.shadow.color || 'rgba(15,23,42,0.28)',
    blur: el.shadow.blur ?? 12,
    offsetX: el.shadow.offsetX ?? 0,
    offsetY: el.shadow.offsetY ?? 6,
  });
}

function makeStarPoints(w: number, h: number): { x: number; y: number }[] {
  const cx = w / 2;
  const cy = h / 2;
  const outerR = Math.min(w, h) / 2;
  const innerR = outerR * 0.42;
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    pts.push({ x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) });
  }
  return pts;
}

function makeArrowPoints(kind: ShapeKind, w: number, h: number): { x: number; y: number }[] {
  if (kind === 'arrowRight') {
    return [
      { x: 0, y: h * 0.28 },
      { x: w * 0.65, y: h * 0.28 },
      { x: w * 0.65, y: 0 },
      { x: w, y: h * 0.5 },
      { x: w * 0.65, y: h },
      { x: w * 0.65, y: h * 0.72 },
      { x: 0, y: h * 0.72 },
    ];
  }
  if (kind === 'arrowLeft') {
    return [
      { x: w, y: h * 0.28 },
      { x: w * 0.35, y: h * 0.28 },
      { x: w * 0.35, y: 0 },
      { x: 0, y: h * 0.5 },
      { x: w * 0.35, y: h },
      { x: w * 0.35, y: h * 0.72 },
      { x: w, y: h * 0.72 },
    ];
  }
  if (kind === 'arrowUp') {
    return [
      { x: w * 0.28, y: h },
      { x: w * 0.28, y: h * 0.35 },
      { x: 0, y: h * 0.35 },
      { x: w * 0.5, y: 0 },
      { x: w, y: h * 0.35 },
      { x: w * 0.72, y: h * 0.35 },
      { x: w * 0.72, y: h },
    ];
  }
  return [
    { x: w * 0.28, y: 0 },
    { x: w * 0.28, y: h * 0.65 },
    { x: 0, y: h * 0.65 },
    { x: w * 0.5, y: h },
    { x: w, y: h * 0.65 },
    { x: w * 0.72, y: h * 0.65 },
    { x: w * 0.72, y: 0 },
  ];
}

export function createShapeFabricObject(el: ShapeSlideElement): FabricObject {
  const w = Math.max(12, el.width);
  const h = Math.max(4, el.height);
  const common = {
    left: el.x,
    top: el.y,
    originX: 'left' as const,
    originY: 'top' as const,
    angle: el.rotation || 0,
    opacity: el.opacity ?? 1,
    fill: el.fill || '#7C3AED',
    stroke: el.stroke === 'transparent' ? undefined : el.stroke,
    strokeWidth: el.strokeWidth || 0,
    shadow: buildShadow(el),
  };

  let shapeObj: FabricObject;

  switch (el.shapeKind) {
    case 'roundedRectangle':
    case 'flowchartTerminator':
      shapeObj = new Rect({
        ...common,
        width: w,
        height: h,
        rx: el.shapeKind === 'flowchartTerminator' ? Math.min(w, h) / 2 : el.cornerRadius ?? 14,
        ry: el.shapeKind === 'flowchartTerminator' ? Math.min(w, h) / 2 : el.cornerRadius ?? 14,
      });
      break;
    case 'circle':
      shapeObj = new Circle({
        ...common,
        radius: Math.min(w, h) / 2,
      });
      break;
    case 'ellipse':
      shapeObj = new Ellipse({
        ...common,
        rx: w / 2,
        ry: h / 2,
      });
      break;
    case 'triangle':
      shapeObj = new Triangle({
        ...common,
        width: w,
        height: h,
      });
      break;
    case 'diamond':
    case 'flowchartDecision':
      shapeObj = new Polygon(
        [
          { x: w / 2, y: 0 },
          { x: w, y: h / 2 },
          { x: w / 2, y: h },
          { x: 0, y: h / 2 },
        ],
        { ...common }
      );
      break;
    case 'star':
      shapeObj = new Polygon(makeStarPoints(w, h), { ...common });
      break;
    case 'arrowRight':
    case 'arrowLeft':
    case 'arrowUp':
    case 'arrowDown':
      shapeObj = new Polygon(makeArrowPoints(el.shapeKind, w, h), { ...common });
      break;
    case 'line':
      shapeObj = new Line([0, h / 2, w, h / 2], {
        ...common,
        fill: undefined,
        stroke: el.fill && el.fill !== 'transparent' ? el.fill : el.stroke || '#0F172A',
        strokeWidth: Math.max(2, el.strokeWidth || 3),
      });
      break;
    case 'speechBubble': {
      const r = Math.min(18, w * 0.12, h * 0.18);
      const bodyH = h * 0.78;
      const d = `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${bodyH - r} Q ${w} ${bodyH} ${w - r} ${bodyH} H ${w * 0.36} L ${w * 0.18} ${h} L ${w * 0.24} ${bodyH} H ${r} Q 0 ${bodyH} 0 ${bodyH - r} V ${r} Q 0 0 ${r} 0 Z`;
      shapeObj = new Path(d, { ...common });
      break;
    }
    case 'flowchartDatabase': {
      const ry = Math.min(18, h * 0.16);
      const d = `M 0 ${ry} A ${w / 2} ${ry} 0 0 1 ${w} ${ry} V ${h - ry} A ${w / 2} ${ry} 0 0 1 0 ${h - ry} Z M 0 ${ry} A ${w / 2} ${ry} 0 0 0 ${w} ${ry}`;
      shapeObj = new Path(d, {
        ...common,
        stroke: el.stroke && el.stroke !== 'transparent' ? el.stroke : '#FFFFFF',
        strokeWidth: Math.max(1.5, el.strokeWidth || 1.5),
      });
      break;
    }
    case 'flowchartProcess':
    case 'rectangle':
    default:
      shapeObj = new Rect({
        ...common,
        width: w,
        height: h,
      });
      break;
  }

  if (el.text && el.shapeKind !== 'line') {
    shapeObj.set({ left: 0, top: 0, angle: 0 });
    const label = new Textbox(el.text, {
      left: 10,
      top: Math.max(4, h / 2 - (el.fontSize || 16) * 0.65),
      width: Math.max(20, w - 20),
      originX: 'left',
      originY: 'top',
      fontSize: el.fontSize || 16,
      fontFamily: 'Plus Jakarta Sans',
      fill: el.textColor || '#FFFFFF',
      textAlign: 'center',
      editable: false,
    });
    const grp = new Group([shapeObj, label], {
      left: el.x,
      top: el.y,
      originX: 'left',
      originY: 'top',
      angle: el.rotation || 0,
      opacity: el.opacity ?? 1,
    });
    return grp;
  }

  return shapeObj;
}

export async function createFabricObjectFromElement(
  el: SlideElement,
  isDarkSlide = false
): Promise<FabricObject | null> {
  if (!el.visible) return null;

  let obj: FabricObject | null = null;

  if (el.type === 'text') {
    const displayedText = formatListText(el.text, el.listType);
    const scaleMult = el.scriptMode === 'normal' ? 1 : 0.72;
    const tb = new Textbox(displayedText, {
      left: el.x,
      top: el.y,
      width: Math.max(40, el.width),
      originX: 'left',
      originY: 'top',
      fontFamily: el.fontFamily || 'Plus Jakarta Sans',
      fontSize: Math.round((el.fontSize || 20) * scaleMult),
      fontWeight: el.fontWeight || 'normal',
      fontStyle: el.fontStyle || 'normal',
      underline: el.underline,
      linethrough: el.linethrough,
      fill: el.color || '#0F172A',
      backgroundColor: el.highlightColor || el.backgroundColor || undefined,
      textAlign: el.textAlign || 'left',
      lineHeight: el.lineHeight || 1.3,
      charSpacing: el.charSpacing || 0,
      padding: el.padding ?? 8,
      angle: el.rotation || 0,
      opacity: el.opacity ?? 1,
      shadow: buildShadow(el),
      splitByGrapheme: false,
    });
    obj = tb;
  } else if (el.type === 'shape') {
    obj = createShapeFabricObject(el);
  } else if (el.type === 'image') {
    try {
      const img = await FabricImage.fromURL(el.src, { crossOrigin: 'anonymous' });
      const natW = img.width || 300;
      const natH = img.height || 200;
      img.set({
        left: el.x,
        top: el.y,
        originX: 'left',
        originY: 'top',
        scaleX: el.width / natW,
        scaleY: el.height / natH,
        angle: el.rotation || 0,
        opacity: el.opacity ?? 1,
        stroke: el.borderWidth > 0 ? el.borderColor : undefined,
        strokeWidth: el.borderWidth || 0,
        shadow: buildShadow(el),
      });
      if (el.cropWidth && el.cropHeight) {
        img.set({
          cropX: el.cropX || 0,
          cropY: el.cropY || 0,
          width: el.cropWidth,
          height: el.cropHeight,
          scaleX: el.width / el.cropWidth,
          scaleY: el.height / el.cropHeight,
        });
      }
      obj = img;
    } catch {
      obj = new Rect({
        left: el.x,
        top: el.y,
        width: el.width,
        height: el.height,
        originX: 'left',
        originY: 'top',
        fill: '#E2E8F0',
        stroke: '#94A3B8',
        strokeWidth: 1,
      });
    }
  } else if (el.type === 'chart') {
    const dataUrl =
      el.renderedDataUrl ||
      (await renderChartToDataUrl(el.chart, Math.round(el.width), Math.round(el.height), isDarkSlide));
    if (dataUrl) {
      const img = await FabricImage.fromURL(dataUrl);
      const natW = img.width || el.width;
      const natH = img.height || el.height;
      img.set({
        left: el.x,
        top: el.y,
        originX: 'left',
        originY: 'top',
        scaleX: el.width / natW,
        scaleY: el.height / natH,
        angle: el.rotation || 0,
        opacity: el.opacity ?? 1,
        shadow: buildShadow(el),
      });
      obj = img;
    }
  } else if (el.type === 'table') {
    const tbl = el.table;
    const rows = Math.max(1, tbl.rows);
    const cols = Math.max(1, tbl.cols);
    const cellW = el.width / cols;
    const cellH = el.height / rows;
    const children: FabricObject[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = tbl.cells[r]?.[c] || { text: '' };
        const bg = cell.bgColor || (r === 0 ? tbl.headerBg : tbl.cellBg);
        const fg = cell.textColor || (r === 0 ? tbl.headerTextColor : tbl.cellTextColor);

        children.push(
          new Rect({
            left: c * cellW,
            top: r * cellH,
            width: cellW,
            height: cellH,
            originX: 'left',
            originY: 'top',
            fill: bg,
            stroke: tbl.borderColor || '#CBD5E1',
            strokeWidth: tbl.borderWidth || 1,
          })
        );

        children.push(
          new Textbox(cell.text || '', {
            left: c * cellW + 8,
            top: r * cellH + Math.max(6, (cellH - tbl.fontSize * 1.2) / 2),
            width: Math.max(12, cellW - 16),
            originX: 'left',
            originY: 'top',
            fontFamily: 'DM Sans',
            fontSize: tbl.fontSize || 14,
            fontWeight: cell.bold || r === 0 ? 'bold' : 'normal',
            fill: fg,
            textAlign: cell.align || 'left',
          })
        );
      }
    }

    obj = new Group(children, {
      left: el.x,
      top: el.y,
      originX: 'left',
      originY: 'top',
      angle: el.rotation || 0,
      opacity: el.opacity ?? 1,
      shadow: buildShadow(el),
    });
  } else if (el.type === 'icon') {
    const pathObj = new Path(el.svgPath, {
      left: el.x,
      top: el.y,
      originX: 'left',
      originY: 'top',
      fill: 'transparent',
      stroke: el.color || '#7C3AED',
      strokeWidth: 2,
      strokeLineCap: 'round',
      strokeLineJoin: 'round',
      angle: el.rotation || 0,
      opacity: el.opacity ?? 1,
    });
    const pw = pathObj.width || 24;
    const ph = pathObj.height || 24;
    pathObj.set({
      scaleX: el.width / pw,
      scaleY: el.height / ph,
    });
    obj = pathObj;
  } else if (el.type === 'media') {
    const bgRect = new Rect({
      left: 0,
      top: 0,
      width: el.width,
      height: el.height,
      rx: 12,
      ry: 12,
      originX: 'left',
      originY: 'top',
      fill: '#1E293B',
      stroke: '#6366F1',
      strokeWidth: 2,
    });
    const label = new Textbox(
      `${el.media.mediaType === 'video' ? 'Video' : 'Audio'}: ${el.media.fileName}\n(Plays in Presentation Mode)`,
      {
        left: 16,
        top: el.height / 2 - 22,
        width: Math.max(40, el.width - 32),
        originX: 'left',
        originY: 'top',
        fontFamily: 'DM Sans',
        fontSize: 15,
        fill: '#F8FAFC',
        textAlign: 'center',
      }
    );
    obj = new Group([bgRect, label], {
      left: el.x,
      top: el.y,
      originX: 'left',
      originY: 'top',
      angle: el.rotation || 0,
      opacity: el.opacity ?? 1,
    });
  } else if (el.type === 'group') {
    const childObjs: FabricObject[] = [];
    for (const child of el.children) {
      const co = await createFabricObjectFromElement(child, isDarkSlide);
      if (co) childObjs.push(co);
    }
    if (childObjs.length > 0) {
      obj = new Group(childObjs, {
        left: el.x,
        top: el.y,
        originX: 'left',
        originY: 'top',
        angle: el.rotation || 0,
        opacity: el.opacity ?? 1,
      });
    }
  }

  if (obj) {
    (obj as FabricObject & { data?: { elementId: string } }).data = { elementId: el.id };
    if (el.locked) {
      obj.set({
        lockMovementX: true,
        lockMovementY: true,
        lockRotation: true,
        lockScalingX: true,
        lockScalingY: true,
        hasControls: false,
      });
    }
  }

  return obj;
}

export async function applySlideBackgroundToCanvas(
  canvas: StaticCanvas,
  slide: Slide,
  width: number,
  height: number
): Promise<void> {
  if (slide.background.type === 'solid') {
    canvas.backgroundColor = slide.background.color || '#FFFFFF';
    canvas.backgroundImage = undefined;
  } else if (slide.background.type === 'gradient') {
    const angleRad = ((slide.background.angle || 135) * Math.PI) / 180;
    const x1 = 0.5 - 0.5 * Math.cos(angleRad);
    const y1 = 0.5 - 0.5 * Math.sin(angleRad);
    const x2 = 0.5 + 0.5 * Math.cos(angleRad);
    const y2 = 0.5 + 0.5 * Math.sin(angleRad);

    canvas.backgroundImage = undefined;
    canvas.backgroundColor = new Gradient({
      type: 'linear',
      gradientUnits: 'pixels',
      coords: {
        x1: x1 * width,
        y1: y1 * height,
        x2: x2 * width,
        y2: y2 * height,
      },
      colorStops: [
        { offset: 0, color: slide.background.from },
        { offset: 1, color: slide.background.to },
      ],
    });
  } else if (slide.background.type === 'image') {
    canvas.backgroundColor = '#FFFFFF';
    try {
      const bgImg = await FabricImage.fromURL(slide.background.src, { crossOrigin: 'anonymous' });
      const nw = bgImg.width || width;
      const nh = bgImg.height || height;
      bgImg.set({
        left: 0,
        top: 0,
        originX: 'left',
        originY: 'top',
        scaleX: width / nw,
        scaleY: height / nh,
        opacity: slide.background.opacity ?? 1,
      });
      canvas.backgroundImage = bgImg;
    } catch {
      canvas.backgroundImage = undefined;
    }
  }
}

export async function renderSlideToDataUrl(
  project: PresentationProject,
  slide: Slide,
  format: 'png' | 'jpeg' = 'png',
  multiplier = 2
): Promise<string> {
  const { width, height } = project.dimensions;
  const offscreen = new StaticCanvas(undefined, { width, height });
  const isDark =
    (slide.background.type === 'solid' &&
      ['#0F172A', '#1E293B', '#09090B', '#18181B'].includes(slide.background.color.toUpperCase())) ||
    slide.background.type === 'gradient';

  await applySlideBackgroundToCanvas(offscreen, slide, width, height);

  for (const el of slide.elements) {
    const fObj = await createFabricObjectFromElement(el, isDark);
    if (fObj) offscreen.add(fObj);
  }

  // Master footer / slide number overlay if enabled
  const slideNumber = project.slides.findIndex((s) => s.id === slide.id) + 1;
  if (project.master.showFooter && project.master.footerText) {
    offscreen.add(
      new Textbox(project.master.footerText, {
        left: 36,
        top: height - 32,
        width: 400,
        originX: 'left',
        originY: 'top',
        fontFamily: 'DM Sans',
        fontSize: 12,
        fill: isDark ? 'rgba(248,250,252,0.6)' : 'rgba(15,23,42,0.5)',
      })
    );
  }
  if (project.master.showDate && project.master.dateText) {
    offscreen.add(
      new Textbox(project.master.dateText, {
        left: width / 2 - 100,
        top: height - 32,
        width: 200,
        originX: 'left',
        originY: 'top',
        fontFamily: 'DM Sans',
        fontSize: 12,
        textAlign: 'center',
        fill: isDark ? 'rgba(248,250,252,0.6)' : 'rgba(15,23,42,0.5)',
      })
    );
  }
  if (project.master.showSlideNumbers && slideNumber > 0) {
    offscreen.add(
      new Textbox(String(slideNumber), {
        left: width - 96,
        top: height - 32,
        width: 60,
        originX: 'left',
        originY: 'top',
        fontFamily: 'JetBrains Mono',
        fontSize: 12,
        textAlign: 'right',
        fill: isDark ? 'rgba(248,250,252,0.6)' : 'rgba(15,23,42,0.5)',
      })
    );
  }

  offscreen.renderAll();
  const dataUrl = offscreen.toDataURL({
    format,
    quality: format === 'jpeg' ? 0.92 : 1,
    multiplier,
  });
  offscreen.dispose();
  return dataUrl;
}
