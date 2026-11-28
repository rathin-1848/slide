export type AspectRatio = '16:9' | '4:3' | 'custom';

export interface SlideDimensions {
  width: number;
  height: number;
  aspectRatio: AspectRatio;
}

export type SlideLayoutType =
  | 'title'
  | 'titleAndContent'
  | 'twoColumn'
  | 'sectionHeader'
  | 'comparison'
  | 'blank'
  | 'caption';

export type AnimationEffect =
  | 'none'
  | 'appear'
  | 'fadeIn'
  | 'fadeOut'
  | 'flyIn'
  | 'zoomIn'
  | 'zoomOut'
  | 'bounce'
  | 'spin'
  | 'slideIn'
  | 'pulse';

export type AnimationDirection = 'left' | 'right' | 'top' | 'bottom' | 'center';

export interface ObjectAnimation {
  effect: AnimationEffect;
  duration: number; // ms
  delay: number; // ms
  direction: AnimationDirection;
  order: number;
  trigger: 'onClick' | 'withPrevious' | 'afterPrevious';
}

export type TransitionEffect =
  | 'none'
  | 'fade'
  | 'slide'
  | 'push'
  | 'wipe'
  | 'zoom'
  | 'dissolve'
  | 'flip';

export interface SlideTransition {
  effect: TransitionEffect;
  duration: number; // ms
}

export interface ElementShadow {
  enabled: boolean;
  color: string;
  blur: number;
  offsetX: number;
  offsetY: number;
}

export type ShapeKind =
  | 'rectangle'
  | 'roundedRectangle'
  | 'circle'
  | 'ellipse'
  | 'triangle'
  | 'diamond'
  | 'star'
  | 'arrowRight'
  | 'arrowLeft'
  | 'arrowUp'
  | 'arrowDown'
  | 'line'
  | 'speechBubble'
  | 'flowchartProcess'
  | 'flowchartDecision'
  | 'flowchartTerminator'
  | 'flowchartDatabase';

export type ChartKind = 'bar' | 'line' | 'pie' | 'doughnut' | 'area' | 'scatter';

export interface ChartDataset {
  label: string;
  data: number[];
  color: string;
}

export interface ChartConfig {
  chartType: ChartKind;
  title: string;
  labels: string[];
  datasets: ChartDataset[];
  showLegend: boolean;
  showGrid: boolean;
}

export interface TableCell {
  text: string;
  bgColor?: string;
  textColor?: string;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
}

export interface TableConfig {
  rows: number;
  cols: number;
  cells: TableCell[][];
  borderColor: string;
  borderWidth: number;
  headerBg: string;
  headerTextColor: string;
  cellBg: string;
  cellTextColor: string;
  fontSize: number;
}

export interface MediaConfig {
  mediaType: 'audio' | 'video';
  dataUrl: string;
  fileName: string;
  autoplay?: boolean;
}

export interface BaseSlideElement {
  id: string;
  name: string;
  type: 'text' | 'shape' | 'image' | 'table' | 'chart' | 'media' | 'icon' | 'group';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked: boolean;
  visible: boolean;
  groupId?: string;
  shadow?: ElementShadow;
  hyperlink?: string;
  animation?: ObjectAnimation;
}

export interface TextSlideElement extends BaseSlideElement {
  type: 'text';
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: 'normal' | 'bold';
  fontStyle: 'normal' | 'italic';
  underline: boolean;
  linethrough: boolean;
  color: string;
  highlightColor?: string;
  backgroundColor?: string;
  textAlign: 'left' | 'center' | 'right' | 'justify';
  lineHeight: number;
  charSpacing: number;
  listType: 'none' | 'bullet' | 'numbered';
  scriptMode: 'normal' | 'superscript' | 'subscript';
  padding: number;
  role?: 'title' | 'subtitle' | 'body' | 'footer' | 'slideNumber' | 'date';
}

export interface ShapeSlideElement extends BaseSlideElement {
  type: 'shape';
  shapeKind: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  cornerRadius?: number;
  text?: string;
  textColor?: string;
  fontSize?: number;
}

