<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import type { AmortizationResult, LoanFormValues } from '@/lib/types'
import LoanForm from './LoanForm.vue'
import AmortizationDisplay from './AmortizationDisplay.vue'
import { generateAmortizationSchedule } from '@/lib/calculator'
import { format } from 'date-fns/format'

const result = ref<AmortizationResult | null>(null)
const currency = ref('USD')
const comments = ref('')
const error = ref<string | null>(null)
const formValues = ref<LoanFormValues | null>(null)
const initialValues = ref<LoanFormValues | null>(null)

const buildScheduleRows = (data: AmortizationResult) => data.schedule.map(entry => ({
  Month: entry.month,
  Date: format(entry.paymentDate, 'MMM yyyy'),
  Payment: entry.payment,
  Principal: entry.principal,
  Interest: entry.interest,
  Balance: entry.balance,
  Status: entry.paid ? 'Paid' : 'Pending',
}))

const handleCalculation = async (values: LoanFormValues) => {
  formValues.value = values
  const { data, error: calcError } = await generateAmortizationSchedule(values)
  if (calcError) {
    result.value = null
    error.value = calcError
  } else {
    result.value = data ?? null
    error.value = null
  }
}

const handleExportExcel = async () => {
  if (!result.value) return

  // Dynamically import xlsx only when needed
  const XLSX = await import('xlsx')

  const data = buildScheduleRows(result.value)

  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Schedule')
  XLSX.writeFile(wb, 'Amortization_Schedule.xlsx')
}

const buildSharePayload = () => {
  if (!formValues.value) return null

  const payload: Record<string, unknown> = {
    p: formValues.value.principal,
    r: formValues.value.interestRate,
    t: formValues.value.loanTerm,
  }

  if (formValues.value.interestType !== 'simple') {
    payload.i = formValues.value.interestType
  }

  if (formValues.value.startDate) {
    payload.d = formValues.value.startDate.toISOString().slice(0, 10)
  }

  if (formValues.value.dueDayOfMonth !== 1) {
    payload.u = formValues.value.dueDayOfMonth
  }

  if (formValues.value.reminderDaysBefore !== 0) {
    payload.rb = formValues.value.reminderDaysBefore
  }

  if (formValues.value.extraPaymentMonthly > 0) {
    payload.e = formValues.value.extraPaymentMonthly
  }

  if (formValues.value.extraPaymentOneTime > 0) {
    payload.o = formValues.value.extraPaymentOneTime
    payload.om = formValues.value.extraPaymentOneTimeMonth
  }

  if (currency.value !== 'USD') {
    payload.c = currency.value
  }

  if (comments.value) {
    payload.m = comments.value
  }

  return payload
}

const encodeSharePayload = (payload: Record<string, unknown>) => {
  const json = JSON.stringify(payload)
  return compressToEncodedURIComponent(json)
}

const decodeSharePayload = (encoded: string) => {
  const json = decompressFromEncodedURIComponent(encoded)
  if (!json) {
    throw new Error('Invalid share payload')
  }
  return JSON.parse(json)
}

const shareUrl = computed(() => {
  const payload = buildSharePayload()
  if (!payload) return ''
  const encoded = encodeSharePayload(payload)
  const url = new URL(window.location.href)
  url.searchParams.set('data', encoded)
  return url.toString()
})

const toastMessage = ref('')
const showToast = (message: string) => {
  toastMessage.value = message
  if (toastTimer) clearTimeout(toastTimer)
  toastVisible.value = true
  toastTimer = setTimeout(() => {
    toastVisible.value = false
  }, 2500)
}

const toastVisible = ref(false)
let toastTimer: ReturnType<typeof setTimeout> | null = null

const copyTextToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const fallbackInput = document.createElement('input')
    fallbackInput.value = text
    document.body.appendChild(fallbackInput)
    fallbackInput.select()
    document.execCommand('copy')
    document.body.removeChild(fallbackInput)
    return true
  }
}

const handleCopyShareLink = async () => {
  if (!shareUrl.value) {
    showToast('Generate a schedule first to share.')
    return
  }
  await copyTextToClipboard(shareUrl.value)
  showToast('Share link copied!')
}

