import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromAuthHeader } from '@/lib/auth'
import { canManageUsers } from '@/lib/rbac'
import { UserFiltersSchema } from '@/lib/validation/users'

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
    const filters = UserFiltersSchema.parse(Object.fromEntries(searchParams))

    const whereClause: any = {}

    // Apply role-based filtering
    if (user.role === 'SUPERADMIN') {
      // SuperAdmin can see all users
      if (filters.communityId) {
        whereClause.communityId = filters.communityId
      }
    } else if (user.role === 'ADMIN') {
      // Admin can only see users from their community
      whereClause.communityId = user.communityId
      if (filters.unitId) {
        whereClause.unitId = filters.unitId
      }
    } else {
      // Residents can only see themselves
      whereClause.id = user.id
    }

    // Apply additional filters
    if (filters.role) {
      whereClause.role = filters.role
    }
    if (filters.isActive !== undefined) {
      whereClause.isActive = filters.isActive
    }
    if (filters.search) {
      whereClause.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } }
      ]
    }

    const skip = (filters.page - 1) * filters.pageSize

    const [users, totalCount] = await Promise.all([
      prisma.user.findMany({
        where: whereClause,
        include: {
          community: true,
          unit: true
        },
        skip,
        take: filters.pageSize,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where: whereClause })
    ])

    // Remove password hashes from response
    const usersWithoutPasswords = users.map(({ passwordHash: _, ...user }) => user)

    return NextResponse.json(
      {
        ok: true,
        data: {
          users: usersWithoutPasswords,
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
    console.error('Get users error:', error)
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