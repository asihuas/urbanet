import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromAuthHeader } from '@/lib/auth'
import { canManageCharges, canViewCharges } from '@/lib/rbac'
import { generateBulkCharges } from '@/lib/business/charges'
import { CreateChargeSchema, BulkChargeSchema, ChargeFiltersSchema } from '@/lib/validation/charges'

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
    const filters = ChargeFiltersSchema.parse(Object.fromEntries(searchParams))

    const whereClause: any = {}

    // Apply role-based filtering
    if (user.role === 'SUPERADMIN') {
      // SuperAdmin can see all charges
      if (filters.unitId) whereClause.unitId = filters.unitId
      if (filters.communityId) {
        whereClause.unit = { communityId: filters.communityId }
      }
    } else if (user.role === 'ADMIN') {
      // Admin can see charges from their community
      whereClause.unit = { communityId: user.communityId }
      if (filters.unitId) whereClause.unitId = filters.unitId
    } else {
      // Residents can only see charges from their unit
      whereClause.unitId = user.unitId
    }

    // Apply additional filters
    if (filters.status) {
      whereClause.status = filters.status
    }
    if (filters.dateFrom || filters.dateTo) {
      whereClause.dueDate = {}
      if (filters.dateFrom) whereClause.dueDate.gte = new Date(filters.dateFrom)
      if (filters.dateTo) whereClause.dueDate.lte = new Date(filters.dateTo)
    }
    if (filters.search) {
      whereClause.concept = { contains: filters.search, mode: 'insensitive' }
    }

    const skip = (filters.page - 1) * filters.pageSize

    const [charges, totalCount] = await Promise.all([
      prisma.charge.findMany({
        where: whereClause,
        include: {
          unit: {
            include: { community: true }
          },
          _count: {
            select: {
              payments: true
            }
          }
        },
        skip,
        take: filters.pageSize,
        orderBy: { dueDate: 'asc' }
      }),
      prisma.charge.count({ where: whereClause })
    ])

    // Calculate paid amounts for each charge
    const chargesWithPaidAmount = await Promise.all(
      charges.map(async (charge) => {
        const payments = await prisma.payment.findMany({
          where: { chargeId: charge.id }
        })
        const totalPaid = payments.reduce((sum, payment) => sum + Number(payment.amount), 0)

        return {
          ...charge,
          totalPaid,
          remainingAmount: Number(charge.amount) - totalPaid
        }
      })
    )

    return NextResponse.json(
      {
        ok: true,
        data: {
          charges: chargesWithPaidAmount,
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
    console.error('Get charges error:', error)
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

    // Check if user can manage charges
    if (!canManageCharges(user, user.communityId || '')) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to create charges'
          }
        },
        { status: 403 }
      )
    }

    const body = await request.json()

    // Try bulk charge schema first
    const bulkValidation = BulkChargeSchema.safeParse(body)
    if (bulkValidation.success) {
      const { communityId, unitIds, charge } = bulkValidation.data

      // Admin can only create charges in their community
      if (user.role === 'ADMIN' && communityId && communityId !== user.communityId) {
        return NextResponse.json(
          {
            ok: false,
            error: {
              code: 'FORBIDDEN',
              message: 'You can only create charges in your own community'
            }
          },
          { status: 403 }
        )
      }

      const charges = await generateBulkCharges(
        communityId || user.communityId || null,
        unitIds,
        {
          concept: charge.concept,
          amount: charge.amount,
          dueDate: new Date(charge.dueDate)
        }
      )

      return NextResponse.json(
        {
          ok: true,
          data: {
            charges,
            message: `Created ${charges.length} charges successfully`
          }
        },
        { status: 201 }
      )
    }

    // Try single charge schema
    const singleValidation = CreateChargeSchema.safeParse(body)
    if (singleValidation.success) {
      const { unitId, concept, amount, dueDate } = singleValidation.data

      // Verify the unit exists and user has permission
      const unit = await prisma.unit.findUnique({
        where: { id: unitId },
        include: { community: true }
      })

      if (!unit) {
        return NextResponse.json(
          {
            ok: false,
            error: {
              code: 'UNIT_NOT_FOUND',
              message: 'Unit not found'
            }
          },
          { status: 404 }
        )
      }

      if (!canManageCharges(user, unit.communityId)) {
        return NextResponse.json(
          {
            ok: false,
            error: {
              code: 'FORBIDDEN',
              message: 'You do not have permission to create charges for this unit'
            }
          },
          { status: 403 }
        )
      }

      const charge = await prisma.charge.create({
        data: {
          unitId,
          concept,
          amount,
          dueDate: new Date(dueDate)
        },
        include: {
          unit: {
            include: { community: true }
          }
        }
      })

      return NextResponse.json(
        {
          ok: true,
          data: charge
        },
        { status: 201 }
      )
    }

    return NextResponse.json(
      {
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input data'
        }
      },
      { status: 400 }
    )
  } catch (error) {
    console.error('Create charge error:', error)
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