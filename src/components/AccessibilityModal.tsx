import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { usePresentationStore } from '../stores/usePresentationStore';
import { checkPresentationAccessibility } from '../utils/accessibility';
import { Modal } from './Modal';

interface AccessibilityModalProps {
  open: boolean;
  onClose: () => void;
}

export const AccessibilityModal: React.FC<AccessibilityModalProps> = ({ open, onClose }) => {
  const project = usePresentationStore((s) => s.activeProject);
  const setActiveSlide = usePresentationStore((s) => s.setActiveSlide);
  const setSelectedElements = usePresentationStore((s) => s.setSelectedElements);

  if (!project) return null;

  const issues = checkPresentationAccessibility(project);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Presentation Accessibility Checker"
      subtitle="Audits WCAG AA text contrast, image alt descriptions, readable font sizes, and slide headings."
      maxWidth="max-w-xl"
    >
      {issues.length === 0 ? (
        <div className="py-8 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            No accessibility issues detected
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            All {project.slides.length} slides meet baseline contrast, heading, and alt-text checks.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {issues.map((issue) => (
            <div
              key={issue.id}
              className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                {issue.severity === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                )}
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{issue.message}</p>
                  <p className="text-slate-500 dark:text-slate-400">{issue.suggestion}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveSlide(issue.slideId);
                  if (issue.elementId) setSelectedElements([issue.elementId]);
                  onClose();
                }}
                className="px-2.5 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Inspect Slide {issue.slideIndex + 1}
              </button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
};
