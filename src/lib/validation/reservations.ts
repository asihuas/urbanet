import { z } from 'zod'

export const CreateReservationSchema = z.object({
  areaId: z.string().min(1, 'Area ID is required'),
  startAt: z.string().datetime('Invalid start time'),
  endAt: z.string().datetime('Invalid end time'),
  notes: z.string().max(500, 'Notes must be less than 500 characters').optional(),
}).refine(
  (data) => new Date(data.startAt) < new Date(data.endAt),
  {
    message: "End time must be after start time",
    path: ["endAt"]
  }
).refine(
  (data) => new Date(data.startAt) > new Date(),
  {
    message: "Start time must be in the future",
    path: ["startAt"]
  }
)

export const UpdateReservationSchema = z.object({
  startAt: z.string().datetime('Invalid start time').optional(),
  endAt: z.string().datetime('Invalid end time').optional(),
  notes: z.string().max(500, 'Notes must be less than 500 characters').optional(),
  status: z.enum(['PENDING', 'APPROVED', 'CANCELLED']).optional(),
}).refine(
  (data) => {
    if (data.startAt && data.endAt) {
      return new Date(data.startAt) < new Date(data.endAt)
    }
    return true
  },
  {
    message: "End time must be after start time",
    path: ["endAt"]
  }
).refine(
  (data) => {
    if (data.startAt) {
      return new Date(data.startAt) > new Date()
    }
    return true
  },
  {
    message: "Start time must be in the future",
    path: ["startAt"]
  }
)

export const ReservationFiltersSchema = z.object({
  page: z.coerce.number().int().min(1, 'Page must be a positive integer').default(1),
  pageSize: z.coerce.number().int().min(1, 'Page size must be a positive integer').max(100, 'Page size cannot exceed 100').default(20),
  areaId: z.string().optional(),
  userId: z.string().optional(),
  status: z.enum(['PENDING', 'APPROVED', 'CANCELLED']).optional(),
  mine: z.enum(['true', 'false']).transform(val => val === 'true').optional(),
  dateFrom: z.string().datetime('Invalid date format').optional(),
  dateTo: z.string().datetime('Invalid date format').optional(),
})

export const ApproveReservationSchema = z.object({
  status: z.enum(['APPROVED', 'CANCELLED']),
  notes: z.string().max(500, 'Notes must be less than 500 characters').optional(),
})

export type CreateReservationInput = z.infer<typeof CreateReservationSchema>
export type UpdateReservationInput = z.infer<typeof UpdateReservationSchema>
export type ReservationFiltersInput = z.infer<typeof ReservationFiltersSchema>
export type ApproveReservationInput = z.infer<typeof ApproveReservationSchema>