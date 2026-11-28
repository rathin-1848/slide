import JSZip from 'jszip';
import type { PresentationProject, Slide, SlideElement, ShapeKind } from '../types/presentation';
import { createBlankPresentation, uid } from '../templates/templates';

export interface PptxImportReport {
  project: PresentationProject;
  importedSlides: number;
  importedTextBoxes: number;
  importedShapes: number;
  importedImages: number;
  unsupportedWarnings: string[];
}

interface XmlNode {
  tag: string;
  attrs: Record<string, string>;
  text: string;
  children: XmlNode[];
}

function parseXmlSimple(xml: string): XmlNode {
  const root: XmlNode = { tag: 'root', attrs: {}, text: '', children: [] };
  const stack: XmlNode[] = [root];
  const tokenRegex = /<(\/?)([a-zA-Z0-9:_-]+)([^>]*?)(\/?)>|([^<]+)/g;

  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(xml)) !== null) {
    if (match[5] !== undefined) {
      const textVal = match[5]
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'");
      if (stack.length > 0) {
        stack[stack.length - 1].text += textVal;
      }
      continue;
    }

    const isClosing = match[1] === '/';
    const tag = match[2];
    const attrStr = match[3] || '';
    const isSelfClosing = match[4] === '/';

    if (tag.startsWith('?') || tag.startsWith('!')) continue;

    if (isClosing) {
      while (stack.length > 1 && stack[stack.length - 1].tag !== tag) {
        stack.pop();
      }
      if (stack.length > 1) stack.pop();
      continue;
    }

    const attrs: Record<string, string> = {};
    const attrRegex = /([a-zA-Z0-9:_-]+)="([^"]*)"/g;
    let attrMatch: RegExpExecArray | null;
    while ((attrMatch = attrRegex.exec(attrStr)) !== null) {
      attrs[attrMatch[1]] = attrMatch[2];
    }

    const node: XmlNode = { tag, attrs, text: '', children: [] };
    stack[stack.length - 1].children.push(node);
    if (!isSelfClosing) {
      stack.push(node);
    }
  }
  return root;
}

function findAll(node: XmlNode, tagSuffix: string): XmlNode[] {
  const res: XmlNode[] = [];
  if (node.tag === tagSuffix || node.tag.endsWith(`:${tagSuffix}`)) {
    res.push(node);
  }
  for (const c of node.children) {
    res.push(...findAll(c, tagSuffix));
  }
  return res;
}

function findFirst(node: XmlNode, tagSuffix: string): XmlNode | undefined {
  if (node.tag === tagSuffix || node.tag.endsWith(`:${tagSuffix}`)) {
    return node;
  }
  for (const c of node.children) {
    const found = findFirst(c, tagSuffix);
    if (found) return found;
  }
  return undefined;
}

function mapPptxShapeKind(prst?: string): ShapeKind {
  switch (prst) {
    case 'roundRect':
      return 'roundedRectangle';
    case 'ellipse':
      return 'ellipse';
    case 'triangle':
      return 'triangle';
    case 'diamond':
      return 'diamond';
    case 'star5':
      return 'star';
    case 'rightArrow':
      return 'arrowRight';
    case 'leftArrow':
      return 'arrowLeft';
    case 'upArrow':
      return 'arrowUp';
    case 'downArrow':
      return 'arrowDown';
    case 'line':
      return 'line';
    default:
      return 'rectangle';
  }
}

