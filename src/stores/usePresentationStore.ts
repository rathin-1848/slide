import { create } from 'zustand';
import type {
  AppSettings,
  CustomFontRecord,
  GroupSlideElement,
  PresentationProject,
  RibbonTab,
  RightPanelTab,
  Slide,
  SlideBackground,
  SlideDimensions,
  SlideElement,
  SlideLayoutType,
  SlideMasterConfig,
  SlideTransition,
  TemplateDefinition,
  ThemePalette,
} from '../types/presentation';
import {
  DEFAULT_SETTINGS,
  clearRecoverySnapshot,
  deleteCustomFont,
  deleteProjectById,
  getProject,
  getRecoverySnapshot,
  listCustomFonts,
  listProjects,
  loadSettings,
  registerFontFaceInBrowser,
  saveCustomFont,
  saveProject,
  saveRecoverySnapshot,
  saveSettings,
} from '../storage/indexedDb';
import {
  createBlankPresentation,
  createPresentationFromTemplate,
  createSlideFromLayout,
  uid,
} from '../templates/templates';
import { alignBoxes, distributeBoxes, type AlignMode, type DistributeMode } from '../utils/geometry';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}

export type AppViewMode = 'home' | 'editor' | 'present';

interface PresentationStoreState {
  initialized: boolean;
  viewMode: AppViewMode;
  presentStartFromBeginning: boolean;
  projects: PresentationProject[];
  activeProject: PresentationProject | null;
  activeSlideId: string | null;
  selectedElementIds: string[];
  historyPast: PresentationProject[];
  historyFuture: PresentationProject[];
  slideClipboard: Slide | null;
  elementClipboard: SlideElement[];
  formatPainterStyle: Partial<SlideElement> | null;
  saveStatus: 'saved' | 'saving' | 'unsaved';
  lastSavedAt: number | null;
  zoom: number;
  fitNonce: number;
  showGrid: boolean;
  showRulers: boolean;
  snapToGrid: boolean;
  snapToGuides: boolean;
  showNotes: boolean;
  distractionFree: boolean;
  leftSidebarOpen: boolean;
  rightPanelOpen: boolean;
  activeRibbonTab: RibbonTab;
  rightPanelTab: RightPanelTab;
  settings: AppSettings;
  customFonts: CustomFontRecord[];
  toasts: ToastItem[];
  recoveryCandidate: { project: PresentationProject; savedAt: number } | null;

  initializeApp: () => Promise<void>;
  setViewMode: (mode: AppViewMode, startFromBeginning?: boolean) => void;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Project lifecycle
  createBlank: (title?: string, aspectRatio?: '16:9' | '4:3') => Promise<void>;
  createFromTemplate: (template: TemplateDefinition, title?: string) => Promise<void>;
  openProjectById: (id: string) => Promise<void>;
  openImportedProject: (project: PresentationProject) => Promise<void>;
  renameProjectInLibrary: (id: string, newTitle: string) => Promise<void>;
  duplicateProjectInLibrary: (id: string) => Promise<void>;
  deleteProjectInLibrary: (id: string) => Promise<void>;
  saveNow: () => Promise<void>;
  recoverSession: () => Promise<void>;
  dismissRecovery: () => Promise<void>;

  // Project settings
  setProjectTitle: (title: string) => void;
  setProjectDimensions: (dimensions: SlideDimensions) => void;
  applyTheme: (theme: ThemePalette, applyToSlides?: boolean) => void;
  updateMaster: (master: Partial<SlideMasterConfig>) => void;

  // Slide navigation & CRUD
  setActiveSlide: (slideId: string) => void;
  addSlide: (layout?: SlideLayoutType, insertAfterCurrent?: boolean) => void;
  deleteSlide: (slideId: string) => void;
  duplicateSlide: (slideId: string) => void;
  reorderSlides: (fromIndex: number, toIndex: number) => void;
  copySlide: (slideId: string) => void;
  pasteSlide: (afterSlideId?: string) => void;
  toggleHideSlide: (slideId: string) => void;
  setSlideBackground: (slideId: string, bg: SlideBackground, applyAll?: boolean) => void;
  setSlideTransition: (slideId: string, transition: SlideTransition, applyAll?: boolean) => void;
  setSlideNotes: (slideId: string, notes: string) => void;
  setSlideTitle: (slideId: string, title: string) => void;

