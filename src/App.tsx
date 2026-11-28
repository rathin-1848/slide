import { useEffect } from 'react';
import { usePresentationStore } from './stores/usePresentationStore';
import { HomePage } from './pages/HomePage';
import { EditorPage } from './editor/EditorPage';
import { PresentationMode } from './pages/PresentationMode';
import { ToastContainer } from './components/ToastContainer';
import { OfflineIndicator } from './components/BrandLogo';

export default function App() {
  const initialized = usePresentationStore((s) => s.initialized);
  const viewMode = usePresentationStore((s) => s.viewMode);
  const activeProject = usePresentationStore((s) => s.activeProject);
  const initializeApp = usePresentationStore((s) => s.initializeApp);

  useEffect(() => {
    void initializeApp();
  }, [initializeApp]);

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0F172A] text-slate-600 dark:text-slate-300 text-sm">
        Loading Paradox Slides...
      </div>
    );
  }

  return (
    <>
      {viewMode === 'present' && activeProject ? (
        <PresentationMode />
      ) : viewMode === 'editor' && activeProject ? (
        <EditorPage />
      ) : (
        <HomePage />
      )}
      <OfflineIndicator />
      <ToastContainer />
    </>
  );
}
