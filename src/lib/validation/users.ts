import { z } from 'zod'

export const UpdateUserSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name must be less than 100 characters').optional(),
  role: z.enum(['ADMIN', 'RESIDENT'], {
    errorMap: () => ({ message: 'Role must be either ADMIN or RESIDENT' })
  }).optional(),
  unitId: z.string().optional(),
  isActive: z.boolean().optional(),
})

export const UserFiltersSchema = z.object({
  page: z.coerce.number().int().min(1, 'Page must be a positive integer').default(1),
  pageSize: z.coerce.number().int().min(1, 'Page size must be a positive integer').max(100, 'Page size cannot exceed 100').default(20),
  communityId: z.string().optional(),
  role: z.enum(['SUPERADMIN', 'ADMIN', 'RESIDENT']).optional(),
  isActive: z.enum(['true', 'false']).transform(val => val === 'true').optional(),
  unitId: z.string().optional(),
  search: z.string().optional(),
})

export const UpdateProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name must be less than 100 characters').optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character')
    .optional(),
}).refine(
  (data) => {
    if (data.newPassword && !data.currentPassword) {
      return false
    }
    return true
  },
  {
    message: "Current password is required when setting a new password",
    path: ["currentPassword"]
  }
)

export type UpdateUserInput = z.infer<typeof UpdateUserSchema>
export type UserFiltersInput = z.infer<typeof UserFiltersSchema>
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>