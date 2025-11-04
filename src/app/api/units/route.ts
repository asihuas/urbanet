import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromAuthHeader } from '@/lib/auth'
import { canManageUnits } from '@/lib/rbac'
import { CreateUnitSchema, UnitFiltersSchema } from '@/lib/validation/units'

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
    const filters = UnitFiltersSchema.parse(Object.fromEntries(searchParams))

    const whereClause: any = {}

    // Apply role-based filtering
    if (user.role === 'SUPERADMIN') {
      // SuperAdmin can see all units
      if (filters.communityId) {
        whereClause.communityId = filters.communityId
      }
    } else if (user.role === 'ADMIN') {
      // Admin can only see units from their community
      whereClause.communityId = user.communityId
    } else {
      // Residents can only see their own unit
      whereClause.id = user.unitId
    }

    // Apply additional filters
    if (filters.code) {
      whereClause.code = { contains: filters.code, mode: 'insensitive' }
    }
    if (filters.hasResidents !== undefined) {
      if (filters.hasResidents) {
        whereClause.residents = { some: {} }
      } else {
        whereClause.residents = { none: {} }
      }
    }

    const skip = (filters.page - 1) * filters.pageSize

    const [units, totalCount] = await Promise.all([
      prisma.unit.findMany({
        where: whereClause,
        include: {
          community: true,
          _count: {
            select: {
              residents: true,
              charges: {
                where: { status: 'PENDING' }
              }
            }
          }
        },
        skip,
        take: filters.pageSize,
        orderBy: { code: 'asc' }
      }),
      prisma.unit.count({ where: whereClause })
    ])

    return NextResponse.json(
      {
        ok: true,
        data: {
          units,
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
    console.error('Get units error:', error)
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

    // Only SuperAdmin and Admin can create units
    if (!canManageUnits(user, user.communityId || '')) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to create units'
          }
        },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validation = CreateUnitSchema.safeParse(body)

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

    const { code, communityId } = validation.data

    // Admin can only create units in their own community
    if (user.role === 'ADMIN' && communityId !== user.communityId) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You can only create units in your own community'
          }
        },
        { status: 403 }
      )
    }

    // Check if unit code already exists in the community
    const existingUnit = await prisma.unit.findFirst({
      where: { code: { mode: 'insensitive', equals: code }, communityId }
    })

    if (existingUnit) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'UNIT_EXISTS',
            message: 'Unit with this code already exists in this community'
          }
        },
        { status: 400 }
      )
    }

    const unit = await prisma.unit.create({
      data: {
        code,
        communityId
      },
      include: {
        community: true,
        _count: {
          select: {
            residents: true
          }
        }
      }
    })

    return NextResponse.json(
      {
        ok: true,
        data: unit
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Create unit error:', error)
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