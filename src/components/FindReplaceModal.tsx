import React, { useState } from 'react';
import { Replace, Search } from 'lucide-react';
import { usePresentationStore } from '../stores/usePresentationStore';
import { Modal } from './Modal';

interface FindReplaceModalProps {
  open: boolean;
  onClose: () => void;
}

export const FindReplaceModal: React.FC<FindReplaceModalProps> = ({ open, onClose }) => {
  const findAndReplaceText = usePresentationStore((s) => s.findAndReplaceText);
  const pushToast = usePresentationStore((s) => s.pushToast);

  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);

  const handleReplaceAll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!findText) return;
    const count = findAndReplaceText(findText, replaceText, caseSensitive);
    pushToast({
      title: count > 0 ? `Replaced ${count} occurrence${count === 1 ? '' : 's'}` : 'No matches found',
      variant: count > 0 ? 'success' : 'info',
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Find and Replace Text"
      subtitle="Searches text boxes, labeled shapes, and table cells across all slides."
      maxWidth="max-w-md"
    >
      <form onSubmit={handleReplaceAll} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Find
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={findText}
              onChange={(e) => setFindText(e.target.value)}
              placeholder="Text to find..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              autoFocus
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Replace with
          </label>
          <div className="relative">
            <Replace className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              placeholder="Replacement text..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={caseSensitive}
            onChange={(e) => setCaseSensitive(e.target.checked)}
            className="accent-violet-600"
          />
          Match case
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700"
          >
            Close
          </button>
          <button
            type="submit"
            disabled={!findText}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50"
          >
            Replace All
          </button>
        </div>
      </form>
    </Modal>
  );
};
