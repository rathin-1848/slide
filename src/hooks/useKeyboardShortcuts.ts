import { useEffect } from 'react';
import { usePresentationStore } from '../stores/usePresentationStore';

export function useKeyboardShortcuts(enabled: boolean, onOpenFindReplace?: () => void) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      const store = usePresentationStore.getState();
      const mod = e.ctrlKey || e.metaKey;

      if (e.key === 'F5') {
        e.preventDefault();
        store.setViewMode('present', !e.shiftKey);
        return;
      }

      if (e.key === 'Escape' && store.distractionFree) {
        e.preventDefault();
        store.toggleDistractionFree();
        return;
      }

      if (isEditingInput) return;

      // Ignore if Fabric text editing is active on canvas
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && activeEl.tagName === 'TEXTAREA' && activeEl.className.includes('fabric')) {
        return;
      }

      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void store.saveNow();
        store.pushToast({ title: 'Saved locally to IndexedDB', variant: 'success' });
        return;
      }

      if (mod && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        void store.createBlank();
        return;
      }

      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        store.undo();
        return;
      }

      if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        store.redo();
        return;
      }

      if (mod && e.key.toLowerCase() === 'c') {
        if (store.selectedElementIds.length > 0) {
          e.preventDefault();
          store.copySelectedElements();
        }
        return;
      }

      if (mod && e.key.toLowerCase() === 'x') {
        if (store.selectedElementIds.length > 0) {
          e.preventDefault();
          store.cutSelectedElements();
        }
        return;
      }

      if (mod && e.key.toLowerCase() === 'v') {
        if (store.elementClipboard.length > 0) {
          e.preventDefault();
          store.pasteElements();
        }
        return;
      }

      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (store.selectedElementIds.length > 0) {
          store.duplicateSelectedElements();
        } else if (store.activeSlideId) {
          store.duplicateSlide(store.activeSlideId);
        }
        return;
      }

      if (mod && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        store.selectAllElements();
        return;
      }

      if (mod && e.key.toLowerCase() === 'g' && !e.shiftKey) {
        e.preventDefault();
        store.groupSelectedElements();
        return;
      }

      if (mod && e.shiftKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        store.ungroupSelectedElements();
        return;
      }

      if (mod && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        store.addSlide('titleAndContent', true);
        return;
      }

      if (mod && e.key.toLowerCase() === 'f' && onOpenFindReplace) {
        e.preventDefault();
        onOpenFindReplace();
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (store.selectedElementIds.length > 0) {
          e.preventDefault();
          store.deleteSelectedElements();
        }
        return;
      }

      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        if (store.selectedElementIds.length > 0) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 2;
          const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
          const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
          const slide = store.activeProject?.slides.find((s) => s.id === store.activeSlideId);
          if (!slide) return;
          const patches: Record<string, { x: number; y: number }> = {};
          for (const el of slide.elements) {
            if (store.selectedElementIds.includes(el.id) && !el.locked) {
              patches[el.id] = { x: el.x + dx, y: el.y + dy };
            }
          }
          store.updateMultipleElements(patches);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onOpenFindReplace]);
}
