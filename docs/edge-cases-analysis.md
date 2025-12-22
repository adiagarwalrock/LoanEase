# Loan Calculator - Edge Cases and Outliers Analysis

## 🔴 Critical Edge Cases

### 1. **Zero Interest Rate (0%)**
**Status:** ✅ HANDLED
```typescript
// Line 28-30 in calculator.ts
if (monthlyRate === 0) {
  monthlyPayment = principal / months;
}
```
**Behavior:** Correctly avoids division by zero and calculates equal monthly payments.

---

### 2. **Floating-Point Precision Issues**
**Status:** ⚠️ POTENTIAL ISSUE

**Problem:** Final balance may not be exactly $0.00 due to rounding errors.

**Example:**
```
Loan: $10,000 @ 5% for 3 years
Month 36: Balance might be $0.0000001 or -$0.0000001
```

**Current Mitigation:**
```typescript
// Line 49, 72: Prevents negative display
balance: balance > 0 ? balance : 0
```

**Recommendation:** Add rounding to 2 decimal places:
```typescript
balance: Math.max(0, Math.round(balance * 100) / 100)
```

---

### 3. **Very Large Loan Terms**
**Status:** ⚠️ POTENTIAL OVERFLOW

**Problem:** `Math.pow(1 + monthlyRate, months)` can overflow for very long terms.

**Scenarios:**
- 50-year loan (600 months) at 10% interest
- `(1.00833)^600 ≈ 181.27` - Still safe
- 100-year loan (1200 months) at 15% interest
- `(1.0125)^1200 ≈ 1,081,371` - Potential overflow risk

**Current Protection:**
```typescript
// Line 79-81
if (isNaN(monthlyPayment) || !isFinite(monthlyPayment)) {
  return { error: 'Could not calculate monthly payment...' }
}
```

**Status:** ✅ Has basic protection, but no user-friendly term limits

---

### 4. **Very High Interest Rates**
**Status:** ⚠️ MATHEMATICALLY VALID BUT UNREALISTIC

**Scenarios:**
- 1000% annual interest (83.33% monthly)
- 999% annual interest

**Example Calculation:**
```
$10,000 @ 1000% for 1 year
Monthly Rate = 8.333
EMI = $10,000 × [8.333 × (9.333)^12] / [(9.333)^12 - 1]
EMI ≈ $139,000+ per month
```

**Current Validation:** None - accepts any positive number

**Recommendation:** Add reasonable upper limit (e.g., 50% annually)

---

### 5. **Very Small Principal Amounts**
**Status:** ⚠️ POTENTIAL PRECISION LOSS

**Scenarios:**
- $0.01 loan over 12 months
- $1.00 loan over 360 months

**Problem:** Monthly payments may round to $0.00

**Example:**
```
Principal: $1
Term: 30 years (360 months)
Rate: 5%
Monthly Payment: ~$0.0054 → Displays as $0.00
```

**Recommendation:** Add minimum principal validation (e.g., $100)

---

### 6. **Start Date in the Past**
**Status:** ✅ HANDLED CORRECTLY

```typescript
// Line 51, 74
paid: paymentDate < today
```

**Behavior:** Correctly marks past payments as "paid" - intentional feature for loan tracking.

---

### 7. **Month-End Date Arithmetic**
**Status:** ✅ HANDLED BY date-fns

**Scenarios:**
- Start date: January 31
- Month 2: Should be February 28/29
- Month 3: Should be March 31

**Library Used:** `date-fns` `addMonths()` handles this correctly

---

## 🟡 Moderate Edge Cases

### 8. **Simple Interest with Very Short Terms**
**Status:** ✅ MATHEMATICALLY CORRECT

**Example:**
```
$10,000 @ 12% for 1 month
Total Interest = $10,000 × 0.12 × (1/12) = $100
Monthly Payment = $10,100 / 1 = $10,100
```

Works correctly, though interest calculation differs from compound.

---

### 9. **Extremely Large Principal**
**Status:** ⚠️ NO UPPER LIMIT

**Scenarios:**
- $999,999,999,999 (JavaScript number safe range)
- $1,000,000,000,000,000 (exceeds precision)

**JavaScript Number Limits:**
- Safe integer: ±9,007,199,254,740,991
- Beyond this: precision loss

**Current Validation:** None

**Recommendation:** Add maximum principal (e.g., $100,000,000)

---

