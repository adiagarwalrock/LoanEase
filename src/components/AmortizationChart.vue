<script setup lang="ts">
import type { AmortizationEntry } from '@/lib/types';
import {
    BarElement,
    CategoryScale,
    Chart as ChartJS,
    Legend,
    LinearScale,
    LineElement,
    PointElement,
    Title,
    Tooltip,
    type ChartData,
    type ChartOptions
} from 'chart.js';
import { computed } from 'vue';
import { Bar } from 'vue-chartjs';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, PointElement, LineElement);

const props = defineProps<{
  schedule: AmortizationEntry[];
}>();

const chartData = computed<ChartData<'bar' | 'line'>>(() => {
  // Limit data points for performance if schedule is very long, or show all
  // For a 30 year loan, 360 points might be crowded, but chart.js handles it okay usually.
  const data = props.schedule;

  return {
    labels: data.map(d => d.paymentDate.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })),
    datasets: [
      {
        type: 'line' as const,
        label: 'Remaining Balance',
        borderColor: '#ef4444', // red-500
        backgroundColor: '#ef4444',
        borderWidth: 2,
        pointRadius: 0, // Hide points for cleaner line on long terms
        fill: false,
        data: data.map(d => d.balance),
        yAxisID: 'y1',
        order: 1,
        tension: 0.4
      },
      {
        type: 'bar' as const,
        label: 'Principal',
        backgroundColor: '#6366f1', // indigo-500
        data: data.map(d => d.principal),
        yAxisID: 'y',
        order: 2,
        stack: 'stack1'
      },
      {
        type: 'bar' as const,
        label: 'Interest',
        backgroundColor: '#a855f7', // purple-500
        data: data.map(d => d.interest),
        yAxisID: 'y',
        order: 2,
        stack: 'stack1'
      },
    ],
  };
});

const chartOptions: ChartOptions<'bar' | 'line'> = {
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
      <Bar :data="chartData" :options="chartOptions" />
    </div>
  </div>
</template>
