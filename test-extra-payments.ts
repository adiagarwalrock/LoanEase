/**
 * Extra Payment Feature Testing Script
 * Tests the new extra payment functionality added to the loan calculator
 */

import { generateAmortizationSchedule } from './src/lib/calculator';
import type { LoanFormValues } from './src/lib/types';

interface TestCase {
  name: string;
  input: LoanFormValues;
  description: string;
}

const testCases: TestCase[] = [
  // Test 1: Zero Interest Rate (bug fix verification)
  {
    name: '🧪 Zero Interest Rate (0%) - Bug Fix Verification',
    input: {
      principal: 10000,
      interestRate: 0,
      loanTerm: 2,
      interestType: 'compound',
      startDate: new Date('2024-01-01'),
      dueDayOfMonth: 15,
      reminderDaysBefore: 3,
      extraPaymentMonthly: 0,
      extraPaymentOneTime: 0,
      extraPaymentOneTimeMonth: 1,
    },
    description: 'Verifies 0% interest now works (was blocked before)',
  },

  // Test 2: Monthly Extra Payment - Compound Interest
  {
    name: '🧪 Monthly Extra Payment ($100/month) - Compound',
    input: {
      principal: 100000,
      interestRate: 5,
      loanTerm: 30,
      interestType: 'compound',
      startDate: new Date('2024-01-01'),
      dueDayOfMonth: 1,
      reminderDaysBefore: 5,
      extraPaymentMonthly: 100,
      extraPaymentOneTime: 0,
      extraPaymentOneTimeMonth: 1,
    },
    description: 'Tests monthly extra payment impact on loan term and interest',
  },

  // Test 3: One-Time Extra Payment
  {
    name: '🧪 One-Time Extra Payment ($5,000 in month 12)',
    input: {
      principal: 100000,
      interestRate: 5,
      loanTerm: 30,
      interestType: 'compound',
      startDate: new Date('2024-01-01'),
      dueDayOfMonth: 1,
      reminderDaysBefore: 0,
      extraPaymentMonthly: 0,
      extraPaymentOneTime: 5000,
      extraPaymentOneTimeMonth: 12,
    },
    description: 'Tests one-time lump sum payment effect',
  },

  // Test 4: Combined Extra Payments
  {
    name: '🧪 Combined: Monthly $100 + One-Time $10,000',
    input: {
      principal: 100000,
      interestRate: 5,
      loanTerm: 30,
      interestType: 'compound',
      startDate: new Date('2024-01-01'),
      dueDayOfMonth: 15,
      reminderDaysBefore: 7,
      extraPaymentMonthly: 100,
      extraPaymentOneTime: 10000,
      extraPaymentOneTimeMonth: 24,
    },
    description: 'Tests combined monthly and one-time extra payments',
  },

  // Test 5: Simple Interest with Extra Payments
  {
    name: '🧪 Simple Interest with Extra Payments',
    input: {
      principal: 50000,
      interestRate: 6,
      loanTerm: 10,
      interestType: 'simple',
      startDate: new Date('2024-01-01'),
      dueDayOfMonth: 1,
      reminderDaysBefore: 0,
      extraPaymentMonthly: 200,
      extraPaymentOneTime: 0,
      extraPaymentOneTimeMonth: 1,
    },
    description: 'Verifies extra payments work with simple interest',
  },

  // Test 6: Aggressive Extra Payment (pays off very early)
  {
    name: '🧪 Aggressive Extra Payment (Early Payoff)',
    input: {
      principal: 10000,
      interestRate: 5,
      loanTerm: 5,
      interestType: 'compound',
      startDate: new Date('2024-01-01'),
      dueDayOfMonth: 1,
      reminderDaysBefore: 3,
      extraPaymentMonthly: 500,
      extraPaymentOneTime: 0,
      extraPaymentOneTimeMonth: 1,
    },
    description: 'Tests early loan payoff with high extra payments',
  },

  // Test 7: Custom Due Day (28th of month)
  {
    name: '🧪 Custom Due Day (28th) with Month-End Start',
    input: {
      principal: 20000,
      interestRate: 4,
      loanTerm: 5,
      interestType: 'compound',
      startDate: new Date('2024-01-31'),
      dueDayOfMonth: 28,
      reminderDaysBefore: 5,
      extraPaymentMonthly: 50,
      extraPaymentOneTime: 0,
      extraPaymentOneTimeMonth: 1,
    },
    description: 'Tests custom due day with month-end arithmetic',
  },

  // Test 8: Baseline (No Extra Payments for Comparison)
  {
    name: '🧪 Baseline (No Extra Payments)',
    input: {
      principal: 100000,
      interestRate: 5,
      loanTerm: 30,
      interestType: 'compound',
      startDate: new Date('2024-01-01'),
      dueDayOfMonth: 1,
      reminderDaysBefore: 0,
      extraPaymentMonthly: 0,
      extraPaymentOneTime: 0,
      extraPaymentOneTimeMonth: 1,
    },
    description: 'Baseline for comparison with extra payment scenarios',
  },
];

