import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ChartConfig, ChartKind } from '../types/presentation';
import { renderChartToDataUrl } from '../canvas/chartRenderer';
import { Modal } from './Modal';

interface ChartEditorModalProps {
  open: boolean;
  initialChart?: ChartConfig;
  onClose: () => void;
  onSave: (chart: ChartConfig, previewDataUrl: string) => void;
}

const DEFAULT_CHART: ChartConfig = {
  chartType: 'bar',
  title: 'Quarterly Growth',
  labels: ['Q1', 'Q2', 'Q3', 'Q4'],
  datasets: [
    { label: '2025', data: [24, 38, 52, 69], color: '#7C3AED' },
    { label: '2026', data: [35, 51, 68, 88], color: '#6366F1' },
  ],
  showLegend: true,
  showGrid: true,
};

export const ChartEditorModal: React.FC<ChartEditorModalProps> = ({
  open,
  initialChart,
  onClose,
  onSave,
}) => {
  const [chart, setChart] = useState<ChartConfig>(initialChart || DEFAULT_CHART);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  useEffect(() => {
    if (open) {
      setChart(initialChart ? JSON.parse(JSON.stringify(initialChart)) : JSON.parse(JSON.stringify(DEFAULT_CHART)));
    }
  }, [open, initialChart]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void renderChartToDataUrl(chart, 460, 320, false).then((url) => {
      if (!cancelled) setPreviewUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [chart, open]);

  const updateLabel = (idx: number, val: string) => {
    setChart((prev) => ({
      ...prev,
      labels: prev.labels.map((l, i) => (i === idx ? val : l)),
    }));
  };

  const addCategory = () => {
    setChart((prev) => ({
      ...prev,
      labels: [...prev.labels, `Item ${prev.labels.length + 1}`],
      datasets: prev.datasets.map((ds) => ({ ...ds, data: [...ds.data, 40] })),
    }));
  };

  const removeCategory = (idx: number) => {
    if (chart.labels.length <= 2) return;
    setChart((prev) => ({
      ...prev,
      labels: prev.labels.filter((_, i) => i !== idx),
      datasets: prev.datasets.map((ds) => ({
        ...ds,
        data: ds.data.filter((_, i) => i !== idx),
      })),
    }));
  };

  const addSeries = () => {
    const colors = ['#10B981', '#F59E0B', '#0EA5E9', '#EC4899'];
    setChart((prev) => ({
      ...prev,
      datasets: [
        ...prev.datasets,
        {
          label: `Series ${prev.datasets.length + 1}`,
          data: prev.labels.map(() => 30),
          color: colors[prev.datasets.length % colors.length],
        },
      ],
    }));
  };

  const removeSeries = (dsIdx: number) => {
    if (chart.datasets.length <= 1) return;
    setChart((prev) => ({
      ...prev,
      datasets: prev.datasets.filter((_, i) => i !== dsIdx),
    }));
  };

  const updateCell = (dsIdx: number, colIdx: number, numStr: string) => {
    const val = Number(numStr);
    setChart((prev) => ({
      ...prev,
      datasets: prev.datasets.map((ds, i) =>
        i === dsIdx
          ? { ...ds, data: ds.data.map((d, j) => (j === colIdx ? (Number.isNaN(val) ? 0 : val) : d)) }
          : ds
      ),
    }));
  };

  const chartTypes: { id: ChartKind; label: string }[] = [
    { id: 'bar', label: 'Bar' },
    { id: 'line', label: 'Line' },
    { id: 'area', label: 'Area' },
    { id: 'pie', label: 'Pie' },
    { id: 'doughnut', label: 'Doughnut' },
    { id: 'scatter', label: 'Scatter' },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialChart ? 'Edit Chart Data' : 'Insert Interactive Chart'}
      subtitle="Rendered locally via Chart.js and exported cleanly to PPTX & PDF."
      maxWidth="max-w-4xl"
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
            onClick={async () => {
              const url = await renderChartToDataUrl(chart, 480, 340, false);
              onSave(chart, url);
              onClose();
            }}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-violet-600 text-white hover:bg-violet-700"
          >
            {initialChart ? 'Update Chart' : 'Insert Chart'}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Chart Title
              </label>
              <input
                type="text"
                value={chart.title}
                onChange={(e) => setChart({ ...chart, title: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Chart Type
              </label>
              <div className="grid grid-cols-3 gap-1">
                {chartTypes.map((ct) => (
                  <button
                    key={ct.id}
                    type="button"
                    onClick={() => setChart({ ...chart, chartType: ct.id })}
                    className={`px-2 py-1 rounded text-xs font-medium border transition-colors ${
                      chart.chartType === ct.id
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {ct.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={chart.showLegend}
                  onChange={(e) => setChart({ ...chart, showLegend: e.target.checked })}
                  className="accent-violet-600"
                />
                Show Legend
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={chart.showGrid}
                  onChange={(e) => setChart({ ...chart, showGrid: e.target.checked })}
                  className="accent-violet-600"
                />
                Show Grid
              </label>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={addCategory}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" /> Category
              </button>
              <button
                type="button"
                onClick={addSeries}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" /> Series
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80">
                <tr>
                  <th className="p-2 text-left font-medium text-slate-500">Series / Color</th>
                  {chart.labels.map((lbl, idx) => (
                    <th key={idx} className="p-1.5 min-w-[78px]">
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={lbl}
                          onChange={(e) => updateLabel(idx, e.target.value)}
                          className="w-full px-1.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs"
                        />
                        {chart.labels.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removeCategory(idx)}
                            aria-label={`Remove category ${lbl}`}
                            className="p-0.5 text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </th>
                  ))}
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {chart.datasets.map((ds, dsIdx) => (
                  <tr key={dsIdx} className="border-t border-slate-200 dark:border-slate-800">
                    <td className="p-1.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={ds.color}
                          onChange={(e) =>
                            setChart((prev) => ({
                              ...prev,
                              datasets: prev.datasets.map((d, i) =>
                                i === dsIdx ? { ...d, color: e.target.value } : d
                              ),
                            }))
                          }
                          className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                        />
                        <input
                          type="text"
                          value={ds.label}
                          onChange={(e) =>
                            setChart((prev) => ({
                              ...prev,
                              datasets: prev.datasets.map((d, i) =>
                                i === dsIdx ? { ...d, label: e.target.value } : d
                              ),
                            }))
                          }
                          className="w-24 px-1.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </td>
                    {chart.labels.map((_, colIdx) => (
                      <td key={colIdx} className="p-1.5">
                        <input
                          type="number"
                          value={ds.data[colIdx] ?? 0}
                          onChange={(e) => updateCell(dsIdx, colIdx, e.target.value)}
                          className="w-full px-1.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums"
                        />
                      </td>
                    ))}
                    <td className="p-1 text-center">
                      {chart.datasets.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSeries(dsIdx)}
                          aria-label={`Remove series ${ds.label}`}
                          className="p-1 text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Chart live preview"
              className="w-full h-auto rounded-lg bg-white p-2 shadow-sm"
            />
          ) : (
            <p className="text-xs text-slate-400">Rendering chart preview...</p>
          )}
        </div>
      </div>
    </Modal>
  );
};
