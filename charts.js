// Gráficos com Chart.js. As cores vêm do CSS para acompanhar o tema.
const charts = {};
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
export const money = (cents) =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const shortMonth = (month) =>
  new Date(`${month}-15`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');

function draw(id, data, { horizontal = false, legend = false } = {}) {
  charts[id]?.destroy();
  const valueAxis = {
    beginAtZero: true,
    grid: { color: css('--grid') },
    border: { display: false },
    ticks: { color: css('--muted'), maxTicksLimit: 5, callback: (v) => v.toLocaleString('pt-BR') },
  };
  const labelAxis = { grid: { display: false }, ticks: { color: css('--muted') } };
  charts[id] = new Chart(document.getElementById(id), {
    type: 'bar',
    data,
    options: {
      indexAxis: horizontal ? 'y' : 'x',
      maintainAspectRatio: false,
      animation: false,
      scales: horizontal ? { x: valueAxis, y: labelAxis } : { x: labelAxis, y: valueAxis },
      plugins: {
        legend: { display: legend, labels: { color: css('--text'), boxWidth: 12 } },
        tooltip: {
          callbacks: {
            label: (item) => `${item.dataset.label}: ${money(Math.round(item.raw * 100))}`,
          },
        },
      },
    },
  });
}

const series = (label, values, color) => ({
  label,
  data: values.map((cents) => cents / 100),
  backgroundColor: css(color),
  borderRadius: 4,
  maxBarThickness: 24,
});

export function drawCharts(summary) {
  draw('chart-months', {
    labels: summary.months.map((m) => shortMonth(m.month)),
    datasets: [
      series('Receitas', summary.months.map((m) => m.income), '--income'),
      series('Despesas', summary.months.map((m) => m.expense), '--expense'),
    ],
  }, { legend: true });

  draw('chart-categories', {
    labels: summary.categories.map((c) => c.category),
    datasets: [series('Despesas', summary.categories.map((c) => c.total), '--expense')],
  }, { horizontal: true });
}
