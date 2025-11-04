import { prisma } from '../prisma'
import { addDays, differenceInDays, isAfter } from 'date-fns'
import type { Charge, Payment, ChargeStatus } from '@prisma/client'

export interface LateFeeCalculation {
  daysOverdue: number
  baseAmount: number
  lateFeeAmount: number
  totalAmount: number
}

export async function calculateInterest(charge: Charge): Promise<LateFeeCalculation | null> {
  if (charge.status !== 'OVERDUE') return null

  const today = new Date()
  const daysOverdue = differenceInDays(today, charge.dueDate)

  if (daysOverdue <= 0) return null

  // Simple interest calculation: 1% per month (approximately 0.033% per day)
  const dailyRate = 0.00033
  const lateFeeAmount = Number(charge.amount) * dailyRate * daysOverdue

  return {
    daysOverdue,
    baseAmount: Number(charge.amount),
    lateFeeAmount: Math.round(lateFeeAmount * 100) / 100, // Round to 2 decimal places
    totalAmount: Number(charge.amount) + Math.round(lateFeeAmount * 100) / 100
  }
}

export async function updateChargeStatus(chargeId: string): Promise<ChargeStatus> {
  const charge = await prisma.charge.findUnique({
    where: { id: chargeId },
    include: { payments: true }
  })

  if (!charge) return 'PENDING'

  const totalPaid = charge.payments.reduce((sum, payment) => sum + Number(payment.amount), 0)
  const totalDue = Number(charge.amount)

  if (totalPaid >= totalDue) {
    await prisma.charge.update({
      where: { id: chargeId },
      data: { status: 'PAID' }
    })
    return 'PAID'
  }

  const today = new Date()
  if (isAfter(today, charge.dueDate) && charge.status !== 'PAID') {
    await prisma.charge.update({
      where: { id: chargeId },
      data: { status: 'OVERDUE' }
    })
    return 'OVERDUE'
  }

  return charge.status
}

export async function generateBulkCharges(
  communityId: string | null,
  unitIds: string[],
  chargeTemplate: {
    concept: string
    amount: number
    dueDate: Date
  }
): Promise<Charge[]> {
  let targetUnitIds = unitIds

  if (communityId) {
    const units = await prisma.unit.findMany({
      where: { communityId }
    })
    targetUnitIds = units.map(unit => unit.id)
  }

  const charges = await Promise.all(
    targetUnitIds.map(unitId =>
      prisma.charge.create({
        data: {
          unitId,
          concept: chargeTemplate.concept,
          amount: chargeTemplate.amount,
          dueDate: chargeTemplate.dueDate,
          status: 'PENDING'
        }
      })
    )
  )

  return charges
}

export async function getAccountStatement(unitId: string, dateFrom?: Date, dateTo?: Date) {
  const whereClause: any = { unitId }
  if (dateFrom || dateTo) {
    whereClause.dueDate = {}
    if (dateFrom) whereClause.dueDate.gte = dateFrom
    if (dateTo) whereClause.dueDate.lte = dateTo
  }

  const charges = await prisma.charge.findMany({
    where: whereClause,
    include: {
      payments: {
        orderBy: { paidAt: 'desc' }
      }
    },
    orderBy: { dueDate: 'asc' }
  })

  const totalCharges = charges.reduce((sum, charge) => sum + Number(charge.amount), 0)
  const totalPaid = charges.reduce((sum, charge) =>
    sum + charge.payments.reduce((paymentSum, payment) => paymentSum + Number(payment.amount), 0), 0
  )
  const totalOutstanding = totalCharges - totalPaid

  const overdueCharges = charges.filter(charge =>
    charge.status === 'OVERDUE' || (new Date() > charge.dueDate && charge.status !== 'PAID')
  )

  return {
    charges,
    summary: {
      totalCharges,
      totalPaid,
      totalOutstanding,
      overdueCount: overdueCharges.length,
      overdueAmount: overdueCharges.reduce((sum, charge) =>
        sum + (charge.status === 'PAID' ? 0 : Number(charge.amount)), 0
      )
    }
  }
}

export async function updateOverdueCharges(): Promise<number> {
  const today = new Date()

  const result = await prisma.charge.updateMany({
    where: {
      status: 'PENDING',
      dueDate: { lt: today }
    },
    data: {
      status: 'OVERDUE'
    }
  })

  return result.count
}

export async function getPaymentMethods(): Promise<{ method: string; count: number }[]> {
  const payments = await prisma.payment.groupBy({
    by: ['method'],
    _count: {
      id: true
    },
    orderBy: {
      _count: {
        id: 'desc'
      }
    }
  })

  return payments.map(payment => ({
    method: payment.method,
    count: payment._count.id
  }))
}