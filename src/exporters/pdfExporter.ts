import { jsPDF } from 'jspdf';
import type { PresentationProject } from '../types/presentation';
import { renderSlideToDataUrl } from '../canvas/shapeFactory';

export async function exportPresentationToPdf(
  project: PresentationProject,
  slideIndices?: number[]
): Promise<Blob> {
  const { width, height } = project.dimensions;
  const orientation = width >= height ? 'landscape' : 'portrait';
  const pdf = new jsPDF({
    orientation,
    unit: 'px',
    format: [width, height],
    hotfixes: ['px_scaling'],
  });

  const targetIndices =
    slideIndices && slideIndices.length > 0
      ? slideIndices.filter((i) => i >= 0 && i < project.slides.length)
      : project.slides.map((_, i) => i);

  for (let i = 0; i < targetIndices.length; i++) {
    const slide = project.slides[targetIndices[i]];
    if (i > 0) {
      pdf.addPage([width, height], orientation);
    }
    const dataUrl = await renderSlideToDataUrl(project, slide, 'jpeg', 2);
    pdf.addImage(dataUrl, 'JPEG', 0, 0, width, height, undefined, 'FAST');
  }

  return pdf.output('blob');
}
