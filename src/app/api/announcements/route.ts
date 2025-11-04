import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromAuthHeader } from '@/lib/auth'
import { canManageAnnouncements, filterAnnouncementsByAudience } from '@/lib/rbac'
import { CreateAnnouncementSchema, AnnouncementFiltersSchema } from '@/lib/validation/announcements'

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
    const filters = AnnouncementFiltersSchema.parse(Object.fromEntries(searchParams))

    let communityId = filters.communityId
    if (!communityId) {
      communityId = user.communityId || undefined
    }

    if (!communityId) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'COMMUNITY_REQUIRED',
            message: 'Community ID is required'
          }
        },
        { status: 400 }
      )
    }

    // Build where clause
    const whereClause: any = { communityId }

    if (filters.audienceType) {
      whereClause.audienceType = filters.audienceType
    }
    if (filters.search) {
      whereClause.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { body: { contains: filters.search, mode: 'insensitive' } }
      ]
    }
    if (filters.dateFrom || filters.dateTo) {
      whereClause.createdAt = {}
      if (filters.dateFrom) whereClause.createdAt.gte = new Date(filters.dateFrom)
      if (filters.dateTo) whereClause.createdAt.lte = new Date(filters.dateTo)
    }

    const skip = (filters.page - 1) * filters.pageSize

    const [announcements, totalCount] = await Promise.all([
      prisma.announcement.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take: filters.pageSize
      }),
      prisma.announcement.count({ where: whereClause })
    ])

    // Filter by audience based on user role
    const filteredAnnouncements = await filterAnnouncementsByAudience(user, communityId)
    const finalAnnouncements = announcements.filter(announcement =>
      filteredAnnouncements.some(filtered => filtered.id === announcement.id)
    )

    return NextResponse.json(
      {
        ok: true,
        data: {
          announcements: finalAnnouncements,
          pagination: {
            page: filters.page,
            pageSize: filters.pageSize,
            totalCount: finalAnnouncements.length,
            totalPages: Math.ceil(finalAnnouncements.length / filters.pageSize)
          }
        }
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Get announcements error:', error)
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

    const body = await request.json()
    const validation = CreateAnnouncementSchema.safeParse(body)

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

    const { title, body, communityId, audienceType, audienceRef } = validation.data

    // Check permissions
    if (!canManageAnnouncements(user, communityId)) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to create announcements in this community'
          }
        },
        { status: 403 }
      )
    }

    // Validate audience requirements
    if (audienceType === 'UNIT' && !audienceRef) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Audience reference is required when audience type is UNIT'
          }
        },
        { status: 400 }
      )
    }

    const announcement = await prisma.announcement.create({
      data: {
        title,
        body,
        communityId,
        audienceType,
        audienceRef
      }
    })

    return NextResponse.json(
      {
        ok: true,
        data: announcement
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Create announcement error:', error)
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