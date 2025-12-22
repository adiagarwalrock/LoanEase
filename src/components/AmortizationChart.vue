<script setup lang="ts">
import type { AmortizationEntry } from '@/lib/types';
import {
  BarElement,
  BarController,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  type ChartData,
  type ChartOptions
} from 'chart.js';
import { computed } from 'vue';
import { Chart } from 'vue-chartjs';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  BarController,
  LineController,
  LineElement,
  Title,
  Tooltip,
  Legend,
  PointElement
);

const props = defineProps<{
  schedule: AmortizationEntry[];
}>();

const series = computed(() => {
  const labels: string[] = []
  const principal: number[] = []
  const interest: number[] = []
  const balance: number[] = []

  for (const entry of props.schedule) {
    labels.push(entry.paymentDate.toLocaleDateString(undefined, { month: 'short', year: 'numeric' }))
    principal.push(entry.principal)
    interest.push(entry.interest)
    balance.push(entry.balance)
  }

  return { labels, principal, interest, balance }
})

const chartData = computed(() => ({
  labels: series.value.labels,
  datasets: [
    {
      type: 'line',
      label: 'Remaining Balance',
      borderColor: '#ef4444', // red-500
      backgroundColor: '#ef4444',
      borderWidth: 2,
      pointRadius: 0,
      fill: false,
      data: series.value.balance,
      yAxisID: 'y1',
      order: 1,
      tension: 0.4
    },
    {
      type: 'bar',
      label: 'Principal',
      backgroundColor: '#6366f1', // indigo-500
      data: series.value.principal,
      yAxisID: 'y',
      order: 2,
      stack: 'stack1'
    },
    {
      type: 'bar',
      label: 'Interest',
      backgroundColor: '#a855f7', // purple-500
      data: series.value.interest,
      yAxisID: 'y',
      order: 2,
      stack: 'stack1'
    },
  ] as any,
}) as ChartData<'bar'>)

const chartOptions: ChartOptions<'bar'> = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    mode: 'index',
    intersect: false,
  },
  scales: {
    y: {
      type: 'linear',
      display: true,
      position: 'left',
      title: {
        display: true,
        text: 'Monthly Payment'
      },
      stacked: true,
    },
    y1: {
      type: 'linear',
      display: true,
      position: 'right',
      title: {
        display: true,
        text: 'Balance'
      },
      grid: {
        drawOnChartArea: false,
      },
      beginAtZero: true
    },
    x: {
      stacked: true,
      ticks: {
        maxTicksLimit: 12 // Limit x-axis labels to avoid crowding
      }
    }
  },
  plugins: {
    tooltip: {
      callbacks: {
        label: function(context) {
          let label = context.dataset.label || '';
          if (label) {
            label += ': ';
          }
          if (context.parsed.y !== null) {
            label += new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(context.parsed.y);
          }
          return label;
        }
      }
    }
  }
};
</script>

<template>
  <div class="w-full h-[450px] p-4 bg-white rounded-xl shadow-sm border border-slate-100 mt-6">
    <h3 class="text-lg font-semibold mb-4 text-slate-800">Amortization Graph</h3>
    <div class="relative h-[350px] w-full">
      <Chart type="bar" :data="chartData" :options="chartOptions" />
    </div>
  </div>
</template>
