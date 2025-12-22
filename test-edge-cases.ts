/**
 * Edge Case Testing Script for Loan Calculator
 * Run with: npx tsx test-edge-cases.ts
 */

import { generateAmortizationSchedule } from './src/lib/calculator';
import type { LoanFormValues } from './src/lib/types';

interface TestCase {
  name: string;
  input: LoanFormValues;
  expectedIssue?: string;
}

const testCases: TestCase[] = [
  // Edge Case 1: Zero Interest Rate
  {
    name: '🧪 Zero Interest Rate (0%)',
    input: {
      principal: 10000,
      interestRate: 0,
      loanTerm: 2,
      interestType: 'compound',
      startDate: new Date('2024-01-01'),
    },
  },

  // Edge Case 2: Very High Interest Rate
  {
    name: '🧪 Very High Interest Rate (100%)',
    input: {
      principal: 10000,
      interestRate: 100,
      loanTerm: 1,
      interestType: 'compound',
      startDate: new Date('2024-01-01'),
    },
    expectedIssue: 'May cause unrealistic EMI values',
  },

  // Edge Case 3: Very Long Loan Term
  {
    name: '🧪 Very Long Term (50 years)',
    input: {
      principal: 100000,
      interestRate: 5,
      loanTerm: 50,
      interestType: 'compound',
      startDate: new Date('2024-01-01'),
    },
    expectedIssue: 'May cause Math.pow overflow',
  },

  // Edge Case 4: Very Small Principal
  {
    name: '🧪 Very Small Principal ($1)',
    input: {
      principal: 1,
      interestRate: 5,
      loanTerm: 30,
      interestType: 'compound',
      startDate: new Date('2024-01-01'),
    },
    expectedIssue: 'Monthly payment may round to $0.00',
  },

  // Edge Case 5: Very Large Principal
  {
    name: '🧪 Very Large Principal ($1 Billion)',
    input: {
      principal: 1000000000,
      interestRate: 5,
      loanTerm: 30,
      interestType: 'compound',
      startDate: new Date('2024-01-01'),
    },
    expectedIssue: 'May exceed JavaScript number precision',
  },

  // Edge Case 6: Simple Interest - Short Term
  {
    name: '🧪 Simple Interest - 1 Month Term',
    input: {
      principal: 10000,
      interestRate: 12,
      loanTerm: 1 / 12, // This will fail validation (not an integer)
      interestType: 'simple',
      startDate: new Date('2024-01-01'),
    },
    expectedIssue: 'Should fail validation - non-integer term',
  },

  // Edge Case 7: Month-End Date
  {
    name: '🧪 Month-End Start Date (Jan 31)',
    input: {
      principal: 10000,
      interestRate: 5,
      loanTerm: 2,
      interestType: 'compound',
      startDate: new Date('2024-01-31'),
    },
  },

  // Edge Case 8: Past Start Date
  {
    name: '🧪 Start Date in Past (1 year ago)',
    input: {
      principal: 10000,
      interestRate: 5,
      loanTerm: 2,
      interestType: 'compound',
      startDate: new Date('2023-01-01'),
    },
  },

  // Edge Case 9: Extreme Compound Interest
  {
    name: '🧪 Extreme Long Term with High Rate (100 years @ 15%)',
    input: {
      principal: 10000,
      interestRate: 15,
      loanTerm: 100,
      interestType: 'compound',
      startDate: new Date('2024-01-01'),
    },
    expectedIssue: 'Math.pow overflow expected',
  },

  // Edge Case 10: Simple vs Compound Comparison
  {
    name: '🧪 Simple Interest - Same Parameters',
    input: {
      principal: 10000,
      interestRate: 5,
      loanTerm: 5,
      interestType: 'simple',
      startDate: new Date('2024-01-01'),
    },
  },
  {
    name: '🧪 Compound Interest - Same Parameters',
    input: {
      principal: 10000,
      interestRate: 5,
      loanTerm: 5,
      interestType: 'compound',
      startDate: new Date('2024-01-01'),
    },
  },

  // Edge Case 11: Precision Test - Short Term
  {
    name: '🧪 Precision Test (3 months)',
    input: {
      principal: 1000,
      interestRate: 12,
      loanTerm: 0.25, // Will fail - non-integer
      interestType: 'compound',
      startDate: new Date('2024-01-01'),
    },
    expectedIssue: 'Should fail validation - non-integer term',
  },
];

async function runTests() {
  console.log('🚀 Running Edge Case Tests for Loan Calculator\n');
  console.log('='.repeat(80));

  let passed = 0;
  let failed = 0;
  let errored = 0;

  for (const testCase of testCases) {
    console.log(`\n${testCase.name}`);
    console.log('-'.repeat(80));

    try {
      const result = await generateAmortizationSchedule(testCase.input);

      if (result.error) {
        console.log(`❌ Validation Error: ${result.error}`);
        if (testCase.expectedIssue?.includes('fail validation')) {
          console.log(`✅ Expected failure - validation working correctly`);
          passed++;
        } else {
          console.log(`⚠️  Unexpected validation failure`);
          errored++;
        }
      } else if (result.data) {
        const { monthlyPayment, totalInterest, totalPayment, schedule } = result.data;

        console.log(`Monthly Payment: $${monthlyPayment.toFixed(2)}`);
        console.log(`Total Interest: $${totalInterest.toFixed(2)}`);
        console.log(`Total Payment: $${totalPayment.toFixed(2)}`);
        console.log(`Schedule Length: ${schedule.length} months`);

        // Check final balance
        const finalBalance = schedule[schedule.length - 1]?.balance || 0;
        console.log(`Final Balance: $${finalBalance.toFixed(10)}`);

        // Check for NaN or Infinity
        if (isNaN(monthlyPayment) || !isFinite(monthlyPayment)) {
          console.log(`❌ FAILED: Invalid monthly payment (NaN or Infinity)`);
          failed++;
        } else if (Math.abs(finalBalance) > 0.01) {
          console.log(`⚠️  WARNING: Final balance not close to zero ($${finalBalance.toFixed(2)})`);
          passed++;
        } else {
          console.log(`✅ PASSED`);
          passed++;
        }

        // Show first and last payment for inspection
        if (schedule.length > 0) {
          console.log(`\nFirst Payment:`);
          console.log(`  Month ${schedule[0].month}: Payment=$${schedule[0].payment.toFixed(2)}, Principal=$${schedule[0].principal.toFixed(2)}, Interest=$${schedule[0].interest.toFixed(2)}, Balance=$${schedule[0].balance.toFixed(2)}`);

          if (schedule.length > 1) {
            const last = schedule[schedule.length - 1];
            console.log(`Last Payment:`);
            console.log(`  Month ${last.month}: Payment=$${last.payment.toFixed(2)}, Principal=$${last.principal.toFixed(2)}, Interest=$${last.interest.toFixed(2)}, Balance=$${last.balance.toFixed(2)}`);
          }
        }

        if (testCase.expectedIssue) {
          console.log(`\n📝 Note: ${testCase.expectedIssue}`);
        }
      }
    } catch (error) {
      console.log(`❌ EXCEPTION: ${error instanceof Error ? error.message : String(error)}`);
      errored++;
    }
  }

  console.log('\n' + '='.repeat(80));
  console.log('\n📊 Test Summary:');
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`⚠️  Errors: ${errored}`);
  console.log(`📝 Total: ${testCases.length}`);
}

runTests().catch(console.error);
