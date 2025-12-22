<script setup lang="ts">
import { computed, ref } from 'vue'
import { format } from 'date-fns/format'
import type { AmortizationResult } from '@/lib/types'
import Badge from './ui/Badge.vue'
import Button from './ui/button/Button.vue'

const props = defineProps<{
  result: AmortizationResult
  currency: string
}>()

const moneyFormatter = computed(() => {
  const locale = props.currency === 'INR' ? 'en-IN' : 'en-US'
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: props.currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
})

const rows = computed(() => props.result.schedule.map(entry => {
  const reminderDays = entry.reminderDate
    ? Math.max(0, Math.round((+entry.paymentDate - +entry.reminderDate) / 86400000))
    : 0

  return {
    month: entry.month,
    dueDate: entry.paymentDate,
    dueDateLabel: format(entry.paymentDate, 'PPP'),
    reminderDate: entry.reminderDate ?? null,
    reminderDateLabel: entry.reminderDate ? format(entry.reminderDate, 'PPP') : '—',
    reminderDays,
    paymentLabel: moneyFormatter.value.format(entry.payment),
    paid: entry.paid,
    statusLabel: entry.paid ? 'Paid' : 'Upcoming',
  }
}))

const isCollapsed = ref(false)

const formatDateForICS = (date: Date) => format(date, 'yyyyMMdd')

const buildICS = () => {
  const nowStamp = format(new Date(), "yyyyMMdd'T'HHmmss'Z'")
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LoanEase//Payment Calendar//EN',
    'CALSCALE:GREGORIAN',
  ]

  rows.value.forEach(entry => {
    const dueDate = entry.dueDate
    const uid = `loanease-${entry.month}-${formatDateForICS(dueDate)}`

    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${uid}`)
    lines.push(`DTSTAMP:${nowStamp}`)
    lines.push(`DTSTART;VALUE=DATE:${formatDateForICS(dueDate)}`)
    lines.push(`SUMMARY:Loan Payment (Month ${entry.month})`)
    lines.push(`DESCRIPTION:Scheduled payment of ${entry.paymentLabel}`)

    if (entry.reminderDays > 0) {
      lines.push('BEGIN:VALARM')
      lines.push(`TRIGGER:-P${entry.reminderDays}D`)
      lines.push('ACTION:DISPLAY')
      lines.push('DESCRIPTION:Loan payment reminder')
      lines.push('END:VALARM')
    }

    lines.push('END:VEVENT')
  })

  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

const exportICS = () => {
  const ics = buildICS()
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.setAttribute('download', 'LoanEase_Payment_Calendar.ics')
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
</script>

<template>
  <div class="space-y-3">
    <div class="rounded-md border overflow-hidden">
      <button
        type="button"
        class="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-white text-left"
        @click="isCollapsed = !isCollapsed"
      >
        <div>
          <h3 class="text-lg font-semibold text-gray-900">Payment Calendar</h3>
          <p class="text-xs text-muted-foreground">Month-by-month cash flow</p>
        </div>
        <div class="flex items-center gap-2">
          <Button size="sm" variant="outline" @click.stop="exportICS">
            Export .ics
          </Button>
          <span class="text-xs font-medium text-slate-600">
            {{ isCollapsed ? 'Show' : 'Hide' }}
          </span>
        </div>
      </button>

      <div v-if="!isCollapsed" class="border-t">
        <div class="max-h-96 overflow-y-auto overflow-x-auto">
          <table class="min-w-full text-sm">
            <thead class="sticky top-0 bg-muted">
              <tr class="text-left text-muted-foreground">
                <th class="px-3 py-2 w-[80px]">Month</th>
                <th class="px-3 py-2">Due Date</th>
                <th class="px-3 py-2">Reminder</th>
                <th class="px-3 py-2 text-right">Cash Flow</th>
                <th class="px-3 py-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="row in rows"
                :key="row.month"
                class="border-t hover:bg-muted/40 transition-colors"
              >
                <td class="px-3 py-2">{{ row.month }}</td>
                <td class="px-3 py-2">{{ row.dueDateLabel }}</td>
                <td class="px-3 py-2">
                  <span :class="row.reminderDate ? '' : 'text-muted-foreground'">{{ row.reminderDateLabel }}</span>
                </td>
                <td class="px-3 py-2 text-right font-medium">{{ row.paymentLabel }}</td>
                <td class="px-3 py-2 text-right">
                  <Badge :variant="row.paid ? 'secondary' : 'outline'">
                    {{ row.statusLabel }}
                  </Badge>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
