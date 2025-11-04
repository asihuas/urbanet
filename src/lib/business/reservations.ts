import { prisma } from '../prisma'
import { addMinutes, addHours, addDays, startOfWeek, endOfWeek, isAfter, isBefore, differenceInHours } from 'date-fns'

export interface ReservationConflict {
  conflict: string
  details?: any
}

export async function checkOverlap(
  areaId: string,
  startAt: Date,
  endAt: Date,
  excludeReservationId?: string
): Promise<ReservationConflict | null> {
  const conflictingReservation = await prisma.reservation.findFirst({
    where: {
      areaId,
      status: { in: ['PENDING', 'APPROVED'] },
      id: excludeReservationId ? { not: excludeReservationId } : undefined,
      OR: [
        {
          AND: [
            { startAt: { lt: endAt } },
            { endAt: { gt: startAt } }
          ]
        }
      ]
    }
  })

  if (conflictingReservation) {
    return {
      conflict: 'OVERLAP',
      details: {
        conflictingReservationId: conflictingReservation.id,
        conflictingStart: conflictingReservation.startAt,
        conflictingEnd: conflictingReservation.endAt
      }
    }
  }

  return null
}

export async function checkWeeklyLimit(
  userId: string,
  unitId: string,
  startAt: Date,
  endAt: Date,
  weeklyHourCap: number
): Promise<ReservationConflict | null> {
  const weekStart = startOfWeek(startAt, { weekStartsOn: 1 }) // Monday
  const weekEnd = endOfWeek(startAt, { weekStartsOn: 1 })

  const existingReservations = await prisma.reservation.findMany({
    where: {
      userId,
      area: {
        community: {
          units: {
            some: { id: unitId }
          }
        }
      },
      status: { in: ['PENDING', 'APPROVED'] },
      startAt: { gte: weekStart },
      endAt: { lte: weekEnd }
    }
  })

  let totalHours = 0
  for (const reservation of existingReservations) {
    totalHours += differenceInHours(reservation.endAt, reservation.startAt)
  }

  totalHours += differenceInHours(endAt, startAt)

  if (totalHours > weeklyHourCap) {
    return {
      conflict: 'WEEKLY_LIMIT_EXCEEDED',
      details: {
        currentHours: totalHours,
        maxHours: weeklyHourCap,
        weekStart,
        weekEnd
      }
    }
  }

  return null
}

export async function checkAdvanceRules(
  startAt: Date,
  endAt: Date,
  minAdvanceHours: number,
  maxAdvanceDays: number,
  allowedWeekdays: number[] = []
): Promise<ReservationConflict | null> {
  const now = new Date()

  // Check minimum advance
  const hoursInAdvance = differenceInHours(startAt, now)
  if (hoursInAdvance < minAdvanceHours) {
    return {
      conflict: 'NOT_ENOUGH_ADVANCE',
      details: {
        requiredHours: minAdvanceHours,
        currentHours: hoursInAdvance
      }
    }
  }

  // Check maximum advance
  const daysInAdvance = differenceInHours(startAt, now) / 24
  if (daysInAdvance > maxAdvanceDays) {
    return {
      conflict: 'TOO_FAR_IN_ADVANCE',
      details: {
        maxDays: maxAdvanceDays,
        currentDays: daysInAdvance
      }
    }
  }

  // Check allowed weekdays
  if (allowedWeekdays.length > 0) {
    const dayOfWeek = startAt.getDay() // 0 = Sunday, 6 = Saturday
    if (!allowedWeekdays.includes(dayOfWeek)) {
      return {
        conflict: 'DAY_NOT_ALLOWED',
        details: {
          dayOfWeek,
          allowedDays: allowedWeekdays
        }
      }
    }
  }

  return null
}