export async function importPptxFile(
  data: ArrayBuffer | Blob | Uint8Array,
  fileName = 'Imported Presentation.pptx'
): Promise<PptxImportReport> {
  const zip = await JSZip.loadAsync(data);
  const warnings = new Set<string>();

  const presEntry = zip.file('ppt/presentation.xml');
  if (!presEntry) {
    throw new Error('Invalid PPTX file: missing ppt/presentation.xml');
  }

  const presXml = parseXmlSimple(await presEntry.async('string'));
  const sldSz = findFirst(presXml, 'sldSz');
  const cxEmu = sldSz?.attrs.cx ? Number(sldSz.attrs.cx) : 9144000;
  const cyEmu = sldSz?.attrs.cy ? Number(sldSz.attrs.cy) : 5143500;
  const is43 = Math.abs(cxEmu / cyEmu - 4 / 3) < 0.1;

  const targetWidth = 960;
  const targetHeight = is43 ? 720 : 540;
  const scaleX = targetWidth / cxEmu;
  const scaleY = targetHeight / cyEmu;

  const slideFiles = Object.keys(zip.files)
    .filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)\.xml/)?.[1] || 0);
      const nb = Number(b.match(/slide(\d+)\.xml/)?.[1] || 0);
      return na - nb;
    });

  if (slideFiles.length === 0) {
    throw new Error('No slides found inside the PPTX archive.');
  }

  const baseTitle = fileName.replace(/\.pptx$/i, '') || 'Imported Presentation';
  const project = createBlankPresentation(baseTitle, is43 ? '4:3' : '16:9');
  project.slides = [];

  let importedTextBoxes = 0;
  let importedShapes = 0;
  let importedImages = 0;

  for (let i = 0; i < slideFiles.length; i++) {
    const slidePath = slideFiles[i];
    const slideXmlStr = await zip.file(slidePath)!.async('string');
    const slideNode = parseXmlSimple(slideXmlStr);

    // Load relationships for embedded media
    const slideNum = slidePath.match(/slide(\d+)\.xml/)?.[1] || `${i + 1}`;
    const relsPath = `ppt/slides/_rels/slide${slideNum}.xml.rels`;
    const relsMap: Record<string, string> = {};
    const relsFile = zip.file(relsPath);
    if (relsFile) {
      const relsXml = parseXmlSimple(await relsFile.async('string'));
      for (const rel of findAll(relsXml, 'Relationship')) {
        if (rel.attrs.Id && rel.attrs.Target) {
          relsMap[rel.attrs.Id] = rel.attrs.Target;
        }
      }
    }

    // Check unsupported OpenXML constructs
    if (findAll(slideNode, 'graphicFrame').length > 0) {
      warnings.add(`Slide ${i + 1}: Embedded SmartArt, native PowerPoint charts, or complex tables (graphicFrame) are not converted automatically.`);
    }
    if (findAll(slideNode, 'timing').length > 0) {
      warnings.add(`Slide ${i + 1}: PowerPoint timeline animations were skipped; re-apply Paradox Slides animations in the Animations tab.`);
    }

    let bgColor = '#FFFFFF';
    const bgNode = findFirst(slideNode, 'bg');
    if (bgNode) {
      const srgb = findFirst(bgNode, 'srgbClr');
      if (srgb?.attrs.val) bgColor = `#${srgb.attrs.val}`;
    }

    const elements: SlideElement[] = [];

    // Shapes & Textboxes (<p:sp>)
    for (const sp of findAll(slideNode, 'sp')) {
      const xfrm = findFirst(sp, 'xfrm');
      const off = xfrm ? findFirst(xfrm, 'off') : undefined;
      const ext = xfrm ? findFirst(xfrm, 'ext') : undefined;

      const x = off?.attrs.x ? Math.round(Number(off.attrs.x) * scaleX) : 64;
      const y = off?.attrs.y ? Math.round(Number(off.attrs.y) * scaleY) : 64;
      const width = ext?.attrs.cx ? Math.max(40, Math.round(Number(ext.attrs.cx) * scaleX)) : 320;
      const height = ext?.attrs.cy ? Math.max(28, Math.round(Number(ext.attrs.cy) * scaleY)) : 80;

      const spPr = findFirst(sp, 'spPr');
      const prstGeom = spPr ? findFirst(spPr, 'prstGeom') : undefined;
      const solidFill = spPr ? findFirst(spPr, 'solidFill') : undefined;
      const srgbFill = solidFill ? findFirst(solidFill, 'srgbClr') : undefined;
      const fillHex = srgbFill?.attrs.val ? `#${srgbFill.attrs.val}` : undefined;

      const txBody = findFirst(sp, 'txBody');
      const paragraphs = txBody ? findAll(txBody, 'p') : [];
      const lines: string[] = [];
      let firstFontSize = 20;
      let firstBold = false;
      let firstItalic = false;
      let firstColor = '#0F172A';

      paragraphs.forEach((p, pIdx) => {
        const runs = findAll(p, 'r');
        let lineText = '';
        runs.forEach((r, rIdx) => {
          const tNode = findFirst(r, 't');
          if (tNode) lineText += tNode.text;
          if (pIdx === 0 && rIdx === 0) {
            const rPr = findFirst(r, 'rPr');
            if (rPr?.attrs.sz) firstFontSize = Math.max(10, Math.round(Number(rPr.attrs.sz) / 100));
            if (rPr?.attrs.b === '1') firstBold = true;
            if (rPr?.attrs.i === '1') firstItalic = true;
            const rClr = rPr ? findFirst(rPr, 'srgbClr') : undefined;
            if (rClr?.attrs.val) firstColor = `#${rClr.attrs.val}`;
          }
        });
        if (lineText.trim()) lines.push(lineText);
      });

      const fullText = lines.join('\n');

      if (fillHex && prstGeom?.attrs.prst && prstGeom.attrs.prst !== 'rect') {
        importedShapes += 1;
        elements.push({
          id: uid('shp'),
          name: `Shape ${importedShapes}`,
          type: 'shape',
          shapeKind: mapPptxShapeKind(prstGeom.attrs.prst),
          x,
          y,
          width,
          height,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          fill: fillHex,
          stroke: 'transparent',
          strokeWidth: 0,
          text: fullText || undefined,
          textColor: firstColor,
          fontSize: firstFontSize,
        });
      } else if (fullText.trim()) {
        importedTextBoxes += 1;
        elements.push({
          id: uid('txt'),
          name: importedTextBoxes === 1 ? 'Title' : `Text ${importedTextBoxes}`,
          type: 'text',
          x,
          y,
          width,
          height,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          text: fullText,
          fontFamily: 'Plus Jakarta Sans',
          fontSize: firstFontSize,
          fontWeight: firstBold ? 'bold' : 'normal',
          fontStyle: firstItalic ? 'italic' : 'normal',
          underline: false,
          linethrough: false,
          color: firstColor,
          backgroundColor: fillHex,
          textAlign: 'left',
          lineHeight: 1.3,
          charSpacing: 0,
          listType: 'none',
          scriptMode: 'normal',
          padding: 8,
        });
      } else if (fillHex) {
        importedShapes += 1;
        elements.push({
          id: uid('shp'),
          name: `Shape ${importedShapes}`,
          type: 'shape',
          shapeKind: mapPptxShapeKind(prstGeom?.attrs.prst),
          x,
          y,
          width,
          height,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          fill: fillHex,
          stroke: 'transparent',
          strokeWidth: 0,
        });
      }
    }

    // Embedded Images (<p:pic>)
    for (const pic of findAll(slideNode, 'pic')) {
      const blip = findFirst(pic, 'blip');
      const rEmbed = blip?.attrs['r:embed'];
      if (!rEmbed || !relsMap[rEmbed]) continue;
      const target = relsMap[rEmbed].replace(/^\.\.\//, 'ppt/');
      const mediaFile = zip.file(target) || zip.file(`ppt/slides/${relsMap[rEmbed]}`);
      if (!mediaFile) continue;

      const bytes = await mediaFile.async('uint8array');
      let bin = '';
      for (let k = 0; k < bytes.length; k++) bin += String.fromCharCode(bytes[k]);
      const ext = target.split('.').pop()?.toLowerCase() || 'png';
      const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'svg' ? 'image/svg+xml' : 'image/png';
      const dataUrl = `data:${mime};base64,${btoa(bin)}`;

      const xfrm = findFirst(pic, 'xfrm');
      const off = xfrm ? findFirst(xfrm, 'off') : undefined;
      const extNode = xfrm ? findFirst(xfrm, 'ext') : undefined;
      const x = off?.attrs.x ? Math.round(Number(off.attrs.x) * scaleX) : 80;
      const y = off?.attrs.y ? Math.round(Number(off.attrs.y) * scaleY) : 80;
      const width = extNode?.attrs.cx ? Math.max(40, Math.round(Number(extNode.attrs.cx) * scaleX)) : 320;
      const height = extNode?.attrs.cy ? Math.max(40, Math.round(Number(extNode.attrs.cy) * scaleY)) : 220;

      importedImages += 1;
      elements.push({
        id: uid('img'),
        name: `Imported Image ${importedImages}`,
        type: 'image',
        src: dataUrl,
        alt: `Imported slide image ${importedImages}`,
        x,
        y,
        width,
        height,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        borderColor: 'transparent',
        borderWidth: 0,
        cornerRadius: 0,
      });
    }

    const slide: Slide = {
      id: uid('slide'),
      title: `Slide ${i + 1}`,
      layout: 'blank',
      background: { type: 'solid', color: bgColor },
      elements,
      notes: '',
      transition: { effect: 'none', duration: 400 },
    };
    project.slides.push(slide);
  }

  return {
    project,
    importedSlides: project.slides.length,
    importedTextBoxes,
    importedShapes,
    importedImages,
    unsupportedWarnings: Array.from(warnings),
  };
}