const handleExportCsv = () => {
  if (!result.value) return

  const headers = ['Month', 'Date', 'Payment', 'Principal', 'Interest', 'Balance', 'Status']
  const rows = buildScheduleRows(result.value).map(entry => [
    entry.Month,
    entry.Date,
    entry.Payment.toFixed(2),
    entry.Principal.toFixed(2),
    entry.Interest.toFixed(2),
    entry.Balance.toFixed(2),
    entry.Status,
  ])

  const csv = [headers, ...rows].map(row => row.join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.setAttribute('download', 'Amortization_Schedule.csv')
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

const handleExportPdf = () => {
  if (!result.value) return

  const summaryRows = [
    ['Monthly Payment', result.value.monthlyPayment],
    ['Total Interest', result.value.totalInterest],
    ['Total Payment', result.value.totalPayment],
  ]

  const scheduleRows = buildScheduleRows(result.value).map(entry => `
      <tr>
        <td>${entry.Month}</td>
        <td>${entry.Date}</td>
        <td>${entry.Payment.toFixed(2)}</td>
        <td>${entry.Principal.toFixed(2)}</td>
        <td>${entry.Interest.toFixed(2)}</td>
        <td>${entry.Balance.toFixed(2)}</td>
        <td>${entry.Status}</td>
      </tr>
    `).join('')

  const summaryTable = summaryRows.map(([label, value]) => `
      <tr>
        <td>${label}</td>
        <td>${Number(value).toFixed(2)}</td>
      </tr>
    `).join('')

  const html = `
    <html>
      <head>
        <title>LoanEase Amortization Report</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #111827; }
          h1 { font-size: 20px; margin-bottom: 8px; }
          h2 { font-size: 16px; margin-top: 24px; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; }
          th, td { border: 1px solid #e5e7eb; padding: 6px 8px; font-size: 12px; text-align: right; }
          th { background: #f9fafb; text-align: right; }
          td:first-child, th:first-child { text-align: left; }
          .meta { font-size: 12px; color: #6b7280; }
        </style>
      </head>
      <body>
        <h1>LoanEase Amortization Report</h1>
        <div class="meta">Generated ${new Date().toLocaleString()}</div>
        <h2>Summary</h2>
        <table>
          <thead>
            <tr><th>Metric</th><th>Value</th></tr>
          </thead>
          <tbody>
            ${summaryTable}
          </tbody>
        </table>
        <h2>Schedule</h2>
        <table>
          <thead>
            <tr>
              <th>Month</th>
              <th>Date</th>
              <th>Payment</th>
              <th>Principal</th>
              <th>Interest</th>
              <th>Balance</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${scheduleRows}
          </tbody>
        </table>
      </body>
    </html>
  `

  const printWindow = window.open('', '_blank')
  if (!printWindow) return
  printWindow.document.open()
  printWindow.document.write(html)
  printWindow.document.close()
  printWindow.focus()
  printWindow.print()
}

onMounted(() => {
  const url = new URL(window.location.href)
  const data = url.searchParams.get('data')
  if (!data) return

  try {
    const payload = decodeSharePayload(data) as Record<string, any>
    const startDate = payload.d ? new Date(String(payload.d)) : new Date()
    const restoredValues: LoanFormValues = {
      principal: Number(payload.p ?? 100000),
      interestRate: Number(payload.r ?? 5),
      loanTerm: Number(payload.t ?? 30),
      interestType: payload.i === 'compound' ? 'compound' : 'simple',
      startDate,
      dueDayOfMonth: Number(payload.u ?? 1),
      reminderDaysBefore: Number(payload.rb ?? 0),
      extraPaymentMonthly: Number(payload.e ?? 0),
      extraPaymentOneTime: Number(payload.o ?? 0),
      extraPaymentOneTimeMonth: Number(payload.om ?? 1),
    }
    initialValues.value = restoredValues
    formValues.value = restoredValues
    currency.value = typeof payload.c === 'string' ? payload.c : currency.value
    comments.value = typeof payload.m === 'string' ? payload.m : comments.value
  } catch {
    // Ignore malformed share payloads
  }
})
</script>

<template>
  <div class="flex flex-col gap-8">
    <div
      v-if="toastVisible"
      class="fixed right-6 top-6 z-50 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white shadow-lg"
    >
      {{ toastMessage }}
    </div>
    <!-- Top Section: Loan Form -->
    <div class="no-print w-full">
      <div class="glass-card p-4 md:p-6">
        <div class="mb-6">
          <h2 class="text-xl font-semibold text-gray-900">
            Enter Your Information
          </h2>
          <p class="text-sm text-gray-600">
            Provide your loan parameters to calculate your repayment schedule.
          </p>
        </div>

        <LoanForm
          :currency="currency"
          :comments="comments"
          :initial-values="initialValues"
          @calculate="handleCalculation"
          @update:currency="currency = $event"
          @update:comments="comments = $event"
          @export-excel="handleExportExcel"
        />
      </div>
    </div>

    <!-- Bottom Section: Results -->
    <div class="space-y-6 w-full">
      <!-- Error Message -->
      <div v-if="error" class="glass-card p-4 bg-red-50/80 border-red-200">
        <p class="text-red-800 text-sm">
          <strong>Error:</strong> {{ error }}
        </p>
      </div>

      <!-- Amortization Display -->
      <div class="glass-card p-4 md:p-6">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-xl font-semibold text-gray-900">
            Loan Summary & Schedule
          </h2>
        </div>

        <AmortizationDisplay
          :result="result"
          :currency="currency"
          :comments="comments"
          @export-csv="handleExportCsv"
          @export-excel="handleExportExcel"
          @export-pdf="handleExportPdf"
          @share-link="handleCopyShareLink"
        />
      </div>
    </div>
  </div>
</template>
