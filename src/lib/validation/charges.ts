import { z } from 'zod'

export const CreateChargeSchema = z.object({
  unitId: z.string().min(1, 'Unit ID is required'),
  concept: z
    .string()
    .min(1, 'Concept is required')
    .max(200, 'Concept must be less than 200 characters'),
  amount: z.number().positive('Amount must be positive').max(999999.99, 'Amount is too large'),
  dueDate: z.string().datetime('Invalid due date'),
})

export const BulkChargeSchema = z.object({
  communityId: z.string().optional(),
  unitIds: z.array(z.string()).optional(),
  charge: z.object({
    concept: z
      .string()
      .min(1, 'Concept is required')
      .max(200, 'Concept must be less than 200 characters'),
    amount: z.number().positive('Amount must be positive').max(999999.99, 'Amount is too large'),
    dueDate: z.string().datetime('Invalid due date'),
  }),
}).refine(
  (data) => data.communityId || (data.unitIds && data.unitIds.length > 0),
  {
    message: "Either communityId or unitIds must be provided",
    path: ["communityId"]
  }
)

export const UpdateChargeSchema = z.object({
  concept: z
    .string()
    .min(1, 'Concept is required')
    .max(200, 'Concept must be less than 200 characters')
    .optional(),
  amount: z.number().positive('Amount must be positive').max(999999.99, 'Amount is too large').optional(),
  dueDate: z.string().datetime('Invalid due date').optional(),
  status: z.enum(['PENDING', 'PAID', 'OVERDUE']).optional(),
})

export const ChargeFiltersSchema = z.object({
  page: z.coerce.number().int().min(1, 'Page must be a positive integer').default(1),
  pageSize: z.coerce.number().int().min(1, 'Page size must be a positive integer').max(100, 'Page size cannot exceed 100').default(20),
  unitId: z.string().optional(),
  communityId: z.string().optional(),
  status: z.enum(['PENDING', 'PAID', 'OVERDUE']).optional(),
  dateFrom: z.string().datetime('Invalid date format').optional(),
  dateTo: z.string().datetime('Invalid date format').optional(),
  search: z.string().optional(),
})

export type CreateChargeInput = z.infer<typeof CreateChargeSchema>
export type BulkChargeInput = z.infer<typeof BulkChargeSchema>
export type UpdateChargeInput = z.infer<typeof UpdateChargeSchema>
export type ChargeFiltersInput = z.infer<typeof ChargeFiltersSchema>