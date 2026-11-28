import type { SlideTransition, TransitionEffect } from '../types/presentation';

export interface TransitionMetadata {
  id: TransitionEffect;
  label: string;
  pptxSupported: boolean;
  keyframeName: string;
  description: string;
}

export const SLIDE_TRANSITIONS: TransitionMetadata[] = [
  {
    id: 'none',
    label: 'None',
    pptxSupported: true,
    keyframeName: '',
    description: 'Immediate cut between slides.',
  },
  {
    id: 'fade',
    label: 'Fade',
    pptxSupported: true,
    keyframeName: 'ps-fade-in',
    description: 'Smooth opacity cross-fade into the slide.',
  },
  {
    id: 'slide',
    label: 'Slide',
    pptxSupported: true,
    keyframeName: 'ps-transition-slide',
    description: 'Slide enters horizontally from the right edge.',
  },
  {
    id: 'push',
    label: 'Push',
    pptxSupported: true,
    keyframeName: 'ps-transition-push',
    description: 'Incoming slide pushes forward with subtle scale.',
  },
  {
    id: 'wipe',
    label: 'Wipe',
    pptxSupported: true,
    keyframeName: 'ps-transition-wipe',
    description: 'Directional reveal wipe across the slide frame.',
  },
  {
    id: 'zoom',
    label: 'Zoom',
    pptxSupported: false,
    keyframeName: 'ps-transition-zoom',
    description: 'Scales up from center (preserved in .pslide; exported as standard cut/fade in PPTX).',
  },
  {
    id: 'dissolve',
    label: 'Dissolve',
    pptxSupported: false,
    keyframeName: 'ps-transition-dissolve',
    description: 'Soft optical blur dissolve (preserved in .pslide).',
  },
  {
    id: 'flip',
    label: 'Flip',
    pptxSupported: false,
    keyframeName: 'ps-transition-flip',
    description: '3D perspective card flip (preserved in .pslide).',
  },
];

export function getTransitionStyle(transition: SlideTransition): React.CSSProperties {
  const meta = SLIDE_TRANSITIONS.find((t) => t.id === transition.effect);
  if (!meta || !meta.keyframeName) return {};
  return {
    animationName: meta.keyframeName,
    animationDuration: `${Math.max(150, transition.duration || 500)}ms`,
    animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
    animationFillMode: 'both',
  };
}
