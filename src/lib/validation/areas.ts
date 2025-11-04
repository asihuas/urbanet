import { z } from 'zod'

export const CreateAreaSchema = z.object({
  name: z
    .string()
    .min(1, 'Area name is required')
    .max(100, 'Area name must be less than 100 characters'),
  communityId: z.string().min(1, 'Community ID is required'),
  rules: z.string().max(2000, 'Rules must be less than 2000 characters').optional(),
  bufferMins: z.coerce.number().int().min(0, 'Buffer time must be a positive integer').default(30),
  weeklyHourCap: z.coerce.number().int().min(1, 'Weekly hour cap must be at least 1 hour').max(168, 'Weekly hour cap cannot exceed 168 hours').default(4),
  minAdvanceHours: z.coerce.number().int().min(0, 'Minimum advance hours must be a positive integer').default(24),
  maxAdvanceDays: z.coerce.number().int().min(1, 'Maximum advance days must be at least 1 day').max(365, 'Maximum advance days cannot exceed 365 days').default(60),
  allowedWeekdays: z.array(z.coerce.number().int().min(0).max(6)).default([]), // 0 = Sunday, 6 = Saturday
})

export const UpdateAreaSchema = z.object({
  name: z
    .string()
    .min(1, 'Area name is required')
    .max(100, 'Area name must be less than 100 characters')
    .optional(),
  rules: z.string().max(2000, 'Rules must be less than 2000 characters').optional(),
  bufferMins: z.coerce.number().int().min(0, 'Buffer time must be a positive integer').optional(),
  weeklyHourCap: z.coerce.number().int().min(1, 'Weekly hour cap must be at least 1 hour').max(168, 'Weekly hour cap cannot exceed 168 hours').optional(),
  minAdvanceHours: z.coerce.number().int().min(0, 'Minimum advance hours must be a positive integer').optional(),
  maxAdvanceDays: z.coerce.number().int().min(1, 'Maximum advance days must be at least 1 day').max(365, 'Maximum advance days cannot exceed 365 days').optional(),
  allowedWeekdays: z.array(z.coerce.number().int().min(0).max(6)).optional(),
})

export const AreaFiltersSchema = z.object({
  page: z.coerce.number().int().min(1, 'Page must be a positive integer').default(1),
  pageSize: z.coerce.number().int().min(1, 'Page size must be a positive integer').max(100, 'Page size cannot exceed 100').default(20),
  communityId: z.string().optional(),
  name: z.string().optional(),
})

export type CreateAreaInput = z.infer<typeof CreateAreaSchema>
export type UpdateAreaInput = z.infer<typeof UpdateAreaSchema>
export type AreaFiltersInput = z.infer<typeof AreaFiltersSchema>