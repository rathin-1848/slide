import JSZip from 'jszip';
import type { PresentationProject } from '../types/presentation';
import { renderSlideToDataUrl } from '../canvas/shapeFactory';

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
  const binary = atob(parts[1]);
  const arr = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    arr[i] = binary.charCodeAt(i);
  }
  return new Blob([arr], { type: mime });
}

export async function exportSlideImage(
  project: PresentationProject,
  slideIndex: number,
  format: 'png' | 'jpeg' = 'png'
): Promise<Blob> {
  const slide = project.slides[slideIndex];
  if (!slide) throw new Error('Slide not found');
  const dataUrl = await renderSlideToDataUrl(project, slide, format, 2);
  return dataUrlToBlob(dataUrl);
}

export async function exportAllSlidesAsZip(
  project: PresentationProject,
  format: 'png' | 'jpeg' = 'png'
): Promise<Blob> {
  const zip = new JSZip();
  const ext = format === 'jpeg' ? 'jpg' : 'png';

  for (let i = 0; i < project.slides.length; i++) {
    const slide = project.slides[i];
    const dataUrl = await renderSlideToDataUrl(project, slide, format, 2);
    const b64 = dataUrl.split(',')[1];
    const padded = String(i + 1).padStart(2, '0');
    zip.file(`slide-${padded}.${ext}`, b64, { base64: true });
  }

  return zip.generateAsync({ type: 'blob' });
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