export interface ImageSlideElement extends BaseSlideElement {
  type: 'image';
  src: string;
  alt: string;
  borderColor: string;
  borderWidth: number;
  cornerRadius: number;
  cropX?: number;
  cropY?: number;
  cropWidth?: number;
  cropHeight?: number;
}

export interface TableSlideElement extends BaseSlideElement {
  type: 'table';
  table: TableConfig;
}

export interface ChartSlideElement extends BaseSlideElement {
  type: 'chart';
  chart: ChartConfig;
  renderedDataUrl?: string;
}

export interface MediaSlideElement extends BaseSlideElement {
  type: 'media';
  media: MediaConfig;
}

export interface IconSlideElement extends BaseSlideElement {
  type: 'icon';
  iconName: string;
  svgPath: string;
  color: string;
}

export interface GroupSlideElement extends BaseSlideElement {
  type: 'group';
  children: SlideElement[];
}

export type SlideElement =
  | TextSlideElement
  | ShapeSlideElement
  | ImageSlideElement
  | TableSlideElement
  | ChartSlideElement
  | MediaSlideElement
  | IconSlideElement
  | GroupSlideElement;

export type SlideBackground =
  | { type: 'solid'; color: string }
  | { type: 'gradient'; from: string; to: string; angle: number }
  | { type: 'image'; src: string; opacity?: number };

export interface Slide {
  id: string;
  title: string;
  layout: SlideLayoutType;
  background: SlideBackground;
  elements: SlideElement[];
  notes: string;
  transition: SlideTransition;
  hidden?: boolean;
  showSlideNumber?: boolean;
  showDate?: boolean;
  footerText?: string;
}

export interface ThemePalette {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  headingFont: string;
  bodyFont: string;
}

export interface SlideMasterConfig {
  showFooter: boolean;
  footerText: string;
  showSlideNumbers: boolean;
  showDate: boolean;
  dateText: string;
  logoDataUrl?: string;
}

export interface PresentationProject {
  id: string;
  title: string;
  author: string;
  createdAt: number;
  updatedAt: number;
  dimensions: SlideDimensions;
  theme: ThemePalette;
  master: SlideMasterConfig;
  slides: Slide[];
  templateId?: string;
  customPalettes?: string[][];
}

export interface CustomFontRecord {
  id: string;
  family: string;
  fileName: string;
  dataUrl: string;
  createdAt: number;
}

export interface AppSettings {
  themeMode: 'light' | 'dark';
  defaultAspectRatio: AspectRatio;
  autoSaveIntervalMs: number;
  showGridByDefault: boolean;
  showRulersByDefault: boolean;
  snapToGrid: boolean;
  snapToGuides: boolean;
  gridSize: number;
  customPalettes: string[][];
}

export type RibbonTab =
  | 'file'
  | 'home'
  | 'insert'
  | 'design'
  | 'transitions'
  | 'animations'
  | 'slideshow'
  | 'review'
  | 'view';

export type RightPanelTab = 'properties' | 'layers' | 'animations';

export interface AccessibilityIssue {
  id: string;
  slideId: string;
  slideIndex: number;
  elementId?: string;
  severity: 'error' | 'warning';
  category: 'alt-text' | 'contrast' | 'font-size' | 'slide-title' | 'reading-order';
  message: string;
  suggestion: string;
}

export interface TemplateDefinition {
  id: string;
  name: string;
  category:
    | 'Education'
    | 'Technology'
    | 'Artificial Intelligence'
    | 'Business'
    | 'Startup Pitch'
    | 'Project Presentation'
    | 'Research'
    | 'Minimal'
    | 'Corporate'
    | 'Creative'
    | 'Portfolio'
    | 'Science'
    | 'Dark Professional'
    | 'Gradient'
    | 'Modern Academic';
  description: string;
  theme: ThemePalette;
  slides: Omit<Slide, 'id'>[];
}
