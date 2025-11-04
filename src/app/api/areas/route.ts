import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromAuthHeader } from '@/lib/auth'
import { canManageAreas } from '@/lib/rbac'
import { CreateAreaSchema, AreaFiltersSchema } from '@/lib/validation/areas'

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
    const filters = AreaFiltersSchema.parse(Object.fromEntries(searchParams))

    const whereClause: any = {}

    // Apply role-based filtering
    if (user.role === 'SUPERADMIN') {
      // SuperAdmin can see all areas
      if (filters.communityId) {
        whereClause.communityId = filters.communityId
      }
    } else if (user.role === 'ADMIN' || user.role === 'RESIDENT') {
      // Admin and Residents can only see areas from their community
      whereClause.communityId = user.communityId
    }

    // Apply additional filters
    if (filters.name) {
      whereClause.name = { contains: filters.name, mode: 'insensitive' }
    }

    const skip = (filters.page - 1) * filters.pageSize

    const [areas, totalCount] = await Promise.all([
      prisma.area.findMany({
        where: whereClause,
        include: {
          community: true,
          _count: {
            select: {
              reservations: {
                where: {
                  status: { in: ['PENDING', 'APPROVED'] },
                  startAt: { gte: new Date() }
                }
              }
            }
          }
        },
        skip,
        take: filters.pageSize,
        orderBy: { name: 'asc' }
      }),
      prisma.area.count({ where: whereClause })
    ])

    // Parse allowedWeekdays from JSON string
    const areasWithParsedWeekdays = areas.map(area => ({
      ...area,
      allowedWeekdays: area.allowedWeekdays ? JSON.parse(area.allowedWeekdays) : []
    }))

    return NextResponse.json(
      {
        ok: true,
        data: {
          areas: areasWithParsedWeekdays,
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
    console.error('Get areas error:', error)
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

    // Only SuperAdmin and Admin can create areas
    if (!canManageAreas(user, user.communityId || '')) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to create areas'
          }
        },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validation = CreateAreaSchema.safeParse(body)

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

    const { name, communityId, rules, bufferMins, weeklyHourCap, minAdvanceHours, maxAdvanceDays, allowedWeekdays } = validation.data

    // Admin can only create areas in their own community
    if (user.role === 'ADMIN' && communityId !== user.communityId) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You can only create areas in your own community'
          }
        },
        { status: 403 }
      )
    }

    // Check if area name already exists in the community
    const existingArea = await prisma.area.findFirst({
      where: { name: { mode: 'insensitive', equals: name }, communityId }
    })

    if (existingArea) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'AREA_EXISTS',
            message: 'Area with this name already exists in this community'
          }
        },
        { status: 400 }
      )
    }

    const area = await prisma.area.create({
      data: {
        name,
        communityId,
        rules,
        bufferMins,
        weeklyHourCap,
        minAdvanceHours,
        maxAdvanceDays,
        allowedWeekdays: JSON.stringify(allowedWeekdays)
      },
      include: {
        community: true,
        _count: {
          select: {
            reservations: true
          }
        }
      }
    })

    // Parse allowedWeekdays for response
    const areaWithParsedWeekdays = {
      ...area,
      allowedWeekdays: JSON.parse(area.allowedWeekdays)
    }

    return NextResponse.json(
      {
        ok: true,
        data: areaWithParsedWeekdays
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Create area error:', error)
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