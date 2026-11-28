import JSZip from 'jszip';
import type { PresentationProject, SlideElement } from '../types/presentation';

export interface PslideManifest {
  format: 'paradox-slides-project';
  version: '1.0';
  createdBy: 'Paradox Slides (Paradox Orbit)';
  title: string;
  slideCount: number;
  exportedAt: string;
}

function dataUrlToUint8Array(dataUrl: string): { mime: string; bytes: Uint8Array } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const mime = match[1];
  const b64 = match[2];
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { mime, bytes };
}

function uint8ArrayToDataUrl(bytes: Uint8Array, mime: string): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

function extensionFromMime(mime: string): string {
  if (mime.includes('png')) return 'png';
  if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('svg')) return 'svg';
  if (mime.includes('mp3') || mime.includes('mpeg')) return 'mp3';
  if (mime.includes('wav')) return 'wav';
  if (mime.includes('mp4')) return 'mp4';
  if (mime.includes('webm')) return 'webm';
  return 'bin';
}

function mimeFromPath(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.mp4')) return 'video/mp4';
  if (lower.endsWith('.webm')) return 'video/webm';
  return 'application/octet-stream';
}

export async function packPslideBlob(project: PresentationProject): Promise<Blob> {
  const zip = new JSZip();
  const cloned: PresentationProject = JSON.parse(JSON.stringify(project));
  let assetCounter = 0;

  const extractAsset = (dataUrl: string, prefix: string): string => {
    const parsed = dataUrlToUint8Array(dataUrl);
    if (!parsed) return dataUrl;
    assetCounter += 1;
    const ext = extensionFromMime(parsed.mime);
    const assetPath = `assets/${prefix}-${assetCounter}.${ext}`;
    zip.file(assetPath, parsed.bytes);
    return assetPath;
  };

  const processElements = (elements: SlideElement[]) => {
    for (const el of elements) {
      if (el.type === 'image' && el.src.startsWith('data:')) {
        el.src = extractAsset(el.src, 'img');
      } else if (el.type === 'media' && el.media.dataUrl.startsWith('data:')) {
        el.media.dataUrl = extractAsset(el.media.dataUrl, 'media');
      } else if (el.type === 'chart' && el.renderedDataUrl?.startsWith('data:')) {
        delete el.renderedDataUrl; // Regenerated dynamically on load
      } else if (el.type === 'group') {
        processElements(el.children);
      }
    }
  };

  for (const slide of cloned.slides) {
    if (slide.background.type === 'image' && slide.background.src.startsWith('data:')) {
      slide.background.src = extractAsset(slide.background.src, 'bg');
    }
    processElements(slide.elements);
  }

  const manifest: PslideManifest = {
    format: 'paradox-slides-project',
    version: '1.0',
    createdBy: 'Paradox Slides (Paradox Orbit)',
    title: cloned.title,
    slideCount: cloned.slides.length,
    exportedAt: new Date().toISOString(),
  };

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('presentation.json', JSON.stringify(cloned, null, 2));

  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

export async function unpackPslideFile(data: ArrayBuffer | Blob | Uint8Array): Promise<PresentationProject> {
  const zip = await JSZip.loadAsync(data);
  const presFile = zip.file('presentation.json');
  if (!presFile) {
    throw new Error('Invalid .pslide package: missing presentation.json');
  }

  const rawJson = await presFile.async('string');
  const project = JSON.parse(rawJson) as PresentationProject;

  if (!project || !Array.isArray(project.slides)) {
    throw new Error('Invalid .pslide project structure.');
  }

  const restoreAsset = async (assetRef: string): Promise<string> => {
    if (!assetRef.startsWith('assets/')) return assetRef;
    const entry = zip.file(assetRef);
    if (!entry) return assetRef;
    const bytes = await entry.async('uint8array');
    return uint8ArrayToDataUrl(bytes, mimeFromPath(assetRef));
  };

  const restoreElements = async (elements: SlideElement[]) => {
    for (const el of elements) {
      if (el.type === 'image') {
        el.src = await restoreAsset(el.src);
      } else if (el.type === 'media') {
        el.media.dataUrl = await restoreAsset(el.media.dataUrl);
      } else if (el.type === 'group') {
        await restoreElements(el.children);
      }
    }
  };

  for (const slide of project.slides) {
    if (slide.background.type === 'image') {
      slide.background.src = await restoreAsset(slide.background.src);
    }
    await restoreElements(slide.elements);
  }

  return {
    ...project,
    updatedAt: Date.now(),
  };
}