### 10. **Negative Values via Form Manipulation**
**Status:** ✅ PROTECTED BY ZOD

```typescript
// types.ts
principal: z.coerce.number().positive()
interestRate: z.coerce.number().positive()
loanTerm: z.coerce.number().int().positive()
```

Frontend validation + backend validation prevents negative values.

---

### 11. **Non-Integer Loan Terms**
**Status:** ✅ PROTECTED

```typescript
loanTerm: z.coerce.number().int().positive()
```

Zod ensures only integers are accepted.

---

### 12. **Decimal/Fractional Values**
**Status:** ✅ ACCEPTED (VALID)

**Scenarios:**
- Principal: $10,250.75 ✅
- Interest Rate: 5.375% ✅
- Loan Term: 5.5 years ❌ (blocked by .int())

All handled appropriately.

---

## 🟢 Minor Edge Cases

### 13. **Total Interest Calculation Accuracy**
**Status:** ⚠️ ROUNDING DIFFERENCE

**Issue:** For compound interest:
```typescript
// Line 54-55
totalPayment = monthlyPayment * months;
totalInterest = totalInterestPaid;
```

vs.

```typescript
totalPayment = sum of actual payments (might differ by cents due to rounding)
```

**Impact:** Difference of $0.01-$0.10 for typical loans

---

### 14. **Balance Precision in Final Payment**
**Status:** ⚠️ MINOR ROUNDING ERROR

**Problem:** Last payment might have $0.01-$0.02 balance remaining

**Example:**
```
Month 359: Balance = $716.43
Month 360:
  Interest = $716.43 × 0.005 = $3.58
  Principal = $716.43 - $3.58 = $712.85
  Final Balance = $0.00 (or $0.01 due to rounding)
```

**Current Mitigation:** `balance > 0 ? balance : 0`

---

## 📊 Summary Table

| Edge Case | Severity | Status | Recommendation |
|-----------|----------|--------|----------------|
| Zero interest | Critical | ✅ Handled | None |
| Floating-point precision | Medium | ⚠️ Partial | Add rounding |
| Very large terms (>50 years) | Medium | ⚠️ Protected | Add validation limit |
| Very high interest (>100%) | Medium | ⚠️ No limit | Add max rate (50%) |
| Very small principal (<$100) | Low | ⚠️ No limit | Add min principal |
| Start date in past | Low | ✅ Feature | None |
| Month-end dates | Low | ✅ Handled | None |
| Extremely large principal | Medium | ⚠️ No limit | Add max ($100M) |
| Negative values | Critical | ✅ Protected | None |
| Non-integer terms | Medium | ✅ Protected | None |
| Final balance precision | Low | ⚠️ Minor | Add final rounding |

---

## 🎯 Recommended Validations to Add

### Update `LoanSchema` in `types.ts`:

```typescript
export const LoanSchema = z.object({
  principal: z.coerce.number()
    .positive({ message: 'Principal must be a positive number.' })
    .min(100, { message: 'Principal must be at least $100.' })
    .max(100000000, { message: 'Principal cannot exceed $100,000,000.' }),

  interestRate: z.coerce.number()
    .positive({ message: 'Interest rate must be a positive number.' })
    .max(50, { message: 'Interest rate cannot exceed 50%.' }),

  loanTerm: z.coerce.number()
    .int()
    .positive({ message: 'Loan term must be a positive number of years.' })
    .max(50, { message: 'Loan term cannot exceed 50 years.' }),

  interestType: z.enum(['compound', 'simple']),
  startDate: z.date(),
});
```

### Add Precision Handling in `calculator.ts`:

```typescript
// Round to 2 decimal places
const round = (num: number) => Math.round(num * 100) / 100;

// In the schedule loop:
balance: round(Math.max(0, balance))
payment: round(monthlyPayment)
principal: round(principalPaid)
interest: round(interestPaid)
```

---

## 🧪 Test Cases to Verify

1. ✅ Zero interest rate (0%)
2. ⚠️ Very high interest (49.99%)
3. ⚠️ Very long term (50 years)
4. ⚠️ Very small principal ($100)
5. ⚠️ Very large principal ($99,999,999)
6. ✅ Start date 1 year in the past
7. ✅ Start date on month-end (Jan 31)
8. ⚠️ 1-month loan
9. ⚠️ Compound vs Simple with same parameters
10. ⚠️ Final payment balance check

