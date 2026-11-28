import PptxGenJS from 'pptxgenjs';
import type {
  PresentationProject,
  ShapeKind,
  SlideElement,
} from '../types/presentation';
import { OBJECT_ANIMATIONS } from '../animations/animationEngine';
import { SLIDE_TRANSITIONS } from '../transitions/transitionEngine';

export interface PptxExportReport {
  blob: Blob;
  warnings: string[];
  exportedSlides: number;
}

function stripHash(hex?: string, fallback = '0F172A'): string {
  if (!hex || hex === 'transparent') return fallback;
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    return cleaned
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return cleaned.toUpperCase();
  }
  return fallback;
}

function mapShapeToPptx(pptx: PptxGenJS, kind: ShapeKind): PptxGenJS.SHAPE_NAME {
  const s = pptx.ShapeType;
  switch (kind) {
    case 'roundedRectangle':
      return s.roundRect;
    case 'circle':
    case 'ellipse':
      return s.ellipse;
    case 'triangle':
      return s.triangle;
    case 'diamond':
      return s.diamond;
    case 'star':
      return s.star5;
    case 'arrowRight':
      return s.rightArrow;
    case 'arrowLeft':
      return s.leftArrow;
    case 'arrowUp':
      return s.upArrow;
    case 'arrowDown':
      return s.downArrow;
    case 'line':
      return s.line;
    case 'speechBubble':
      return s.wedgeRoundRectCallout;
    case 'flowchartProcess':
      return s.flowChartProcess;
    case 'flowchartDecision':
      return s.flowChartDecision;
    case 'flowchartTerminator':
      return s.flowChartTerminator;
    case 'flowchartDatabase':
      return s.flowChartMagneticDisk;
    case 'rectangle':
    default:
      return s.rect;
  }
}

