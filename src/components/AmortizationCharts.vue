<script setup lang="ts">
import { computed } from 'vue'
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  type ChartData,
  type ChartOptions
} from 'chart.js'
import { Bar, Line } from 'vue-chartjs'

// Register ChartJS components
ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend)

const props = defineProps<{
  schedule: Array<any>
}>()

// Map data safely to ensure charts have valid numbers
const chartDataPoints = computed(() => {
  if (!props.schedule || props.schedule.length === 0) return []

  return props.schedule.map((p, index) => ({
    label: `Month ${p.month ?? p.paymentNumber ?? index + 1}`,
    principal: Number(p.principal ?? p.principalPayment ?? 0),
    interest: Number(p.interest ?? p.interestPayment ?? 0),
    balance: Number(p.balance ?? p.remainingBalance ?? 0)
  }))
})

const barChartData = computed<ChartData<'bar'>>(() => ({
  labels: chartDataPoints.value.map(p => p.label),
  datasets: [
    {
      label: 'Principal',
      backgroundColor: '#6366F1',
      data: chartDataPoints.value.map(p => p.principal),
      stack: 'Stack 0',
    },
    {
      label: 'Interest',
      backgroundColor: '#F43F5E',
      data: chartDataPoints.value.map(p => p.interest),
      stack: 'Stack 0',
    },
  ],
}))

const barChartOptions: ChartOptions<'bar'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'top' },
    title: { display: true, text: 'Principal vs Interest' },
  },
  scales: {
    x: { stacked: true, ticks: { maxTicksLimit: 12 } },
    y: { stacked: true },
  },
}

const lineChartData = computed<ChartData<'line'>>(() => ({
  labels: chartDataPoints.value.map(p => p.label),
  datasets: [
    {
      label: 'Balance',
      borderColor: '#10B981',
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      data: chartDataPoints.value.map(p => p.balance),
      tension: 0.4,
      fill: true,
      pointRadius: 0,
      pointHitRadius: 10
    },
  ],
}))

const lineChartOptions: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'top' },
    title: { display: true, text: 'Balance Over Time' },
  },
  scales: {
    x: { ticks: { maxTicksLimit: 12 } }
  }
}
</script>

<template>
  <div v-if="chartDataPoints.length > 0" class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 w-full">
    <!-- Bar Chart -->
    <div class="p-4 bg-white rounded-xl shadow-sm border relative">
      <div style="height: 350px; width: 100%;">
        <Bar :data="barChartData" :options="barChartOptions" />
      </div>
    </div>

    <!-- Line Chart -->
    <div class="p-4 bg-white rounded-xl shadow-sm border relative">
      <div style="height: 350px; width: 100%;">
        <Line :data="lineChartData" :options="lineChartOptions" />
      </div>
    </div>
  </div>
  <div v-else class="p-4 text-center text-gray-500">
    No chart data available.
  </div>
</template>
