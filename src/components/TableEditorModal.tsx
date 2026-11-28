import React, { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { TableConfig } from '../types/presentation';
import { Modal } from './Modal';

interface TableEditorModalProps {
  open: boolean;
  initialTable?: TableConfig;
  onClose: () => void;
  onSave: (table: TableConfig) => void;
}

const DEFAULT_TABLE: TableConfig = {
  rows: 4,
  cols: 3,
  borderColor: '#CBD5E1',
  borderWidth: 1,
  headerBg: '#7C3AED',
  headerTextColor: '#FFFFFF',
  cellBg: '#FFFFFF',
  cellTextColor: '#0F172A',
  fontSize: 14,
  cells: [
    [{ text: 'Category', bold: true }, { text: 'Q3 Result', bold: true }, { text: 'Target', bold: true }],
    [{ text: 'Adoption' }, { text: '84%' }, { text: '90%' }],
    [{ text: 'Latency' }, { text: '140ms' }, { text: '120ms' }],
    [{ text: 'NPS' }, { text: '68' }, { text: '72' }],
  ],
};

export const TableEditorModal: React.FC<TableEditorModalProps> = ({
  open,
  initialTable,
  onClose,
  onSave,
}) => {
  const [table, setTable] = useState<TableConfig>(initialTable || DEFAULT_TABLE);

  useEffect(() => {
    if (open) {
      setTable(initialTable ? JSON.parse(JSON.stringify(initialTable)) : JSON.parse(JSON.stringify(DEFAULT_TABLE)));
    }
  }, [open, initialTable]);

  const addRow = () => {
    setTable((prev) => ({
      ...prev,
      rows: prev.rows + 1,
      cells: [...prev.cells, Array.from({ length: prev.cols }, () => ({ text: 'Cell' }))],
    }));
  };

  const removeRow = () => {
    if (table.rows <= 2) return;
    setTable((prev) => ({
      ...prev,
      rows: prev.rows - 1,
      cells: prev.cells.slice(0, -1),
    }));
  };

  const addCol = () => {
    setTable((prev) => ({
      ...prev,
      cols: prev.cols + 1,
      cells: prev.cells.map((row, r) => [...row, { text: r === 0 ? `Col ${prev.cols + 1}` : 'Cell', bold: r === 0 }]),
    }));
  };

  const removeCol = () => {
    if (table.cols <= 1) return;
    setTable((prev) => ({
      ...prev,
      cols: prev.cols - 1,
      cells: prev.cells.map((row) => row.slice(0, -1)),
    }));
  };

  const updateCellText = (r: number, c: number, text: string) => {
    setTable((prev) => ({
      ...prev,
      cells: prev.cells.map((row, ri) =>
        ri === r ? row.map((cell, ci) => (ci === c ? { ...cell, text } : cell)) : row
      ),
    }));
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialTable ? 'Edit Table' : 'Insert Table'}
      subtitle="Configure rows, columns, borders, and cell values."
      maxWidth="max-w-3xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(table);
              onClose();
            }}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-violet-600 text-white hover:bg-violet-700"
          >
            {initialTable ? 'Update Table' : 'Insert Table'}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
              Rows: {table.rows}
            </span>
            <button
              type="button"
              onClick={removeRow}
              aria-label="Remove row"
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={addRow}
              aria-label="Add row"
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>

            <span className="ml-3 text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
              Cols: {table.cols}
            </span>
            <button
              type="button"
              onClick={removeCol}
              aria-label="Remove column"
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={addCol}
              aria-label="Add column"
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <label className="flex items-center gap-1.5">
              Header
              <input
                type="color"
                value={table.headerBg}
                onChange={(e) => setTable({ ...table, headerBg: e.target.value })}
                className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
              />
            </label>
            <label className="flex items-center gap-1.5">
              Cells
              <input
                type="color"
                value={table.cellBg}
                onChange={(e) => setTable({ ...table, cellBg: e.target.value })}
                className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
              />
            </label>
            <label className="flex items-center gap-1.5">
              Border
              <input
                type="color"
                value={table.borderColor}
                onChange={(e) => setTable({ ...table, borderColor: e.target.value })}
                className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
              />
            </label>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
          <table className="w-full border-collapse text-xs">
            <tbody>
              {table.cells.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td
                      key={c}
                      style={{
                        backgroundColor: r === 0 ? table.headerBg : table.cellBg,
                        border: `${table.borderWidth}px solid ${table.borderColor}`,
                      }}
                      className="p-1"
                    >
                      <input
                        type="text"
                        value={cell.text}
                        onChange={(e) => updateCellText(r, c, e.target.value)}
                        style={{
                          color: r === 0 ? table.headerTextColor : table.cellTextColor,
                          fontWeight: r === 0 ? 700 : 400,
                        }}
                        className="w-full px-2 py-1.5 bg-transparent focus:outline-none text-xs"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
};
