import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { usePresentationStore } from './stores/usePresentationStore';
import { HomePage } from './pages/HomePage';
import { EditorPage } from './editor/EditorPage';
import { PresentationMode } from './pages/PresentationMode';
import { ToastContainer } from './components/ToastContainer';
import { OfflineIndicator } from './components/BrandLogo';

class RootErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected application error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Paradox Slides render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0F172A] p-6">
          <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-3 text-center">
            <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Something went wrong
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-sm font-medium hover:bg-violet-700 transition-colors cursor-pointer"
            >
              Reload Paradox Slides
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppContent() {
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

export default function App() {
  return (
    <RootErrorBoundary>
      <AppContent />
    </RootErrorBoundary>
  );
}
