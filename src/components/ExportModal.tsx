import React, { useState } from 'react';
import { AlertTriangle, Archive, CheckCircle2, FileDown, FileText, Image as ImageIcon } from 'lucide-react';
import { usePresentationStore } from '../stores/usePresentationStore';
import { exportPresentationToPptx } from '../exporters/pptxExporter';
import { exportPresentationToPdf } from '../exporters/pdfExporter';
import { exportAllSlidesAsZip, exportSlideImage, triggerDownload } from '../exporters/imageExporter';
import { packPslideBlob } from '../exporters/pslidePackage';
import { Modal } from './Modal';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ open, onClose }) => {
  const project = usePresentationStore((s) => s.activeProject);
  const activeSlideId = usePresentationStore((s) => s.activeSlideId);
  const pushToast = usePresentationStore((s) => s.pushToast);

  const [busy, setBusy] = useState<string | null>(null);
  const [pdfScope, setPdfScope] = useState<'all' | 'current' | 'selected'>('all');
  const [selectedSlideIndices, setSelectedSlideIndices] = useState<number[]>([0]);
  const [imgFormat, setImgFormat] = useState<'png' | 'jpeg'>('png');
  const [pptxWarnings, setPptxWarnings] = useState<string[] | null>(null);

  if (!project) return null;

  const currentIdx = Math.max(
    0,
    project.slides.findIndex((s) => s.id === activeSlideId)
  );
  const safeBaseName = (project.title || 'Paradox-Presentation').replace(/[^\w\s-]/g, '').trim() || 'Paradox-Presentation';

  const handlePptx = async () => {
    setBusy('pptx');
    setPptxWarnings(null);
    try {
      const report = await exportPresentationToPptx(project);
      triggerDownload(report.blob, `${safeBaseName}.pptx`);
      setPptxWarnings(report.warnings);
      pushToast({
        title: 'PowerPoint (.pptx) exported',
        description: `${report.exportedSlides} slides generated via PptxGenJS.`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'PPTX export failed',
        description: err instanceof Error ? err.message : 'Unable to generate PPTX.',
        variant: 'error',
      });
    } finally {
      setBusy(null);
    }
  };

  const handlePdf = async () => {
    setBusy('pdf');
    try {
      let indices: number[] | undefined;
      if (pdfScope === 'current') indices = [currentIdx];
      if (pdfScope === 'selected') {
        indices = selectedSlideIndices.length > 0 ? selectedSlideIndices : [currentIdx];
      }
      const blob = await exportPresentationToPdf(project, indices);
      triggerDownload(blob, `${safeBaseName}.pdf`);
      pushToast({ title: 'PDF exported cleanly', variant: 'success' });
    } catch (err) {
      pushToast({
        title: 'PDF export failed',
        description: err instanceof Error ? err.message : 'Unable to generate PDF.',
        variant: 'error',
      });
    } finally {
      setBusy(null);
    }
  };

  const handleCurrentImage = async () => {
    setBusy('img-one');
    try {
      const blob = await exportSlideImage(project, currentIdx, imgFormat);
      triggerDownload(blob, `${safeBaseName}-slide-${currentIdx + 1}.${imgFormat === 'jpeg' ? 'jpg' : 'png'}`);
      pushToast({ title: `Slide ${currentIdx + 1} exported as ${imgFormat.toUpperCase()}`, variant: 'success' });
    } finally {
      setBusy(null);
    }
  };

  const handleAllImagesZip = async () => {
    setBusy('img-zip');
    try {
      const blob = await exportAllSlidesAsZip(project, imgFormat);
      triggerDownload(blob, `${safeBaseName}-slides-${imgFormat}.zip`);
      pushToast({ title: `All slides exported as ${imgFormat.toUpperCase()} ZIP`, variant: 'success' });
    } finally {
      setBusy(null);
    }
  };

  const handlePslide = async () => {
    setBusy('pslide');
    try {
      const blob = await packPslideBlob(project);
      triggerDownload(blob, `${safeBaseName}.pslide`);
      pushToast({ title: 'Paradox Slides Project (.pslide) downloaded', variant: 'success' });
    } finally {
      setBusy(null);
    }
  };

  const toggleSlideIndex = (idx: number) => {
    setSelectedSlideIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Download & Export Presentation"
      subtitle="All exports run 100% locally in your browser with zero watermarks."
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Native .pslide */}
        <div className="rounded-xl border border-violet-200 dark:border-violet-800/70 bg-violet-50/50 dark:bg-violet-950/20 p-4 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Archive className="w-5 h-5 text-violet-600 dark:text-violet-400 mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Paradox Slides Project (.pslide)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Lossless ZIP archive preserving all slides, animations, transitions, charts, media, and notes.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void handlePslide()}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {busy === 'pslide' ? 'Packaging...' : 'Download .pslide'}
          </button>
        </div>

        {/* PowerPoint .pptx */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <FileDown className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Microsoft PowerPoint (.pptx)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Editable text, shapes, tables, charts, images, and speaker notes via PptxGenJS.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void handlePptx()}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {busy === 'pptx' ? 'Building PPTX...' : 'Export .pptx'}
            </button>
          </div>

          {pptxWarnings !== null && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 text-xs space-y-1.5">
              {pptxWarnings.length === 0 ? (
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  All slide elements exported cleanly to PowerPoint.
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    PPTX Compatibility Notes ({pptxWarnings.length})
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">
                    {pptxWarnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>

        {/* PDF */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  PDF Document (.pdf)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  High-resolution print-ready export via jsPDF.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void handlePdf()}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {busy === 'pdf' ? 'Rendering...' : 'Export .pdf'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="pdfScope"
                checked={pdfScope === 'all'}
                onChange={() => setPdfScope('all')}
                className="accent-violet-600"
              />
              All slides ({project.slides.length})
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="pdfScope"
                checked={pdfScope === 'current'}
                onChange={() => setPdfScope('current')}
                className="accent-violet-600"
              />
              Current slide (#{currentIdx + 1})
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="pdfScope"
                checked={pdfScope === 'selected'}
                onChange={() => setPdfScope('selected')}
                className="accent-violet-600"
              />
              Select slides
            </label>
          </div>

          {pdfScope === 'selected' && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {project.slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSlideIndex(idx)}
                  className={`px-2.5 py-1 rounded text-xs font-mono tabular-nums border ${
                    selectedSlideIndices.includes(idx)
                      ? 'bg-violet-600 text-white border-violet-600'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Images */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ImageIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Image Export (PNG / JPEG)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Export the current slide or all slides bundled as a ZIP archive.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setImgFormat('png')}
                className={`px-2.5 py-1 rounded text-xs font-medium border ${
                  imgFormat === 'png'
                    ? 'bg-violet-600 text-white border-violet-600'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                PNG
              </button>
              <button
                type="button"
                onClick={() => setImgFormat('jpeg')}
                className={`px-2.5 py-1 rounded text-xs font-medium border ${
                  imgFormat === 'jpeg'
                    ? 'bg-violet-600 text-white border-violet-600'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                JPEG
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void handleCurrentImage()}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {busy === 'img-one' ? 'Exporting...' : `Current Slide (.${imgFormat})`}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void handleAllImagesZip()}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {busy === 'img-zip' ? 'Zipping...' : 'All Slides (.zip)'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
