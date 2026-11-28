export interface BoxRect {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type AlignMode = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';
export type DistributeMode = 'horizontal' | 'vertical';

export function alignBoxes(
  boxes: BoxRect[],
  mode: AlignMode,
  canvasWidth?: number,
  canvasHeight?: number
): Record<string, { x: number; y: number }> {
  if (boxes.length === 0) return {};

  // Single object aligns relative to slide canvas when dimensions are provided
  if (boxes.length === 1 && canvasWidth && canvasHeight) {
    const b = boxes[0];
    let x = b.x;
    let y = b.y;
    if (mode === 'left') x = 0;
    if (mode === 'center') x = (canvasWidth - b.width) / 2;
    if (mode === 'right') x = canvasWidth - b.width;
    if (mode === 'top') y = 0;
    if (mode === 'middle') y = (canvasHeight - b.height) / 2;
    if (mode === 'bottom') y = canvasHeight - b.height;
    return { [b.id]: { x, y } };
  }

  const minX = Math.min(...boxes.map((b) => b.x));
  const maxX = Math.max(...boxes.map((b) => b.x + b.width));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxY = Math.max(...boxes.map((b) => b.y + b.height));
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  const result: Record<string, { x: number; y: number }> = {};
  for (const b of boxes) {
    let x = b.x;
    let y = b.y;
    if (mode === 'left') x = minX;
    if (mode === 'center') x = centerX - b.width / 2;
    if (mode === 'right') x = maxX - b.width;
    if (mode === 'top') y = minY;
    if (mode === 'middle') y = centerY - b.height / 2;
    if (mode === 'bottom') y = maxY - b.height;
    result[b.id] = { x, y };
  }
  return result;
}

export function distributeBoxes(
  boxes: BoxRect[],
  mode: DistributeMode
): Record<string, { x: number; y: number }> {
  if (boxes.length < 3) return {};

  const result: Record<string, { x: number; y: number }> = {};

  if (mode === 'horizontal') {
    const sorted = [...boxes].sort((a, b) => a.x - b.x);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const totalSpan = last.x + last.width - first.x;
    const sumWidths = sorted.reduce((acc, b) => acc + b.width, 0);
    const gap = (totalSpan - sumWidths) / (sorted.length - 1);

    let cursor = first.x;
    for (const b of sorted) {
      result[b.id] = { x: cursor, y: b.y };
      cursor += b.width + gap;
    }
  } else {
    const sorted = [...boxes].sort((a, b) => a.y - b.y);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const totalSpan = last.y + last.height - first.y;
    const sumHeights = sorted.reduce((acc, b) => acc + b.height, 0);
    const gap = (totalSpan - sumHeights) / (sorted.length - 1);

    let cursor = first.y;
    for (const b of sorted) {
      result[b.id] = { x: b.x, y: cursor };
      cursor += b.height + gap;
    }
  }

  return result;
}

export function snapValueToGrid(value: number, gridSize: number): number {
  if (gridSize <= 1) return value;
  return Math.round(value / gridSize) * gridSize;
}

export interface SnapGuide {
  orientation: 'vertical' | 'horizontal';
  position: number;
}

export function computeSmartSnap(
  moving: BoxRect,
  others: BoxRect[],
  canvasWidth: number,
  canvasHeight: number,
  threshold = 6
): { x: number; y: number; guides: SnapGuide[] } {
  const targetsX: number[] = [0, canvasWidth / 2, canvasWidth];
  const targetsY: number[] = [0, canvasHeight / 2, canvasHeight];

  for (const o of others) {
    if (o.id === moving.id) continue;
    targetsX.push(o.x, o.x + o.width / 2, o.x + o.width);
    targetsY.push(o.y, o.y + o.height / 2, o.y + o.height);
  }

  let bestDx = Infinity;
  let snappedX = moving.x;
  let guideX: number | null = null;

  const movingPointsX = [
    { offset: 0, val: moving.x },
    { offset: moving.width / 2, val: moving.x + moving.width / 2 },
    { offset: moving.width, val: moving.x + moving.width },
  ];

  for (const mp of movingPointsX) {
    for (const tx of targetsX) {
      const dist = Math.abs(mp.val - tx);
      if (dist <= threshold && dist < Math.abs(bestDx)) {
        bestDx = tx - mp.val;
        snappedX = tx - mp.offset;
        guideX = tx;
      }
    }
  }

  let bestDy = Infinity;
  let snappedY = moving.y;
  let guideY: number | null = null;

  const movingPointsY = [
    { offset: 0, val: moving.y },
    { offset: moving.height / 2, val: moving.y + moving.height / 2 },
    { offset: moving.height, val: moving.y + moving.height },
  ];

  for (const mp of movingPointsY) {
    for (const ty of targetsY) {
      const dist = Math.abs(mp.val - ty);
      if (dist <= threshold && dist < Math.abs(bestDy)) {
        bestDy = ty - mp.val;
        snappedY = ty - mp.offset;
        guideY = ty;
      }
    }
  }

  const guides: SnapGuide[] = [];
  if (guideX !== null) guides.push({ orientation: 'vertical', position: guideX });
  if (guideY !== null) guides.push({ orientation: 'horizontal', position: guideY });

  return { x: snappedX, y: snappedY, guides };
}
