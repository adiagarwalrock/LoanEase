
import { addMonths, getDaysInMonth, setDate, subDays } from 'date-fns';
import { LoanSchema, type LoanFormValues, type AmortizationResult, type ActionResult } from '@/lib/types';

export async function generateAmortizationSchedule(formData: LoanFormValues): Promise<ActionResult> {
  const validatedFields = LoanSchema.safeParse(formData);

  if (!validatedFields.success) {
    const firstError = Object.values(validatedFields.error.flatten().fieldErrors)[0]?.[0];
    return { error: firstError || 'Invalid input. Please check the form fields.' };
  }

  const {
    principal,
    interestRate,
    loanTerm,
    interestType,
    startDate,
    dueDayOfMonth,
    reminderDaysBefore,
    extraPaymentMonthly,
    extraPaymentOneTime,
    extraPaymentOneTimeMonth,
  } = validatedFields.data;

  const annualRate = interestRate / 100;
  const months = loanTerm * 12;
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Normalize today's date

  let schedule: AmortizationResult['schedule'] = [];
  let monthlyPayment: number;
  let totalInterest: number;
  let totalPayment: number;
  let payoffDate: Date;
  let interestSaved: number;

  const getPaymentDate = (baseDate: Date, monthIndex: number) => {
    const target = addMonths(baseDate, monthIndex);
    const maxDay = getDaysInMonth(target);
    const dueDay = Math.min(dueDayOfMonth, maxDay);
    return setDate(target, dueDay);
  };

  try {
    if (interestType === 'compound') {
      const monthlyRate = annualRate / 12;
      const baseMonthlyPayment = monthlyRate === 0
        ? principal / months
        : principal * (monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);

      monthlyPayment = baseMonthlyPayment;
      const baseTotalInterest = monthlyRate === 0 ? 0 : baseMonthlyPayment * months - principal;

      let balance = principal;
      let totalInterestPaid = 0;

      for (let i = 1; i <= months && balance > 0; i++) {
        const baseDate = startDate ?? today;
        const paymentDate = getPaymentDate(baseDate, i);
        const reminderDate = reminderDaysBefore > 0 ? subDays(paymentDate, reminderDaysBefore) : undefined;
        const interestPaid = balance * monthlyRate;
        const principalPaidBase = baseMonthlyPayment - interestPaid;
        const oneTimeExtra = extraPaymentOneTime > 0 && i === extraPaymentOneTimeMonth ? extraPaymentOneTime : 0;
        const extraPayment = extraPaymentMonthly + oneTimeExtra;
        let totalPrincipalPaid = principalPaidBase + extraPayment;

        if (totalPrincipalPaid > balance) {
          totalPrincipalPaid = balance;
        }

        balance -= totalPrincipalPaid;
        totalInterestPaid += interestPaid;

        schedule.push({
          month: i,
          payment: interestPaid + totalPrincipalPaid,
          principal: totalPrincipalPaid,
          interest: interestPaid,
          balance: balance > 0 ? balance : 0,
          paymentDate: paymentDate,
          reminderDate,
          paid: paymentDate < today,
        });
      }

      totalPayment = schedule.reduce((sum, entry) => sum + entry.payment, 0);
      totalInterest = totalInterestPaid;
      payoffDate = schedule.length ? schedule[schedule.length - 1].paymentDate : (startDate ?? today);
      interestSaved = Math.max(0, baseTotalInterest - totalInterestPaid);
    } else { // Simple interest
      const baseTotalInterest = principal * annualRate * loanTerm;
      const baseTotalPayment = principal + baseTotalInterest;
      const baseMonthlyPayment = baseTotalPayment / months;
      const monthlyInterest = baseTotalInterest / months;

      monthlyPayment = baseMonthlyPayment;

      let balance = principal;
      let totalInterestPaid = 0;

      for (let i = 1; i <= months && balance > 0; i++) {
        const baseDate = startDate ?? today;
        const paymentDate = getPaymentDate(baseDate, i);
        const reminderDate = reminderDaysBefore > 0 ? subDays(paymentDate, reminderDaysBefore) : undefined;
        const interestPaid = monthlyInterest;
        const principalPaidBase = baseMonthlyPayment - interestPaid;
        const oneTimeExtra = extraPaymentOneTime > 0 && i === extraPaymentOneTimeMonth ? extraPaymentOneTime : 0;
        const extraPayment = extraPaymentMonthly + oneTimeExtra;
        let totalPrincipalPaid = principalPaidBase + extraPayment;

        if (totalPrincipalPaid > balance) {
          totalPrincipalPaid = balance;
        }

        balance -= totalPrincipalPaid;
        totalInterestPaid += interestPaid;

        schedule.push({
          month: i,
          payment: interestPaid + totalPrincipalPaid,
          principal: totalPrincipalPaid,
          interest: interestPaid,
          balance: balance > 0 ? balance : 0,
          paymentDate: paymentDate,
          reminderDate,
          paid: paymentDate < today,
        });
      }

      totalPayment = schedule.reduce((sum, entry) => sum + entry.payment, 0);
      totalInterest = totalInterestPaid;
      payoffDate = schedule.length ? schedule[schedule.length - 1].paymentDate : (startDate ?? today);
      interestSaved = Math.max(0, baseTotalInterest - totalInterestPaid);
    }

    if (isNaN(monthlyPayment) || !isFinite(monthlyPayment)) {
      return { error: 'Could not calculate monthly payment. Check your inputs.'}
    }

    return {
      data: {
        schedule,
        monthlyPayment,
        totalInterest,
        totalPayment,
        payoffDate,
        interestSaved,
      },
    };
  } catch (e) {
    return { error: 'An unexpected error occurred during calculation.' };
  }
}