  // Element selection & CRUD
  setSelectedElements: (ids: string[]) => void;
  addElement: (element: SlideElement) => void;
  updateElement: (id: string, patch: Partial<SlideElement>, recordHistory?: boolean) => void;
  updateMultipleElements: (patches: Record<string, Partial<SlideElement>>, recordHistory?: boolean) => void;
  deleteSelectedElements: () => void;
  duplicateSelectedElements: () => void;
  copySelectedElements: () => void;
  cutSelectedElements: () => void;
  pasteElements: () => void;
  selectAllElements: () => void;
  groupSelectedElements: () => void;
  ungroupSelectedElements: () => void;
  toggleLockSelectedElements: () => void;
  bringLayer: (direction: 'front' | 'forward' | 'backward' | 'back') => void;
  reorderElementLayer: (fromIndex: number, toIndex: number) => void;
  alignSelected: (mode: AlignMode) => void;
  distributeSelected: (mode: DistributeMode) => void;
  captureFormatPainter: () => void;
  applyFormatPainterTo: (elementId: string) => void;
  findAndReplaceText: (find: string, replace: string, caseSensitive: boolean) => number;

  // Undo / Redo
  undo: () => void;
  redo: () => void;

  // UI & Settings
  setZoom: (zoom: number) => void;
  triggerFitToScreen: () => void;
  toggleGrid: () => void;
  toggleRulers: () => void;
  toggleSnapToGrid: () => void;
  toggleSnapToGuides: () => void;
  toggleNotes: () => void;
  toggleDistractionFree: () => void;
  setLeftSidebarOpen: (open: boolean) => void;
  setRightPanelOpen: (open: boolean) => void;
  setActiveRibbonTab: (tab: RibbonTab) => void;
  setRightPanelTab: (tab: RightPanelTab) => void;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  toggleThemeMode: () => Promise<void>;
  uploadCustomFont: (font: CustomFontRecord) => Promise<void>;
  removeCustomFont: (id: string) => Promise<void>;
}

let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;

