import type { AccessibilityIssue, PresentationProject, Slide } from '../types/presentation';
import { getContrastRatio } from './color';

function getSlideBackgroundHex(slide: Slide): string {
  if (slide.background.type === 'solid') return slide.background.color;
  if (slide.background.type === 'gradient') return slide.background.from;
  return '#FFFFFF';
}

export function checkPresentationAccessibility(project: PresentationProject): AccessibilityIssue[] {
  const issues: AccessibilityIssue[] = [];

  project.slides.forEach((slide, slideIndex) => {
    const textElements = slide.elements.filter((el) => el.type === 'text');
    const hasHeading = textElements.some(
      (el) => el.role === 'title' || el.fontSize >= 24
    );

    if (!hasHeading && !slide.title.trim()) {
      issues.push({
        id: `acc-${slide.id}-title`,
        slideId: slide.id,
        slideIndex,
        severity: 'warning',
        category: 'slide-title',
        message: `Slide ${slideIndex + 1} has no clear heading or title.`,
        suggestion: 'Add a title text box (24pt or larger) so screen readers can navigate slides.',
      });
    }

    const bgHex = getSlideBackgroundHex(slide);

    for (const el of slide.elements) {
      if (el.type === 'image') {
        if (!el.alt || !el.alt.trim()) {
          issues.push({
            id: `acc-${slide.id}-${el.id}-alt`,
            slideId: slide.id,
            slideIndex,
            elementId: el.id,
            severity: 'error',
            category: 'alt-text',
            message: `Image "${el.name}" on Slide ${slideIndex + 1} is missing alt text.`,
            suggestion: 'Add descriptive alt text in the Right Properties panel for screen readers.',
          });
        }
      }

      if (el.type === 'text') {
        if (el.fontSize < 12) {
          issues.push({
            id: `acc-${slide.id}-${el.id}-size`,
            slideId: slide.id,
            slideIndex,
            elementId: el.id,
            severity: 'warning',
            category: 'font-size',
            message: `Text "${el.name}" uses ${el.fontSize}px font on Slide ${slideIndex + 1}.`,
            suggestion: 'Increase font size to at least 14px–18px for comfortable presentation readability.',
          });
        }

        const effectiveBg = el.backgroundColor || bgHex;
        const ratio = getContrastRatio(el.color, effectiveBg);
        const minRequired = el.fontSize >= 24 ? 3.0 : 4.5;
        if (ratio !== null && ratio < minRequired) {
          issues.push({
            id: `acc-${slide.id}-${el.id}-contrast`,
            slideId: slide.id,
            slideIndex,
            elementId: el.id,
            severity: 'error',
            category: 'contrast',
            message: `Low contrast (${ratio.toFixed(2)}:1) on "${el.name}" in Slide ${slideIndex + 1}.`,
            suggestion: `Adjust text color (${el.color}) or background (${effectiveBg}) to meet WCAG AA (${minRequired}:1).`,
          });
        }
      }
    }
  });

  return issues;
}
