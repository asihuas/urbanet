import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromAuthHeader } from '@/lib/auth'
import { canManageCommunity } from '@/lib/rbac'

interface RouteParams {
  params: {
    id: string
  }
}

export async function GET(request: NextRequest, { params }: RouteParams) {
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

    const { id } = params

    const community = await prisma.community.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            units: true,
            users: true,
            areas: true,
            announcements: true
          }
        }
      }
    })

    if (!community) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'COMMUNITY_NOT_FOUND',
            message: 'Community not found'
          }
        },
        { status: 404 }
      )
    }

    // Check permissions - users can only see their own community
    if (!canManageCommunity(user, community) && user.communityId !== community.id) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to view this community'
          }
        },
        { status: 403 }
      )
    }

    return NextResponse.json(
      {
        ok: true,
        data: community
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Get community error:', error)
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