export async function exportPresentationToPptx(project: PresentationProject): Promise<PptxExportReport> {
  const pptx = new PptxGenJS();
  const warnings: string[] = [];

  const slideWInches = 10;
  const slideHInches = (project.dimensions.height / project.dimensions.width) * 10;
  pptx.defineLayout({ name: 'PARADOX_CUSTOM', width: slideWInches, height: slideHInches });
  pptx.layout = 'PARADOX_CUSTOM';
  pptx.title = project.title;
  pptx.author = project.author || 'Paradox Slides';

  const pxToInX = (px: number) => (px / project.dimensions.width) * slideWInches;
  const pxToInY = (px: number) => (px / project.dimensions.height) * slideHInches;

  const renderElement = (
    pptxSlide: PptxGenJS.Slide,
    el: SlideElement,
    slideIndex: number,
    offsetX = 0,
    offsetY = 0
  ) => {
    if (!el.visible) return;
    const x = pxToInX(el.x + offsetX);
    const y = pxToInY(el.y + offsetY);
    const w = Math.max(0.1, pxToInX(el.width));
    const h = Math.max(0.1, pxToInY(el.height));

    if (el.animation && el.animation.effect !== 'none') {
      const animMeta = OBJECT_ANIMATIONS.find((a) => a.id === el.animation?.effect);
      if (animMeta && !animMeta.pptxSupported) {
        warnings.push(
          `Slide ${slideIndex + 1} ("${el.name}"): "${animMeta.label}" animation is preserved in .pslide but cannot be exported natively via PptxGenJS.`
        );
      }
    }

    if (el.type === 'group') {
      for (const child of el.children) {
        renderElement(pptxSlide, child, slideIndex, el.x + offsetX, el.y + offsetY);
      }
      return;
    }

    if (el.type === 'text') {
      const lines = el.text.split('\n');
      const textItems: PptxGenJS.TextProps[] = lines.map((line, idx) => ({
        text: line + (idx < lines.length - 1 ? '\n' : ''),
        options: {
          bullet:
            el.listType === 'bullet'
              ? true
              : el.listType === 'numbered'
                ? { type: 'number' }
                : undefined,
          superscript: el.scriptMode === 'superscript',
          subscript: el.scriptMode === 'subscript',
        },
      }));

      pptxSlide.addText(textItems, {
        x,
        y,
        w,
        h,
        fontFace: el.fontFamily || 'Arial',
        fontSize: Math.round(el.fontSize * 0.75),
        bold: el.fontWeight === 'bold',
        italic: el.fontStyle === 'italic',
        underline: el.underline ? { style: 'sng' } : undefined,
        strike: el.linethrough,
        color: stripHash(el.color, '0F172A'),
        fill: el.backgroundColor ? { color: stripHash(el.backgroundColor, 'FFFFFF') } : undefined,
        align: el.textAlign === 'justify' ? 'justify' : el.textAlign,
        valign: 'top',
        rotate: el.rotation || 0,
        hyperlink: el.hyperlink ? { url: el.hyperlink } : undefined,
      });
      return;
    }

    if (el.type === 'shape') {
      const shapeType = mapShapeToPptx(pptx, el.shapeKind);
      if (el.text) {
        pptxSlide.addText(el.text, {
          shape: shapeType,
          x,
          y,
          w,
          h,
          fill: el.fill === 'transparent' ? undefined : { color: stripHash(el.fill, '7C3AED') },
          line:
            el.stroke && el.stroke !== 'transparent' && el.strokeWidth > 0
              ? { color: stripHash(el.stroke), width: el.strokeWidth }
              : undefined,
          color: stripHash(el.textColor, 'FFFFFF'),
          fontSize: Math.round((el.fontSize || 16) * 0.75),
          align: 'center',
          valign: 'middle',
          rotate: el.rotation || 0,
        });
      } else {
        pptxSlide.addShape(shapeType, {
          x,
          y,
          w,
          h,
          fill: el.fill === 'transparent' ? undefined : { color: stripHash(el.fill, '7C3AED') },
          line:
            el.stroke && el.stroke !== 'transparent' && el.strokeWidth > 0
              ? { color: stripHash(el.stroke), width: el.strokeWidth }
              : undefined,
          rotate: el.rotation || 0,
        });
      }
      return;
    }

    if (el.type === 'image') {
      if (el.src.startsWith('data:')) {
        pptxSlide.addImage({
          data: el.src,
          x,
          y,
          w,
          h,
          rotate: el.rotation || 0,
        });
      }
      return;
    }

    if (el.type === 'table') {
      const tableRows: PptxGenJS.TableRow[] = el.table.cells.map((row, rIdx) =>
        row.map((cell) => ({
          text: cell.text,
          options: {
            fill: {
              color: stripHash(
                cell.bgColor || (rIdx === 0 ? el.table.headerBg : el.table.cellBg),
                rIdx === 0 ? '7C3AED' : 'FFFFFF'
              ),
            },
            color: stripHash(
              cell.textColor || (rIdx === 0 ? el.table.headerTextColor : el.table.cellTextColor),
              rIdx === 0 ? 'FFFFFF' : '0F172A'
            ),
            bold: cell.bold || rIdx === 0,
            align: cell.align || 'left',
            fontSize: Math.round(el.table.fontSize * 0.75),
          },
        }))
      );

      pptxSlide.addTable(tableRows, {
        x,
        y,
        w,
        h,
        border: {
          type: 'solid',
          color: stripHash(el.table.borderColor, 'CBD5E1'),
          pt: el.table.borderWidth || 1,
        },
      });
      return;
    }

    if (el.type === 'chart') {
      const c = el.chart;
      const chartTypeMap: Record<string, PptxGenJS.CHART_NAME> = {
        bar: pptx.ChartType.bar,
        line: pptx.ChartType.line,
        pie: pptx.ChartType.pie,
        doughnut: pptx.ChartType.doughnut,
        area: pptx.ChartType.area,
        scatter: pptx.ChartType.scatter,
      };
      const pptxType = chartTypeMap[c.chartType] || pptx.ChartType.bar;
      const dataSeries = c.datasets.map((ds) => ({
        name: ds.label,
        labels: c.labels,
        values: ds.data,
      }));

      pptxSlide.addChart(pptxType, dataSeries, {
        x,
        y,
        w,
        h,
        title: c.title,
        showTitle: Boolean(c.title),
        showLegend: c.showLegend,
        chartColors: c.datasets.map((d) => stripHash(d.color, '7C3AED')),
      });
      return;
    }

    if (el.type === 'media') {
      warnings.push(
        `Slide ${slideIndex + 1} ("${el.name}"): Browser-embedded ${el.media.mediaType} is preserved in .pslide; PPTX export includes a placeholder label.`
      );
      pptxSlide.addText(`[${el.media.mediaType.toUpperCase()}: ${el.media.fileName}]`, {
        x,
        y,
        w,
        h,
        fill: { color: 'F1F5F9' },
        color: '475569',
        align: 'center',
        valign: 'middle',
      });
    }
  };

  project.slides.forEach((slide, idx) => {
    const pptxSlide = pptx.addSlide();

    if (slide.background.type === 'solid') {
      pptxSlide.background = { color: stripHash(slide.background.color, 'FFFFFF') };
    } else if (slide.background.type === 'gradient') {
      pptxSlide.background = { color: stripHash(slide.background.from, '7C3AED') };
      warnings.push(
        `Slide ${idx + 1}: Gradient background simplified to primary stop color in PPTX; full gradient is preserved in .pslide.`
      );
    } else if (slide.background.type === 'image' && slide.background.src.startsWith('data:')) {
      pptxSlide.background = { data: slide.background.src };
    }

    if (slide.transition.effect !== 'none') {
      const trMeta = SLIDE_TRANSITIONS.find((t) => t.id === slide.transition.effect);
      if (trMeta && !trMeta.pptxSupported) {
        warnings.push(
          `Slide ${idx + 1}: "${trMeta.label}" transition is preserved in .pslide but is not supported by PptxGenJS.`
        );
      }
    }

    for (const el of slide.elements) {
      renderElement(pptxSlide, el, idx);
    }

    if (slide.notes.trim()) {
      pptxSlide.addNotes(slide.notes);
    }
  });

  const out = await pptx.write({ outputType: 'blob' });
  return {
    blob: out as Blob,
    warnings: Array.from(new Set(warnings)),
    exportedSlides: project.slides.length,
  };
}
