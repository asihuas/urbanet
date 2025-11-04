import { z } from 'zod'

export const CreateAnnouncementSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(200, 'Title must be less than 200 characters'),
  body: z
    .string()
    .min(1, 'Body is required')
    .max(5000, 'Body must be less than 5000 characters'),
  communityId: z.string().min(1, 'Community ID is required'),
  audienceType: z.enum(['COMMUNITY', 'TOWER', 'UNIT'], {
    errorMap: () => ({ message: 'Audience type must be COMMUNITY, TOWER, or UNIT' })
  }).default('COMMUNITY'),
  audienceRef: z.string().optional(),
})

export const UpdateAnnouncementSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(200, 'Title must be less than 200 characters')
    .optional(),
  body: z
    .string()
    .min(1, 'Body is required')
    .max(5000, 'Body must be less than 5000 characters')
    .optional(),
  audienceType: z.enum(['COMMUNITY', 'TOWER', 'UNIT']).optional(),
  audienceRef: z.string().optional(),
})

export const AnnouncementFiltersSchema = z.object({
  page: z.coerce.number().int().min(1, 'Page must be a positive integer').default(1),
  pageSize: z.coerce.number().int().min(1, 'Page size must be a positive integer').max(100, 'Page size cannot exceed 100').default(20),
  communityId: z.string().optional(),
  audienceType: z.enum(['COMMUNITY', 'TOWER', 'UNIT']).optional(),
  search: z.string().optional(),
  dateFrom: z.string().datetime('Invalid date format').optional(),
  dateTo: z.string().datetime('Invalid date format').optional(),
})

export type CreateAnnouncementInput = z.infer<typeof CreateAnnouncementSchema>
export type UpdateAnnouncementInput = z.infer<typeof UpdateAnnouncementSchema>
export type AnnouncementFiltersInput = z.infer<typeof AnnouncementFiltersSchema>