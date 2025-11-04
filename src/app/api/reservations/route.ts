import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromAuthHeader } from '@/lib/auth'
import { canManageReservations } from '@/lib/rbac'
import { validateReservation } from '@/lib/business/reservations'
import { CreateReservationSchema, ReservationFiltersSchema } from '@/lib/validation/reservations'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const user = await getUserFromAuthHeader(authHeader)

    if (!user) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Invalid or missing authentication token'
          }
        },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const filters = ReservationFiltersSchema.parse(Object.fromEntries(searchParams))

    const whereClause: any = {}

    // Apply role-based filtering
    if (user.role === 'SUPERADMIN') {
      // SuperAdmin can see all reservations
      if (filters.areaId) whereClause.areaId = filters.areaId
      if (filters.userId) whereClause.userId = filters.userId
    } else if (user.role === 'ADMIN') {
      // Admin can see all reservations from their community
      whereClause.area = {
        communityId: user.communityId
      }
      if (filters.areaId) whereClause.areaId = filters.areaId
      if (filters.userId) whereClause.userId = filters.userId
    } else {
      // Residents can only see their own reservations unless explicitly asking for theirs
      if (filters.mine) {
        whereClause.userId = user.id
      } else {
        whereClause.userId = user.id
      }
    }

    // Apply additional filters
    if (filters.status) {
      whereClause.status = filters.status
    }
    if (filters.dateFrom || filters.dateTo) {
      whereClause.startAt = {}
      if (filters.dateFrom) whereClause.startAt.gte = new Date(filters.dateFrom)
      if (filters.dateTo) whereClause.startAt.lte = new Date(filters.dateTo)
    }

    const skip = (filters.page - 1) * filters.pageSize

    const [reservations, totalCount] = await Promise.all([
      prisma.reservation.findMany({
        where: whereClause,
        include: {
          area: {
            include: { community: true }
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              unit: {
                select: { code: true }
              }
            }
          }
        },
        skip,
        take: filters.pageSize,
        orderBy: { startAt: 'asc' }
      }),
      prisma.reservation.count({ where: whereClause })
    ])

    return NextResponse.json(
      {
        ok: true,
        data: {
          reservations,
          pagination: {
            page: filters.page,
            pageSize: filters.pageSize,
            totalCount,
            totalPages: Math.ceil(totalCount / filters.pageSize)
          }
        }
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Get reservations error:', error)
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Internal server error'
        }
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const user = await getUserFromAuthHeader(authHeader)

    if (!user) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Invalid or missing authentication token'
          }
        },
        { status: 401 }
      )
    }

    // Only Residents can create reservations
    if (user.role !== 'RESIDENT') {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Only Residents can create reservations'
          }
        },
        { status: 403 }
      )
    }

    if (!user.unitId) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'NO_UNIT_ASSIGNED',
            message: 'You must be assigned to a unit to make reservations'
          }
        },
        { status: 400 }
      )
    }

    const body = await request.json()
    const validation = CreateReservationSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid input data',
            details: validation.error.errors
          }
        },
        { status: 400 }
      )
    }

    const { areaId, startAt, endAt, notes } = validation.data

    // Check if user can reserve this area (must be in their community)
    const area = await prisma.area.findUnique({
      where: { id: areaId },
      include: { community: true }
    })

    if (!area) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'AREA_NOT_FOUND',
            message: 'Area not found'
          }
        },
        { status: 404 }
      )
    }

    if (area.communityId !== user.communityId) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You can only reserve areas in your community'
          }
        },
        { status: 403 }
      )
    }

    // Validate business rules
    const conflict = await validateReservation(
      user.id,
      areaId,
      new Date(startAt),
      new Date(endAt)
    )

    if (conflict) {
      const errorMessages: Record<string, string> = {
        'OVERLAP': 'This time slot conflicts with an existing reservation',
        'WEEKLY_LIMIT_EXCEEDED': 'This reservation would exceed your weekly hour limit',
        'NOT_ENOUGH_ADVANCE': 'Reservation must be made further in advance',
        'TOO_FAR_IN_ADVANCE': 'Reservation cannot be made this far in advance',
        'DAY_NOT_ALLOWED': 'Reservations are not allowed on this day',
        'BUFFER_TIME_VIOLATION': 'This reservation violates the required buffer time',
        'DEBT_BLOCKED': 'Reservations blocked due to outstanding charges',
        'USER_OR_AREA_NOT_FOUND': 'User or area not found',
        'USER_NOT_ASSIGNED_TO_UNIT': 'User is not assigned to a unit'
      }

      return NextResponse.json(
        {
          ok: false,
          error: {
            code: conflict.conflict,
            message: errorMessages[conflict.conflict] || 'Reservation validation failed',
            details: conflict.details
          }
        },
        { status: 400 }
      )
    }

    // Create reservation (auto-approve for MVP)
    const reservation = await prisma.reservation.create({
      data: {
        areaId,
        userId: user.id,
        startAt: new Date(startAt),
        endAt: new Date(endAt),
        notes,
        status: 'APPROVED' // Auto-approve for MVP
      },
      include: {
        area: {
          include: { community: true }
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            unit: {
              select: { code: true }
            }
          }
        }
      }
    })

    return NextResponse.json(
      {
        ok: true,
        data: reservation
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Create reservation error:', error)
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Internal server error'
        }
      },
      { status: 500 }
    )
  }
}