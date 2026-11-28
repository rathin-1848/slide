import type { AnimationDirection, AnimationEffect, ObjectAnimation } from '../types/presentation';

export interface AnimationMetadata {
  id: AnimationEffect;
  label: string;
  category: 'entrance' | 'emphasis' | 'exit';
  pptxSupported: boolean;
  pptxNote?: string;
}

export const OBJECT_ANIMATIONS: AnimationMetadata[] = [
  { id: 'none', label: 'None', category: 'entrance', pptxSupported: true },
  { id: 'appear', label: 'Appear', category: 'entrance', pptxSupported: true },
  { id: 'fadeIn', label: 'Fade In', category: 'entrance', pptxSupported: true },
  {
    id: 'flyIn',
    label: 'Fly In',
    category: 'entrance',
    pptxSupported: false,
    pptxNote: 'Fly In direction timing is preserved in .pslide; PptxGenJS does not natively emit custom object animation XML.',
  },
  {
    id: 'slideIn',
    label: 'Slide In',
    category: 'entrance',
    pptxSupported: false,
    pptxNote: 'Slide In is preserved in .pslide and browser presentation mode.',
  },
  {
    id: 'zoomIn',
    label: 'Zoom In',
    category: 'entrance',
    pptxSupported: false,
    pptxNote: 'Zoom In is preserved in .pslide and browser presentation mode.',
  },
  {
    id: 'bounce',
    label: 'Bounce',
    category: 'emphasis',
    pptxSupported: false,
    pptxNote: 'Bounce is preserved in .pslide and browser presentation mode.',
  },
  {
    id: 'spin',
    label: 'Spin',
    category: 'emphasis',
    pptxSupported: false,
    pptxNote: 'Spin is preserved in .pslide and browser presentation mode.',
  },
  {
    id: 'pulse',
    label: 'Pulse',
    category: 'emphasis',
    pptxSupported: false,
    pptxNote: 'Pulse is preserved in .pslide and browser presentation mode.',
  },
  {
    id: 'fadeOut',
    label: 'Fade Out',
    category: 'exit',
    pptxSupported: false,
    pptxNote: 'Fade Out exit animation is preserved in .pslide.',
  },
  {
    id: 'zoomOut',
    label: 'Zoom Out',
    category: 'exit',
    pptxSupported: false,
    pptxNote: 'Zoom Out exit animation is preserved in .pslide.',
  },
];

export function getAnimationOffset(direction: AnimationDirection, distance = 80): { x: number; y: number } {
  switch (direction) {
    case 'left':
      return { x: -distance, y: 0 };
    case 'right':
      return { x: distance, y: 0 };
    case 'top':
      return { x: 0, y: -distance };
    case 'bottom':
      return { x: 0, y: distance };
    default:
      return { x: 0, y: 0 };
  }
}

export function playWebAnimation(element: HTMLElement, anim: ObjectAnimation): Animation | null {
  if (!anim || anim.effect === 'none') return null;
  const duration = Math.max(150, anim.duration || 600);
  const delay = Math.max(0, anim.delay || 0);
  const { x, y } = getAnimationOffset(anim.direction || 'left', 90);

  let keyframes: Keyframe[] = [];
  let easing = 'cubic-bezier(0.16, 1, 0.3, 1)';

  switch (anim.effect) {
    case 'appear':
      keyframes = [
        { opacity: 0, offset: 0 },
        { opacity: 0, offset: 0.99 },
        { opacity: 1, offset: 1 },
      ];
      break;
    case 'fadeIn':
      keyframes = [{ opacity: 0 }, { opacity: 1 }];
      break;
    case 'fadeOut':
      keyframes = [{ opacity: 1 }, { opacity: 0 }];
      break;
    case 'flyIn':
    case 'slideIn':
      keyframes = [
        { opacity: 0, transform: `translate(${x}px, ${y}px)` },
        { opacity: 1, transform: 'translate(0px, 0px)' },
      ];
      break;
    case 'zoomIn':
      keyframes = [
        { opacity: 0, transform: 'scale(0.65)' },
        { opacity: 1, transform: 'scale(1)' },
      ];
      break;
    case 'zoomOut':
      keyframes = [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(0.55)' },
      ];
      break;
    case 'bounce':
      keyframes = [
        { transform: 'translateY(0)' },
        { transform: 'translateY(-22px)', offset: 0.3 },
        { transform: 'translateY(0)', offset: 0.55 },
        { transform: 'translateY(-10px)', offset: 0.78 },
        { transform: 'translateY(0)' },
      ];
      easing = 'ease-out';
      break;
    case 'spin':
      keyframes = [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }];
      easing = 'ease-in-out';
      break;
    case 'pulse':
      keyframes = [
        { transform: 'scale(1)' },
        { transform: 'scale(1.08)', offset: 0.5 },
        { transform: 'scale(1)' },
      ];
      easing = 'ease-in-out';
      break;
    default:
      return null;
  }

  return element.animate(keyframes, {
    duration,
    delay,
    easing,
    fill: 'both',
  });
}
