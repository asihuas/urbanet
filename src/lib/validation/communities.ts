import { z } from 'zod'

export const CreateCommunitySchema = z.object({
  name: z
    .string()
    .min(2, 'Community name must be at least 2 characters')
    .max(100, 'Community name must be less than 100 characters'),
  rules: z.string().max(2000, 'Rules must be less than 2000 characters').optional(),
})

export const UpdateCommunitySchema = z.object({
  name: z
    .string()
    .min(2, 'Community name must be at least 2 characters')
    .max(100, 'Community name must be less than 100 characters')
    .optional(),
  rules: z.string().max(2000, 'Rules must be less than 2000 characters').optional(),
})

export type CreateCommunityInput = z.infer<typeof CreateCommunitySchema>
export type UpdateCommunityInput = z.infer<typeof UpdateCommunitySchema>