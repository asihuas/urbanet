import { z } from 'zod'

export const RegisterSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name must be less than 100 characters'),
  invitationId: z.string().min(1, 'Invitation ID is required'),
})

export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const CreateInvitationSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['ADMIN', 'RESIDENT'], {
    errorMap: () => ({ message: 'Role must be either ADMIN or RESIDENT' })
  }),
  communityId: z.string().min(1, 'Community ID is required'),
  unitId: z.string().optional(),
  expiresAt: z.string().datetime('Invalid expiration date'),
})

export const UpdateInvitationSchema = z.object({
  email: z.string().email('Invalid email address').optional(),
  role: z.enum(['ADMIN', 'RESIDENT']).optional(),
  unitId: z.string().optional(),
  expiresAt: z.string().datetime('Invalid expiration date').optional(),
})

export type RegisterInput = z.infer<typeof RegisterSchema>
export type LoginInput = z.infer<typeof LoginSchema>
export type CreateInvitationInput = z.infer<typeof CreateInvitationSchema>
export type UpdateInvitationInput = z.infer<typeof UpdateInvitationSchema>