function applyThemeClass(mode: 'light' | 'dark') {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

function cloneProject(project: PresentationProject): PresentationProject {
  return JSON.parse(JSON.stringify(project)) as PresentationProject;
}

export const usePresentationStore = create<PresentationStoreState>((set, get) => {
  const scheduleAutoSave = () => {
    set({ saveStatus: 'unsaved' });
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    const interval = get().settings.autoSaveIntervalMs || 1200;
    autoSaveTimer = setTimeout(() => {
      void get().saveNow();
    }, interval);
  };

  const commitMutation = (
    mutator: (draft: PresentationProject) => void,
    recordHistory = true
  ) => {
    const current = get().activeProject;
    if (!current) return;

    const historySnapshot = recordHistory ? cloneProject(current) : null;
    const next = cloneProject(current);
    mutator(next);
    next.updatedAt = Date.now();

    set((state) => ({
      activeProject: next,
      historyPast:
        recordHistory && historySnapshot
          ? [...state.historyPast.slice(-39), historySnapshot]
          : state.historyPast,
      historyFuture: recordHistory ? [] : state.historyFuture,
    }));

    scheduleAutoSave();
  };

  return {
    initialized: false,
    viewMode: 'home',
    presentStartFromBeginning: true,
    projects: [],
    activeProject: null,
    activeSlideId: null,
    selectedElementIds: [],
    historyPast: [],
    historyFuture: [],
    slideClipboard: null,
    elementClipboard: [],
    formatPainterStyle: null,
    saveStatus: 'saved',
    lastSavedAt: null,
    zoom: 1,
    fitNonce: 0,
    showGrid: false,
    showRulers: true,
    snapToGrid: false,
    snapToGuides: true,
    showNotes: true,
    distractionFree: false,
    leftSidebarOpen: true,
    rightPanelOpen: true,
    activeRibbonTab: 'home',
    rightPanelTab: 'properties',
    settings: DEFAULT_SETTINGS,
    customFonts: [],
    toasts: [],
    recoveryCandidate: null,

    initializeApp: async () => {
      try {
        const [projects, settings, customFonts, recovery] = await Promise.all([
          listProjects(),
          loadSettings(),
          listCustomFonts(),
          getRecoverySnapshot(),
        ]);

        applyThemeClass(settings.themeMode);
        for (const f of customFonts) {
          void registerFontFaceInBrowser(f);
        }

        const params =
          typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
        const hash = typeof window !== 'undefined' ? window.location.hash : '';

        let recoveryCandidate: { project: PresentationProject; savedAt: number } | null = null;
        if (recovery) {
          const matchingSaved = projects.find((p) => p.id === recovery.project.id);
          if (!matchingSaved || recovery.project.updatedAt > matchingSaved.updatedAt) {
            recoveryCandidate = recovery;
          }
        }

        set({
          initialized: true,
          projects,
          settings,
          customFonts,
          showGrid: settings.showGridByDefault,
          showRulers: settings.showRulersByDefault,
          snapToGrid: settings.snapToGrid,
          snapToGuides: settings.snapToGuides,
          recoveryCandidate,
        });

        if (params?.get('autostart') === '1') {
          await get().createBlank('Paradox Slides Demo');
        } else if (hash.startsWith('#/editor/')) {
          const id = hash.replace('#/editor/', '');
          if (id) {
            const existing = await getProject(id);
            if (existing) {
              set({
                activeProject: existing,
                activeSlideId: existing.slides[0]?.id || null,
                viewMode: 'editor',
              });
            }
          }
        }
      } catch {
        set({ initialized: true });
      }
    },

    setViewMode: (mode, startFromBeginning = true) => {
      if (typeof window !== 'undefined') {
        const active = get().activeProject;
        if (mode === 'home') {
          window.location.hash = '#/';
        } else if (mode === 'editor' && active) {
          window.location.hash = `#/editor/${active.id}`;
        } else if (mode === 'present' && active) {
          window.location.hash = `#/present/${active.id}`;
        }
      }
      set({ viewMode: mode, presentStartFromBeginning: startFromBeginning });
    },

    pushToast: (toast) => {
      const id = uid('toast');
      set((s) => ({ toasts: [...s.toasts.slice(-3), { ...toast, id }] }));
      setTimeout(() => {
        get().dismissToast(id);
      }, 4200);
    },

    dismissToast: (id) => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    },

    createBlank: async (title, aspectRatio) => {
      const ratio = aspectRatio || (get().settings.defaultAspectRatio === '4:3' ? '4:3' : '16:9');
      const project = createBlankPresentation(title || 'Untitled Presentation', ratio);
      await saveProject(project);
      const projects = await listProjects();
      set({
        activeProject: project,
        activeSlideId: project.slides[0].id,
        selectedElementIds: [],
        historyPast: [],
        historyFuture: [],
        projects,
        saveStatus: 'saved',
        lastSavedAt: Date.now(),
        viewMode: 'editor',
      });
      if (typeof window !== 'undefined') {
        window.location.hash = `#/editor/${project.id}`;
      }
    },

    createFromTemplate: async (template, title) => {
      const project = createPresentationFromTemplate(template, title);
      await saveProject(project);
      const projects = await listProjects();
      set({
        activeProject: project,
        activeSlideId: project.slides[0]?.id || null,
        selectedElementIds: [],
        historyPast: [],
        historyFuture: [],
        projects,
        saveStatus: 'saved',
        lastSavedAt: Date.now(),
        viewMode: 'editor',
      });
      if (typeof window !== 'undefined') {
        window.location.hash = `#/editor/${project.id}`;
      }
    },

    openProjectById: async (id) => {
      const project = await getProject(id);
      if (!project) {
        get().pushToast({ title: 'Presentation not found', variant: 'error' });
        return;
      }
      set({
        activeProject: project,
        activeSlideId: project.slides[0]?.id || null,
        selectedElementIds: [],
        historyPast: [],
        historyFuture: [],
        saveStatus: 'saved',
        lastSavedAt: project.updatedAt,
        viewMode: 'editor',
      });
      if (typeof window !== 'undefined') {
        window.location.hash = `#/editor/${project.id}`;
      }
    },

    openImportedProject: async (project) => {
      const cloned = cloneProject(project);
      if (!cloned.id) cloned.id = uid('pres');
      cloned.updatedAt = Date.now();
      await saveProject(cloned);
      const projects = await listProjects();
      set({
        activeProject: cloned,
        activeSlideId: cloned.slides[0]?.id || null,
        selectedElementIds: [],
        historyPast: [],
        historyFuture: [],
        projects,
        saveStatus: 'saved',
        lastSavedAt: Date.now(),
        viewMode: 'editor',
      });
      if (typeof window !== 'undefined') {
        window.location.hash = `#/editor/${cloned.id}`;
      }
    },

    renameProjectInLibrary: async (id, newTitle) => {
      const trimmed = newTitle.trim();
      if (!trimmed) return;
      const existing = await getProject(id);
      if (!existing) return;
      existing.title = trimmed;
      existing.updatedAt = Date.now();
      await saveProject(existing);
      const projects = await listProjects();
      set((s) => ({
        projects,
        activeProject:
          s.activeProject?.id === id
            ? { ...s.activeProject, title: trimmed, updatedAt: existing.updatedAt }
            : s.activeProject,
      }));
    },

    duplicateProjectInLibrary: async (id) => {
      const existing = await getProject(id);
      if (!existing) return;
      const copy = cloneProject(existing);
      copy.id = uid('pres');
      copy.title = `${existing.title} (Copy)`;
      copy.createdAt = Date.now();
      copy.updatedAt = Date.now();
      await saveProject(copy);
      const projects = await listProjects();
      set({ projects });
      get().pushToast({ title: 'Presentation duplicated', description: copy.title, variant: 'success' });
    },

    deleteProjectInLibrary: async (id) => {
      await deleteProjectById(id);
      const projects = await listProjects();
      set((s) => ({
        projects,
        activeProject: s.activeProject?.id === id ? null : s.activeProject,
      }));
      get().pushToast({ title: 'Presentation deleted', variant: 'info' });
    },

    saveNow: async () => {
      const active = get().activeProject;
      if (!active) return;
      set({ saveStatus: 'saving' });
      try {
        await Promise.all([saveProject(active), saveRecoverySnapshot(active)]);
        const projects = await listProjects();
        set({ saveStatus: 'saved', lastSavedAt: Date.now(), projects });
      } catch {
        set({ saveStatus: 'unsaved' });
      }
    },

    recoverSession: async () => {
      const candidate = get().recoveryCandidate;
      if (!candidate) return;
      await saveProject(candidate.project);
      const projects = await listProjects();
      set({
        activeProject: candidate.project,
        activeSlideId: candidate.project.slides[0]?.id || null,
        selectedElementIds: [],
        recoveryCandidate: null,
        projects,
        viewMode: 'editor',
      });
      get().pushToast({ title: 'Recovered previous session', variant: 'success' });
    },

    dismissRecovery: async () => {
      await clearRecoverySnapshot();
      set({ recoveryCandidate: null });
    },

    setProjectTitle: (title) => {
      commitMutation((d) => {
        d.title = title;
      }, false);
    },

    setProjectDimensions: (dimensions) => {
      commitMutation((d) => {
        d.dimensions = dimensions;
      });
    },

    applyTheme: (theme, applyToSlides = true) => {
      commitMutation((d) => {
        d.theme = { ...theme };
        if (applyToSlides) {
          d.slides.forEach((s) => {
            if (s.background.type === 'solid') {
              s.background = { type: 'solid', color: theme.background };
            }
            s.elements.forEach((el) => {
              if (el.type === 'text') {
                el.fontFamily = el.role === 'title' ? theme.headingFont : theme.bodyFont;
                if (s.background.type !== 'gradient') {
                  el.color = el.role === 'title' ? theme.textPrimary : theme.textSecondary;
                }
              }
            });
          });
        }
      });
    },

    updateMaster: (masterPatch) => {
      commitMutation((d) => {
        d.master = { ...d.master, ...masterPatch };
      });
    },

    setActiveSlide: (slideId) => {
      set({ activeSlideId: slideId, selectedElementIds: [] });
    },

    addSlide: (layout = 'titleAndContent', insertAfterCurrent = true) => {
      const active = get().activeProject;
      if (!active) return;
      const newSlide = createSlideFromLayout(layout, active.theme);
      commitMutation((d) => {
        if (insertAfterCurrent && get().activeSlideId) {
          const idx = d.slides.findIndex((s) => s.id === get().activeSlideId);
          if (idx >= 0) {
            d.slides.splice(idx + 1, 0, newSlide);
            return;
          }
        }
        d.slides.push(newSlide);
      });
      set({ activeSlideId: newSlide.id, selectedElementIds: [] });
    },

    deleteSlide: (slideId) => {
      const active = get().activeProject;
      if (!active || active.slides.length <= 1) {
        get().pushToast({ title: 'Cannot delete the last slide', variant: 'warning' });
        return;
      }
      const idx = active.slides.findIndex((s) => s.id === slideId);
      const nextActive =
        active.slides[idx + 1]?.id || active.slides[idx - 1]?.id || active.slides[0].id;
      commitMutation((d) => {
        d.slides = d.slides.filter((s) => s.id !== slideId);
      });
      if (get().activeSlideId === slideId) {
        set({ activeSlideId: nextActive, selectedElementIds: [] });
      }
    },

    duplicateSlide: (slideId) => {
      const active = get().activeProject;
      if (!active) return;
      const source = active.slides.find((s) => s.id === slideId);
      if (!source) return;
      const copy: Slide = JSON.parse(JSON.stringify(source));
      copy.id = uid('slide');
      copy.title = `${source.title} (Copy)`;
      copy.elements = copy.elements.map((el) => ({ ...el, id: uid(el.type.slice(0, 3)) }));
      commitMutation((d) => {
        const idx = d.slides.findIndex((s) => s.id === slideId);
        d.slides.splice(idx + 1, 0, copy);
      });
      set({ activeSlideId: copy.id, selectedElementIds: [] });
    },

    reorderSlides: (fromIndex, toIndex) => {
      if (fromIndex === toIndex) return;
      commitMutation((d) => {
        const [moved] = d.slides.splice(fromIndex, 1);
        if (moved) d.slides.splice(toIndex, 0, moved);
      });
    },

    copySlide: (slideId) => {
      const active = get().activeProject;
      const slide = active?.slides.find((s) => s.id === slideId);
      if (!slide) return;
      set({ slideClipboard: JSON.parse(JSON.stringify(slide)) });
      get().pushToast({ title: 'Slide copied', variant: 'info' });
    },

    pasteSlide: (afterSlideId) => {
      const clip = get().slideClipboard;
      const active = get().activeProject;
      if (!clip || !active) return;
      const pasted: Slide = JSON.parse(JSON.stringify(clip));
      pasted.id = uid('slide');
      pasted.elements = pasted.elements.map((el) => ({ ...el, id: uid(el.type.slice(0, 3)) }));
      commitMutation((d) => {
        const targetId = afterSlideId || get().activeSlideId;
        const idx = d.slides.findIndex((s) => s.id === targetId);
        d.slides.splice(idx >= 0 ? idx + 1 : d.slides.length, 0, pasted);
      });
      set({ activeSlideId: pasted.id, selectedElementIds: [] });
    },

    toggleHideSlide: (slideId) => {
      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slideId);
        if (s) s.hidden = !s.hidden;
      });
    },

    setSlideBackground: (slideId, bg, applyAll = false) => {
      commitMutation((d) => {
        if (applyAll) {
          d.slides.forEach((s) => {
            s.background = JSON.parse(JSON.stringify(bg));
          });
        } else {
          const s = d.slides.find((sl) => sl.id === slideId);
          if (s) s.background = JSON.parse(JSON.stringify(bg));
        }
      });
    },

    setSlideTransition: (slideId, transition, applyAll = false) => {
      commitMutation((d) => {
        if (applyAll) {
          d.slides.forEach((s) => {
            s.transition = { ...transition };
          });
        } else {
          const s = d.slides.find((sl) => sl.id === slideId);
          if (s) s.transition = { ...transition };
        }
      });
    },

    setSlideNotes: (slideId, notes) => {
      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slideId);
        if (s) s.notes = notes;
      }, false);
    },

    setSlideTitle: (slideId, title) => {
      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slideId);
        if (s) s.title = title;
      }, false);
    },

    setSelectedElements: (ids) => {
      set({ selectedElementIds: ids });
    },

    addElement: (element) => {
      const slideId = get().activeSlideId;
      if (!slideId) return;
      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slideId);
        if (s) s.elements.push(element);
      });
      set({ selectedElementIds: [element.id] });
    },

    updateElement: (id, patch, recordHistory = true) => {
      const slideId = get().activeSlideId;
      if (!slideId) return;
      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slideId);
        if (!s) return;
        const idx = s.elements.findIndex((e) => e.id === id);
        if (idx >= 0) {
          s.elements[idx] = { ...s.elements[idx], ...patch } as SlideElement;
        }
      }, recordHistory);
    },

    updateMultipleElements: (patches, recordHistory = true) => {
      const slideId = get().activeSlideId;
      if (!slideId) return;
      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slideId);
        if (!s) return;
        s.elements = s.elements.map((el) =>
          patches[el.id] ? ({ ...el, ...patches[el.id] } as SlideElement) : el
        );
      }, recordHistory);
    },

    deleteSelectedElements: () => {
      const ids = get().selectedElementIds;
      const slideId = get().activeSlideId;
      if (!slideId || ids.length === 0) return;
      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slideId);
        if (s) {
          s.elements = s.elements.filter((el) => !ids.includes(el.id) || el.locked);
        }
      });
      set({ selectedElementIds: [] });
    },

    duplicateSelectedElements: () => {
      const ids = get().selectedElementIds;
      const slideId = get().activeSlideId;
      const active = get().activeProject;
      if (!slideId || !active || ids.length === 0) return;
      const slide = active.slides.find((s) => s.id === slideId);
      if (!slide) return;

      const clones = slide.elements
        .filter((el) => ids.includes(el.id))
        .map((el) => {
          const clone = JSON.parse(JSON.stringify(el)) as SlideElement;
          clone.id = uid(el.type.slice(0, 3));
          clone.x += 24;
          clone.y += 24;
          clone.locked = false;
          return clone;
        });

      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slideId);
        if (s) s.elements.push(...clones);
      });
      set({ selectedElementIds: clones.map((c) => c.id) });
    },

    copySelectedElements: () => {
      const ids = get().selectedElementIds;
      const slide = get().activeProject?.slides.find((s) => s.id === get().activeSlideId);
      if (!slide || ids.length === 0) return;
      const copied = slide.elements
        .filter((el) => ids.includes(el.id))
        .map((el) => JSON.parse(JSON.stringify(el)) as SlideElement);
      set({ elementClipboard: copied });
    },

    cutSelectedElements: () => {
      get().copySelectedElements();
      get().deleteSelectedElements();
    },

    pasteElements: () => {
      const clip = get().elementClipboard;
      const slideId = get().activeSlideId;
      if (!slideId || clip.length === 0) return;
      const pasted = clip.map((el) => {
        const clone = JSON.parse(JSON.stringify(el)) as SlideElement;
        clone.id = uid(el.type.slice(0, 3));
        clone.x += 20;
        clone.y += 20;
        return clone;
      });
      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slideId);
        if (s) s.elements.push(...pasted);
      });
      set({ selectedElementIds: pasted.map((p) => p.id) });
    },

    selectAllElements: () => {
      const slide = get().activeProject?.slides.find((s) => s.id === get().activeSlideId);
      if (!slide) return;
      set({ selectedElementIds: slide.elements.filter((e) => e.visible).map((e) => e.id) });
    },

    groupSelectedElements: () => {
      const ids = get().selectedElementIds;
      const slideId = get().activeSlideId;
      const slide = get().activeProject?.slides.find((s) => s.id === slideId);
      if (!slide || ids.length < 2) return;

      const targets = slide.elements.filter((el) => ids.includes(el.id));
      if (targets.length < 2) return;

      const minX = Math.min(...targets.map((t) => t.x));
      const minY = Math.min(...targets.map((t) => t.y));
      const maxX = Math.max(...targets.map((t) => t.x + t.width));
      const maxY = Math.max(...targets.map((t) => t.y + t.height));

      const group: GroupSlideElement = {
        id: uid('grp'),
        name: 'Group',
        type: 'group',
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        children: targets.map((t) => ({
          ...JSON.parse(JSON.stringify(t)),
          x: t.x - minX,
          y: t.y - minY,
        })),
      };

      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slideId);
        if (!s) return;
        s.elements = s.elements.filter((el) => !ids.includes(el.id));
        s.elements.push(group);
      });
      set({ selectedElementIds: [group.id] });
    },

    ungroupSelectedElements: () => {
      const ids = get().selectedElementIds;
      const slideId = get().activeSlideId;
      const slide = get().activeProject?.slides.find((s) => s.id === slideId);
      if (!slide || ids.length === 0) return;

      const ungroupedIds: string[] = [];
      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slideId);
        if (!s) return;
        const nextElements: SlideElement[] = [];
        for (const el of s.elements) {
          if (ids.includes(el.id) && el.type === 'group') {
            for (const child of el.children) {
              const restored: SlideElement = {
                ...JSON.parse(JSON.stringify(child)),
                id: uid(child.type.slice(0, 3)),
                x: el.x + child.x,
                y: el.y + child.y,
              };
              ungroupedIds.push(restored.id);
              nextElements.push(restored);
            }
          } else {
            nextElements.push(el);
          }
        }
        s.elements = nextElements;
      });
      if (ungroupedIds.length > 0) {
        set({ selectedElementIds: ungroupedIds });
      }
    },

    toggleLockSelectedElements: () => {
      const ids = get().selectedElementIds;
      const slideId = get().activeSlideId;
      if (!slideId || ids.length === 0) return;
      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slideId);
        if (!s) return;
        s.elements.forEach((el) => {
          if (ids.includes(el.id)) el.locked = !el.locked;
        });
      });
    },

    bringLayer: (direction) => {
      const ids = get().selectedElementIds;
      const slideId = get().activeSlideId;
      if (!slideId || ids.length === 0) return;

      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slideId);
        if (!s) return;
        const selected = s.elements.filter((e) => ids.includes(e.id));
        const rest = s.elements.filter((e) => !ids.includes(e.id));

        if (direction === 'front') {
          s.elements = [...rest, ...selected];
        } else if (direction === 'back') {
          s.elements = [...selected, ...rest];
        } else if (direction === 'forward' && ids.length === 1) {
          const idx = s.elements.findIndex((e) => e.id === ids[0]);
          if (idx >= 0 && idx < s.elements.length - 1) {
            const tmp = s.elements[idx];
            s.elements[idx] = s.elements[idx + 1];
            s.elements[idx + 1] = tmp;
          }
        } else if (direction === 'backward' && ids.length === 1) {
          const idx = s.elements.findIndex((e) => e.id === ids[0]);
          if (idx > 0) {
            const tmp = s.elements[idx];
            s.elements[idx] = s.elements[idx - 1];
            s.elements[idx - 1] = tmp;
          }
        }
      });
    },

    reorderElementLayer: (fromIndex, toIndex) => {
      const slideId = get().activeSlideId;
      if (!slideId || fromIndex === toIndex) return;
      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slideId);
        if (!s) return;
        const [moved] = s.elements.splice(fromIndex, 1);
        if (moved) s.elements.splice(toIndex, 0, moved);
      });
    },

    alignSelected: (mode) => {
      const ids = get().selectedElementIds;
      const active = get().activeProject;
      const slide = active?.slides.find((s) => s.id === get().activeSlideId);
      if (!active || !slide || ids.length === 0) return;

      const boxes = slide.elements
        .filter((e) => ids.includes(e.id))
        .map((e) => ({ id: e.id, x: e.x, y: e.y, width: e.width, height: e.height }));
      const mapped = alignBoxes(boxes, mode, active.dimensions.width, active.dimensions.height);

      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slide.id);
        if (!s) return;
        s.elements.forEach((el) => {
          if (mapped[el.id]) {
            el.x = Math.round(mapped[el.id].x);
            el.y = Math.round(mapped[el.id].y);
          }
        });
      });
    },

    distributeSelected: (mode) => {
      const ids = get().selectedElementIds;
      const slide = get().activeProject?.slides.find((s) => s.id === get().activeSlideId);
      if (!slide || ids.length < 3) return;
      const boxes = slide.elements
        .filter((e) => ids.includes(e.id))
        .map((e) => ({ id: e.id, x: e.x, y: e.y, width: e.width, height: e.height }));
      const mapped = distributeBoxes(boxes, mode);

      commitMutation((d) => {
        const s = d.slides.find((sl) => sl.id === slide.id);
        if (!s) return;
        s.elements.forEach((el) => {
          if (mapped[el.id]) {
            el.x = Math.round(mapped[el.id].x);
            el.y = Math.round(mapped[el.id].y);
          }
        });
      });
    },

    captureFormatPainter: () => {
      const ids = get().selectedElementIds;
      const slide = get().activeProject?.slides.find((s) => s.id === get().activeSlideId);
      if (!slide || ids.length === 0) return;
      const el = slide.elements.find((e) => e.id === ids[0]);
      if (!el) return;

      if (el.type === 'text') {
        set({
          formatPainterStyle: {
            opacity: el.opacity,
            shadow: el.shadow,
            fontFamily: el.fontFamily,
            fontSize: el.fontSize,
            fontWeight: el.fontWeight,
            fontStyle: el.fontStyle,
            color: el.color,
            backgroundColor: el.backgroundColor,
          } as Partial<SlideElement>,
        });
      } else if (el.type === 'shape') {
        set({
          formatPainterStyle: {
            opacity: el.opacity,
            shadow: el.shadow,
            fill: el.fill,
            stroke: el.stroke,
            strokeWidth: el.strokeWidth,
          } as Partial<SlideElement>,
        });
      }
      get().pushToast({
        title: 'Format Painter active',
        description: 'Click another object to apply formatting.',
        variant: 'info',
      });
    },

    applyFormatPainterTo: (elementId) => {
      const style = get().formatPainterStyle;
      if (!style) return;
      get().updateElement(elementId, style);
      set({ formatPainterStyle: null });
    },

    findAndReplaceText: (find, replace, caseSensitive) => {
      if (!find) return 0;
      let count = 0;
      const flags = caseSensitive ? 'g' : 'gi';
      const escaped = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, flags);

      commitMutation((d) => {
        for (const s of d.slides) {
          for (const el of s.elements) {
            if (el.type === 'text') {
              const matches = el.text.match(regex);
              if (matches) {
                count += matches.length;
                el.text = el.text.replace(regex, replace);
              }
            } else if (el.type === 'shape' && el.text) {
              const matches = el.text.match(regex);
              if (matches) {
                count += matches.length;
                el.text = el.text.replace(regex, replace);
              }
            } else if (el.type === 'table') {
              for (const row of el.table.cells) {
                for (const cell of row) {
                  const matches = cell.text.match(regex);
                  if (matches) {
                    count += matches.length;
                    cell.text = cell.text.replace(regex, replace);
                  }
                }
              }
            }
          }
        }
      });

      return count;
    },

    undo: () => {
      const { historyPast, activeProject, historyFuture } = get();
      if (historyPast.length === 0 || !activeProject) return;
      const previous = historyPast[historyPast.length - 1];
      const nextPast = historyPast.slice(0, -1);
      set({
        activeProject: previous,
        historyPast: nextPast,
        historyFuture: [cloneProject(activeProject), ...historyFuture.slice(0, 39)],
        selectedElementIds: [],
      });
      scheduleAutoSave();
    },

    redo: () => {
      const { historyFuture, activeProject, historyPast } = get();
      if (historyFuture.length === 0 || !activeProject) return;
      const next = historyFuture[0];
      const remaining = historyFuture.slice(1);
      set({
        activeProject: next,
        historyPast: [...historyPast.slice(-39), cloneProject(activeProject)],
        historyFuture: remaining,
        selectedElementIds: [],
      });
      scheduleAutoSave();
    },

    setZoom: (zoom) => set({ zoom: Math.min(2.5, Math.max(0.25, zoom)) }),
    triggerFitToScreen: () => set((s) => ({ fitNonce: s.fitNonce + 1 })),
    toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
    toggleRulers: () => set((s) => ({ showRulers: !s.showRulers })),
    toggleSnapToGrid: () => set((s) => ({ snapToGrid: !s.snapToGrid })),
    toggleSnapToGuides: () => set((s) => ({ snapToGuides: !s.snapToGuides })),
    toggleNotes: () => set((s) => ({ showNotes: !s.showNotes })),
    toggleDistractionFree: () =>
      set((s) => ({
        distractionFree: !s.distractionFree,
        leftSidebarOpen: s.distractionFree ? true : false,
        rightPanelOpen: s.distractionFree ? true : false,
      })),
    setLeftSidebarOpen: (open) => set({ leftSidebarOpen: open }),
    setRightPanelOpen: (open) => set({ rightPanelOpen: open }),
    setActiveRibbonTab: (tab) => set({ activeRibbonTab: tab }),
    setRightPanelTab: (tab) => set({ rightPanelTab: tab, rightPanelOpen: true }),

    updateSettings: async (patch) => {
      const next = { ...get().settings, ...patch };
      applyThemeClass(next.themeMode);
      await saveSettings(next);
      set({ settings: next });
    },

    toggleThemeMode: async () => {
      const current = get().settings.themeMode;
      await get().updateSettings({ themeMode: current === 'dark' ? 'light' : 'dark' });
    },

    uploadCustomFont: async (font) => {
      await saveCustomFont(font);
      await registerFontFaceInBrowser(font);
      const customFonts = await listCustomFonts();
      set({ customFonts });
      get().pushToast({ title: `Font "${font.family}" installed locally`, variant: 'success' });
    },

    removeCustomFont: async (id) => {
      await deleteCustomFont(id);
      const customFonts = await listCustomFonts();
      set({ customFonts });
    },
  };
});