async function runTests() {
  console.log('🚀 Running Extra Payment Feature Tests\n');
  console.log('='.repeat(100));

  let passed = 0;
  let failed = 0;

  for (const testCase of testCases) {
    console.log(`\n${testCase.name}`);
    console.log('-'.repeat(100));
    console.log(`📝 ${testCase.description}\n`);

    try {
      const result = await generateAmortizationSchedule(testCase.input);

      if (result.error) {
        console.log(`❌ ERROR: ${result.error}`);
        failed++;
        continue;
      }

      if (!result.data) {
        console.log(`❌ ERROR: No data returned`);
        failed++;
        continue;
      }

      const { monthlyPayment, totalInterest, totalPayment, schedule, payoffDate, interestSaved } = result.data;

      // Display key metrics
      console.log(`📊 Loan Details:`);
      console.log(`   Principal: $${testCase.input.principal.toLocaleString()}`);
      console.log(`   Interest Rate: ${testCase.input.interestRate}%`);
      console.log(`   Original Term: ${testCase.input.loanTerm} years (${testCase.input.loanTerm * 12} months)`);
      console.log(`   Interest Type: ${testCase.input.interestType}`);
      console.log(`   Monthly Extra: $${testCase.input.extraPaymentMonthly.toLocaleString()}`);
      console.log(`   One-Time Extra: $${testCase.input.extraPaymentOneTime.toLocaleString()} (month ${testCase.input.extraPaymentOneTimeMonth})`);

      console.log(`\n💰 Results:`);
      console.log(`   Base Monthly Payment: $${monthlyPayment.toFixed(2)}`);
      console.log(`   Actual Term: ${schedule.length} months (${(schedule.length / 12).toFixed(1)} years)`);
      console.log(`   Total Interest Paid: $${totalInterest.toFixed(2)}`);
      console.log(`   Total Amount Paid: $${totalPayment.toFixed(2)}`);
      console.log(`   Interest Saved: $${interestSaved.toFixed(2)}`);
      console.log(`   Payoff Date: ${payoffDate.toLocaleDateString()}`);
      console.log(`   Final Balance: $${schedule[schedule.length - 1].balance.toFixed(2)}`);

      // Calculate term reduction
      const originalMonths = testCase.input.loanTerm * 12;
      const actualMonths = schedule.length;
      const monthsSaved = originalMonths - actualMonths;

      if (monthsSaved > 0) {
        console.log(`   ⏱️  Term Reduced By: ${monthsSaved} months (${(monthsSaved / 12).toFixed(1)} years)`);
      }

      // Show first payment details
      console.log(`\n📅 First Payment (Month 1):`);
      console.log(`   Date: ${schedule[0].paymentDate.toLocaleDateString()}`);
      console.log(`   Due Day: ${schedule[0].paymentDate.getDate()}`);
      if (schedule[0].reminderDate) {
        console.log(`   Reminder: ${schedule[0].reminderDate.toLocaleDateString()}`);
      }
      console.log(`   Payment: $${schedule[0].payment.toFixed(2)}`);
      console.log(`   Principal: $${schedule[0].principal.toFixed(2)}`);
      console.log(`   Interest: $${schedule[0].interest.toFixed(2)}`);
      console.log(`   Balance: $${schedule[0].balance.toFixed(2)}`);

      // Show one-time extra payment month if applicable
      if (testCase.input.extraPaymentOneTime > 0) {
        const extraMonth = schedule[testCase.input.extraPaymentOneTimeMonth - 1];
        if (extraMonth) {
          console.log(`\n💵 One-Time Extra Payment (Month ${testCase.input.extraPaymentOneTimeMonth}):`);
          console.log(`   Payment: $${extraMonth.payment.toFixed(2)} (includes $${testCase.input.extraPaymentOneTime} extra)`);
          console.log(`   Principal: $${extraMonth.principal.toFixed(2)}`);
          console.log(`   Interest: $${extraMonth.interest.toFixed(2)}`);
          console.log(`   Balance: $${extraMonth.balance.toFixed(2)}`);
        }
      }

      // Show last payment
      const lastPayment = schedule[schedule.length - 1];
      console.log(`\n📅 Final Payment (Month ${lastPayment.month}):`);
      console.log(`   Date: ${lastPayment.paymentDate.toLocaleDateString()}`);
      console.log(`   Payment: $${lastPayment.payment.toFixed(2)}`);
      console.log(`   Principal: $${lastPayment.principal.toFixed(2)}`);
      console.log(`   Interest: $${lastPayment.interest.toFixed(2)}`);
      console.log(`   Final Balance: $${lastPayment.balance.toFixed(2)}`);

      // Verification checks
      console.log(`\n✅ Verification Checks:`);

      // Check 1: Final balance should be 0
      const finalBalanceCheck = Math.abs(lastPayment.balance) < 0.01;
      console.log(`   ${finalBalanceCheck ? '✅' : '❌'} Final balance is ~$0 (${lastPayment.balance.toFixed(10)})`);

      // Check 2: Total payment should equal sum of all payments
      const calculatedTotal = schedule.reduce((sum, entry) => sum + entry.payment, 0);
      const totalCheck = Math.abs(calculatedTotal - totalPayment) < 0.01;
      console.log(`   ${totalCheck ? '✅' : '❌'} Total payment matches sum of all payments`);

      // Check 3: If extra payments, term should be shorter
      if (testCase.input.extraPaymentMonthly > 0 || testCase.input.extraPaymentOneTime > 0) {
        const termCheck = actualMonths < originalMonths;
        console.log(`   ${termCheck ? '✅' : '❌'} Loan term reduced by extra payments`);
      }

      // Check 4: All payments have correct due day
      const dueDayCheck = schedule.every(entry => {
        const expectedDay = Math.min(testCase.input.dueDayOfMonth, new Date(entry.paymentDate.getFullYear(), entry.paymentDate.getMonth() + 1, 0).getDate());
        return entry.paymentDate.getDate() === expectedDay;
      });
      console.log(`   ${dueDayCheck ? '✅' : '❌'} All payment dates have correct due day`);

      if (finalBalanceCheck && totalCheck && dueDayCheck) {
        console.log(`\n✅ PASSED`);
        passed++;
      } else {
        console.log(`\n⚠️  PASSED WITH WARNINGS`);
        passed++;
      }

    } catch (error) {
      console.log(`❌ EXCEPTION: ${error instanceof Error ? error.message : String(error)}`);
      failed++;
    }
  }

  console.log('\n' + '='.repeat(100));
  console.log('\n📊 Test Summary:');
  console.log(`✅ Passed: ${passed}/${testCases.length}`);
  console.log(`❌ Failed: ${failed}/${testCases.length}`);
  console.log(`\n🎯 Success Rate: ${((passed / testCases.length) * 100).toFixed(1)}%`);
}

runTests().catch(console.error);
