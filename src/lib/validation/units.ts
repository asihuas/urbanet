import { z } from 'zod'

export const CreateUnitSchema = z.object({
  code: z
    .string()
    .min(1, 'Unit code is required')
    .max(20, 'Unit code must be less than 20 characters')
    .regex(/^[A-Za-z0-9\-]+$/, 'Unit code can only contain letters, numbers, and hyphens'),
  communityId: z.string().min(1, 'Community ID is required'),
})

export const UpdateUnitSchema = z.object({
  code: z
    .string()
    .min(1, 'Unit code is required')
    .max(20, 'Unit code must be less than 20 characters')
    .regex(/^[A-Za-z0-9\-]+$/, 'Unit code can only contain letters, numbers, and hyphens')
    .optional(),
})

export const UnitFiltersSchema = z.object({
  page: z.coerce.number().int().min(1, 'Page must be a positive integer').default(1),
  pageSize: z.coerce.number().int().min(1, 'Page size must be a positive integer').max(100, 'Page size cannot exceed 100').default(20),
  communityId: z.string().optional(),
  code: z.string().optional(),
  hasResidents: z.enum(['true', 'false']).transform(val => val === 'true').optional(),
})

export type CreateUnitInput = z.infer<typeof CreateUnitSchema>
export type UpdateUnitInput = z.infer<typeof UpdateUnitSchema>
export type UnitFiltersInput = z.infer<typeof UnitFiltersSchema>