export async function checkBufferTime(
  areaId: string,
  startAt: Date,
  endAt: Date,
  bufferMins: number
): Promise<ReservationConflict | null> {
  if (bufferMins <= 0) return null

  const bufferStart = addMinutes(startAt, -bufferMins)
  const bufferEnd = addMinutes(endAt, bufferMins)

  const nearbyReservation = await prisma.reservation.findFirst({
    where: {
      areaId,
      status: { in: ['PENDING', 'APPROVED'] },
      OR: [
        {
          AND: [
            { startAt: { lt: bufferEnd } },
            { endAt: { gt: bufferStart } }
          ]
        }
      ]
    }
  })

  if (nearbyReservation) {
    return {
      conflict: 'BUFFER_TIME_VIOLATION',
      details: {
        bufferMinutes: bufferMins,
        conflictingReservationId: nearbyReservation.id
      }
    }
  }

  return null
}

export async function checkDebtBlocking(
  unitId: string
): Promise<ReservationConflict | null> {
  const overdueCharges = await prisma.charge.count({
    where: {
      unitId,
      status: 'OVERDUE',
      dueDate: { lt: new Date() }
    }
  })

  if (overdueCharges > 0) {
    return {
      conflict: 'DEBT_BLOCKED',
      details: {
        overdueChargesCount: overdueCharges
      }
    }
  }

  return null
}

export async function validateReservation(
  userId: string,
  areaId: string,
  startAt: Date,
  endAt: Date,
  excludeReservationId?: string
): Promise<ReservationConflict | null> {
  // Get user and area information
  const [user, area] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, include: { unit: true } }),
    prisma.area.findUnique({ where: { id: areaId } })
  ])

  if (!user || !area) {
    return { conflict: 'USER_OR_AREA_NOT_FOUND' }
  }

  if (!user.unitId) {
    return { conflict: 'USER_NOT_ASSIGNED_TO_UNIT' }
  }

  // Parse allowed weekdays from JSON string
  const allowedWeekdays = area.allowedWeekdays ? JSON.parse(area.allowedWeekdays) : []

  // Check all business rules
  const checks = await Promise.all([
    checkOverlap(areaId, startAt, endAt, excludeReservationId),
    checkWeeklyLimit(userId, user.unitId, startAt, endAt, area.weeklyHourCap),
    checkAdvanceRules(startAt, endAt, area.minAdvanceHours, area.maxAdvanceDays, allowedWeekdays),
    checkBufferTime(areaId, startAt, endAt, area.bufferMins),
    checkDebtBlocking(user.unitId)
  ])

  return checks.find(check => check !== null) || null
}

export async function getAvailableSlots(
  areaId: string,
  date: Date,
  slotDurationMinutes: number = 60
): Promise<{ start: Date; end: Date }[]> {
  const startOfDay = new Date(date)
  startOfDay.setHours(0, 0, 0, 0)

  const endOfDay = new Date(date)
  endOfDay.setHours(23, 59, 59, 999)

  // Get all existing reservations for the day
  const reservations = await prisma.reservation.findMany({
    where: {
      areaId,
      status: { in: ['PENDING', 'APPROVED'] },
      OR: [
        {
          AND: [
            { startAt: { lt: endOfDay } },
            { endAt: { gt: startOfDay } }
          ]
        }
      ]
    },
    orderBy: { startAt: 'asc' }
  })

  const slots: { start: Date; end: Date }[] = []
  let currentTime = startOfDay

  for (const reservation of reservations) {
    // Add slot before this reservation if there's a gap
    if (currentTime < reservation.startAt) {
      while (addMinutes(currentTime, slotDurationMinutes) <= reservation.startAt) {
        slots.push({
          start: new Date(currentTime),
          end: addMinutes(currentTime, slotDurationMinutes)
        })
        currentTime = addMinutes(currentTime, slotDurationMinutes)
      }
    }

    // Move current time past this reservation
    currentTime = reservation.endAt > currentTime ? reservation.endAt : currentTime
  }

  // Add remaining slots in the day
  while (addMinutes(currentTime, slotDurationMinutes) <= endOfDay) {
    slots.push({
      start: new Date(currentTime),
      end: addMinutes(currentTime, slotDurationMinutes)
    })
    currentTime = addMinutes(currentTime, slotDurationMinutes)
  }

  return slots
}