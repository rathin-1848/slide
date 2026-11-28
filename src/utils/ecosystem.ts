import type { PresentationProject } from '../types/presentation';

/**
 * Paradox Orbit Ecosystem Integration Contracts
 * -------------------------------------------
 * Paradox Slides operates 100% locally in the browser with IndexedDB.
 * These interfaces define clean extension hooks for future optional integration
 * with Paradox Hub, Paradox Mail, Paradox Account, Paradox Drive, and Paradox AI
 * without coupling core presentation creation, editing, storage, or export to any online service.
 */
export interface ParadoxEcosystemService {
  readonly id: 'hub' | 'mail' | 'account' | 'drive' | 'ai';
  readonly name: string;
  readonly description: string;
  readonly status: 'standalone';
}

export const PARADOX_ECOSYSTEM_CAPABILITIES: ParadoxEcosystemService[] = [
  {
    id: 'hub',
    name: 'Paradox Hub',
    description: 'Cross-app workspace launcher & shared brand themes.',
    status: 'standalone',
  },
  {
    id: 'mail',
    name: 'Paradox Mail',
    description: 'Attach exported .pptx, .pdf, or .pslide packages directly to drafts.',
    status: 'standalone',
  },
  {
    id: 'account',
    name: 'Paradox Account',
    description: 'Optional profile identity for presentation author metadata.',
    status: 'standalone',
  },
  {
    id: 'drive',
    name: 'Paradox Drive',
    description: 'Optional encrypted sync adapter for .pslide project archives.',
    status: 'standalone',
  },
  {
    id: 'ai',
    name: 'Paradox AI',
    description: 'Optional local/cloud slide outline assistant plugin slot.',
    status: 'standalone',
  },
];

export interface ParadoxDriveAdapter {
  isConnected(): boolean;
  serializeForSync(project: PresentationProject): string;
}

export const localStandaloneDriveAdapter: ParadoxDriveAdapter = {
  isConnected: () => false,
  serializeForSync: (project) => JSON.stringify(project),
};
