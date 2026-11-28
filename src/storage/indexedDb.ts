import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { AppSettings, CustomFontRecord, PresentationProject } from '../types/presentation';
import { DEFAULT_SWATCH_PALETTE } from '../utils/color';

const DB_NAME = 'paradox-slides-db';
const DB_VERSION = 1;

interface ParadoxSlidesDB extends DBSchema {
  projects: {
    key: string;
    value: PresentationProject;
    indexes: { 'by-updated': number };
  };
  recovery: {
    key: string;
    value: {
      id: string;
      project: PresentationProject;
      savedAt: number;
    };
  };
  fonts: {
    key: string;
    value: CustomFontRecord;
  };
  settings: {
    key: string;
    value: AppSettings;
  };
}

let dbPromise: Promise<IDBPDatabase<ParadoxSlidesDB>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<ParadoxSlidesDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('projects')) {
          const projectStore = db.createObjectStore('projects', { keyPath: 'id' });
          projectStore.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('recovery')) {
          db.createObjectStore('recovery', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('fonts')) {
          db.createObjectStore('fonts', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
      },
    });
  }
  return dbPromise;
}

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'light',
  defaultAspectRatio: '16:9',
  autoSaveIntervalMs: 1200,
  showGridByDefault: false,
  showRulersByDefault: true,
  snapToGrid: false,
  snapToGuides: true,
  gridSize: 20,
  customPalettes: [DEFAULT_SWATCH_PALETTE.slice(0, 8)],
};

export async function listProjects(): Promise<PresentationProject[]> {
  const db = await getDB();
  const all = await db.getAll('projects');
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProject(id: string): Promise<PresentationProject | undefined> {
  const db = await getDB();
  return db.get('projects', id);
}

export async function saveProject(project: PresentationProject): Promise<void> {
  const db = await getDB();
  await db.put('projects', project);
}

export async function deleteProjectById(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('projects', id);
}

export async function saveRecoverySnapshot(project: PresentationProject): Promise<void> {
  const db = await getDB();
  await db.put('recovery', {
    id: 'latest-session',
    project,
    savedAt: Date.now(),
  });
}

export async function getRecoverySnapshot(): Promise<{ project: PresentationProject; savedAt: number } | null> {
  const db = await getDB();
  const record = await db.get('recovery', 'latest-session');
  if (!record) return null;
  return { project: record.project, savedAt: record.savedAt };
}

export async function clearRecoverySnapshot(): Promise<void> {
  const db = await getDB();
  await db.delete('recovery', 'latest-session');
}

export async function listCustomFonts(): Promise<CustomFontRecord[]> {
  const db = await getDB();
  return db.getAll('fonts');
}

export async function saveCustomFont(font: CustomFontRecord): Promise<void> {
  const db = await getDB();
  await db.put('fonts', font);
}

export async function deleteCustomFont(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('fonts', id);
}

export async function loadSettings(): Promise<AppSettings> {
  const db = await getDB();
  const stored = await db.get('settings', 'app-settings');
  return stored ? { ...DEFAULT_SETTINGS, ...stored } : DEFAULT_SETTINGS;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDB();
  await db.put('settings', settings, 'app-settings');
}

export async function registerFontFaceInBrowser(font: CustomFontRecord): Promise<void> {
  if (typeof FontFace === 'undefined' || typeof document === 'undefined') return;
  try {
    const face = new FontFace(font.family, `url(${font.dataUrl})`);
    await face.load();
    document.fonts.add(face);
  } catch {
    // Graceful fallback if font binary is invalid
  }
}

export interface StorageUsageInfo {
  projectCount: number;
  fontCount: number;
  estimatedBytes: number;
  quotaBytes: number | null;
}

export async function getStorageUsageInfo(): Promise<StorageUsageInfo> {
  const projects = await listProjects();
  const fonts = await listCustomFonts();
  const rawSize =
    new Blob([JSON.stringify(projects)]).size +
    new Blob([JSON.stringify(fonts)]).size;

  let quotaBytes: number | null = null;
  let estimatedBytes = rawSize;

  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      if (typeof est.usage === 'number' && est.usage > 0) {
        estimatedBytes = Math.max(est.usage, rawSize);
      }
      if (typeof est.quota === 'number') {
        quotaBytes = est.quota;
      }
    } catch {
      // Ignore storage estimate failure
    }
  }

  return {
    projectCount: projects.length,
    fontCount: fonts.length,
    estimatedBytes,
    quotaBytes,
  };
}
