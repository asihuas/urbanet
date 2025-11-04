import { z } from 'zod'

export const CreatePaymentSchema = z.object({
  chargeId: z.string().min(1, 'Charge ID is required'),
  amount: z.number().positive('Amount must be positive').max(999999.99, 'Amount is too large'),
  method: z.enum(['TRANSFER', 'CASH', 'CHECK', 'OTHER'], {
    errorMap: () => ({ message: 'Method must be TRANSFER, CASH, CHECK, or OTHER' })
  }),
  receiptUrl: z.string().url('Invalid receipt URL').optional(),
})

export const UpdatePaymentSchema = z.object({
  amount: z.number().positive('Amount must be positive').max(999999.99, 'Amount is too large').optional(),
  method: z.enum(['TRANSFER', 'CASH', 'CHECK', 'OTHER']).optional(),
  receiptUrl: z.string().url('Invalid receipt URL').optional(),
})

export const PaymentFiltersSchema = z.object({
  page: z.coerce.number().int().min(1, 'Page must be a positive integer').default(1),
  pageSize: z.coerce.number().int().min(1, 'Page size must be a positive integer').max(100, 'Page size cannot exceed 100').default(20),
  chargeId: z.string().optional(),
  method: z.enum(['TRANSFER', 'CASH', 'CHECK', 'OTHER']).optional(),
  dateFrom: z.string().datetime('Invalid date format').optional(),
  dateTo: z.string().datetime('Invalid date format').optional(),
})

export type CreatePaymentInput = z.infer<typeof CreatePaymentSchema>
export type UpdatePaymentInput = z.infer<typeof UpdatePaymentSchema>
export type PaymentFiltersInput = z.infer<typeof PaymentFiltersSchema>