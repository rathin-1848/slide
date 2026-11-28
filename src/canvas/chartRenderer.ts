import { Chart, registerables, type ChartConfiguration } from 'chart.js';
import type { ChartConfig } from '../types/presentation';

Chart.register(...registerables);

const PIE_PALETTE = [
  '#7C3AED',
  '#6366F1',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
  '#14B8A6',
];

export async function renderChartToDataUrl(
  chart: ChartConfig,
  width = 460,
  height = 340,
  isDarkTheme = false
): Promise<string> {
  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  const scale = 2;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.scale(scale, scale);

  const textColor = isDarkTheme ? '#E2E8F0' : '#334155';
  const gridColor = isDarkTheme ? 'rgba(148,163,184,0.18)' : 'rgba(148,163,184,0.28)';

  const isRadial = chart.chartType === 'pie' || chart.chartType === 'doughnut';
  const isScatter = chart.chartType === 'scatter';
  const chartJsType = chart.chartType === 'area' ? 'line' : chart.chartType;

  const datasets = chart.datasets.map((ds, idx) => {
    const baseColor = ds.color || PIE_PALETTE[idx % PIE_PALETTE.length];
    if (isRadial) {
      return {
        label: ds.label,
        data: ds.data,
        backgroundColor: chart.labels.map((_, i) => PIE_PALETTE[i % PIE_PALETTE.length]),
        borderColor: isDarkTheme ? '#0F172A' : '#FFFFFF',
        borderWidth: 2,
      };
    }
    if (isScatter) {
      return {
        label: ds.label,
        data: ds.data.map((val, i) => ({ x: i + 1, y: val })),
        backgroundColor: baseColor,
        borderColor: baseColor,
        pointRadius: 5,
      };
    }
    return {
      label: ds.label,
      data: ds.data,
      backgroundColor: chart.chartType === 'area' ? `${baseColor}38` : baseColor,
      borderColor: baseColor,
      borderWidth: chart.chartType === 'line' || chart.chartType === 'area' ? 3 : 0,
      borderRadius: chart.chartType === 'bar' ? 6 : 0,
      fill: chart.chartType === 'area',
      tension: 0.35,
    };
  });

  const config: ChartConfiguration = {
    type: chartJsType,
    data: {
      labels: isScatter ? undefined : chart.labels,
      datasets: datasets as ChartConfiguration['data']['datasets'],
    },
    options: {
      responsive: false,
      animation: false,
      devicePixelRatio: 1,
      plugins: {
        title: {
          display: Boolean(chart.title),
          text: chart.title,
          color: textColor,
          font: { family: 'Plus Jakarta Sans, sans-serif', size: 15, weight: 'bold' },
          padding: { bottom: 10 },
        },
        legend: {
          display: chart.showLegend,
          labels: {
            color: textColor,
            font: { family: 'DM Sans, sans-serif', size: 12 },
            boxWidth: 12,
          },
        },
      },
      scales: isRadial
        ? undefined
        : {
            x: {
              grid: { display: chart.showGrid, color: gridColor },
              ticks: { color: textColor, font: { size: 11 } },
            },
            y: {
              beginAtZero: true,
              grid: { display: chart.showGrid, color: gridColor },
              ticks: { color: textColor, font: { size: 11 } },
            },
          },
    },
  };

  const instance = new Chart(ctx, config);
  instance.draw();
  const dataUrl = canvas.toDataURL('image/png');
  instance.destroy();
  return dataUrl;
}
