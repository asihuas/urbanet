import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromAuthHeader } from '@/lib/auth'
import { canMakePayments, updateChargeStatus } from '@/lib/business/charges'
import { CreatePaymentSchema, PaymentFiltersSchema } from '@/lib/validation/payments'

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
    const filters = PaymentFiltersSchema.parse(Object.fromEntries(searchParams))

    const whereClause: any = {}

    // Apply role-based filtering
    if (user.role === 'SUPERADMIN') {
      // SuperAdmin can see all payments
      if (filters.chargeId) whereClause.chargeId = filters.chargeId
    } else if (user.role === 'ADMIN') {
      // Admin can see payments from their community
      if (filters.chargeId) {
        whereClause.chargeId = filters.chargeId
      } else {
        whereClause.charge = {
          unit: { communityId: user.communityId }
        }
      }
    } else {
      // Residents can only see payments for their unit charges
      if (filters.chargeId) {
        // Verify the charge belongs to user's unit
        const charge = await prisma.charge.findUnique({
          where: { id: filters.chargeId }
        })
        if (!charge || charge.unitId !== user.unitId) {
          return NextResponse.json(
            {
              ok: false,
              error: {
                code: 'FORBIDDEN',
                message: 'You can only view payments for your unit charges'
              }
            },
            { status: 403 }
          )
        }
        whereClause.chargeId = filters.chargeId
      } else {
        whereClause.charge = {
          unitId: user.unitId
        }
      }
    }

    // Apply additional filters
    if (filters.method) {
      whereClause.method = filters.method
    }
    if (filters.dateFrom || filters.dateTo) {
      whereClause.paidAt = {}
      if (filters.dateFrom) whereClause.paidAt.gte = new Date(filters.dateFrom)
      if (filters.dateTo) whereClause.paidAt.lte = new Date(filters.dateTo)
    }

    const skip = (filters.page - 1) * filters.pageSize

    const [payments, totalCount] = await Promise.all([
      prisma.payment.findMany({
        where: whereClause,
        include: {
          charge: {
            include: {
              unit: {
                include: { community: true }
              }
            }
          }
        },
        skip,
        take: filters.pageSize,
        orderBy: { paidAt: 'desc' }
      }),
      prisma.payment.count({ where: whereClause })
    ])

    return NextResponse.json(
      {
        ok: true,
        data: {
          payments,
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
    console.error('Get payments error:', error)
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

    // Only Residents can make payments
    if (user.role !== 'RESIDENT') {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Only Residents can make payments'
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
            message: 'You must be assigned to a unit to make payments'
          }
        },
        { status: 400 }
      )
    }

    const body = await request.json()
    const validation = CreatePaymentSchema.safeParse(body)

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

    const { chargeId, amount, method, receiptUrl } = validation.data

    // Verify the charge exists and belongs to user's unit
    const charge = await prisma.charge.findUnique({
      where: { id: chargeId },
      include: {
        unit: true,
        payments: true
      }
    })

    if (!charge) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'CHARGE_NOT_FOUND',
            message: 'Charge not found'
          }
        },
        { status: 404 }
      )
    }

    if (!canMakePayments(user, charge.unitId)) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You can only make payments for your unit charges'
          }
        },
        { status: 403 }
      )
    }

    // Check if payment amount is valid
    const totalPaid = charge.payments.reduce((sum, payment) => sum + Number(payment.amount), 0)
    const remainingAmount = Number(charge.amount) - totalPaid

    if (amount > remainingAmount) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'INVALID_AMOUNT',
            message: `Payment amount cannot exceed remaining balance of $${remainingAmount.toFixed(2)}`
          }
        },
        { status: 400 }
      )
    }

    // Create payment
    const payment = await prisma.payment.create({
      data: {
        chargeId,
        amount,
        method,
        receiptUrl
      },
      include: {
        charge: {
          include: {
            unit: {
              include: { community: true }
            }
          }
        }
      }
    })

    // Update charge status if fully paid
    await updateChargeStatus(chargeId)

    return NextResponse.json(
      {
        ok: true,
        data: payment
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Create payment error:', error)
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