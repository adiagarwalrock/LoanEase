import { z } from 'zod';

export const LoanSchema = z.object({
  principal: z.coerce.number().positive({ message: 'Principal must be a positive number.' }),
  interestRate: z.coerce.number().min(0, { message: 'Interest rate must be 0 or greater.' }),
  loanTerm: z.coerce.number().int().positive({ message: 'Loan term must be a positive number of years.' }),
  interestType: z.enum(['compound', 'simple']),
  startDate: z.date(),
  dueDayOfMonth: z.coerce.number().int().min(1, { message: 'Due day must be between 1 and 28.' }).max(28, { message: 'Due day must be between 1 and 28.' }).default(1),
  reminderDaysBefore: z.coerce.number().int().min(0, { message: 'Reminder days must be 0 or greater.' }).max(30, { message: 'Reminder days must be 30 or less.' }).default(0),
  extraPaymentMonthly: z.coerce.number().min(0, { message: 'Extra payment must be 0 or greater.' }).default(0),
  extraPaymentOneTime: z.coerce.number().min(0, { message: 'One-time extra payment must be 0 or greater.' }).default(0),
  extraPaymentOneTimeMonth: z.coerce.number().int().min(1, { message: 'One-time payment month must be 1 or greater.' }).default(1),
});

export type LoanFormValues = z.infer<typeof LoanSchema>;

export interface AmortizationEntry {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
  paymentDate: Date;
  reminderDate?: Date;
  paid: boolean;
}

export interface AmortizationResult {
  schedule: AmortizationEntry[];
  monthlyPayment: number;
  totalInterest: number;
  totalPayment: number;
  payoffDate: Date;
  interestSaved: number;
}

export interface ActionResult {
  data?: AmortizationResult;
  error?: string;
}
