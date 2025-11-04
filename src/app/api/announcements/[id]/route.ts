import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromAuthHeader } from '@/lib/auth'
import { canManageAnnouncements } from '@/lib/rbac'
import { UpdateAnnouncementSchema } from '@/lib/validation/announcements'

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

    const announcement = await prisma.announcement.findUnique({
      where: { id }
    })

    if (!announcement) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'ANNOUNCEMENT_NOT_FOUND',
            message: 'Announcement not found'
          }
        },
        { status: 404 }
      )
    }

    // Check if user can view this announcement (same logic as list filtering)
    if (user.communityId !== announcement.communityId) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to view this announcement'
          }
        },
        { status: 403 }
      )
    }

    return NextResponse.json(
      {
        ok: true,
        data: announcement
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Get announcement error:', error)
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

export async function PATCH(request: NextRequest, { params }: RouteParams) {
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

    const announcement = await prisma.announcement.findUnique({
      where: { id }
    })

    if (!announcement) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'ANNOUNCEMENT_NOT_FOUND',
            message: 'Announcement not found'
          }
        },
        { status: 404 }
      )
    }

    // Check permissions
    if (!canManageAnnouncements(user, announcement.communityId)) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to update this announcement'
          }
        },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validation = UpdateAnnouncementSchema.safeParse(body)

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

    const updateData: any = {}

    if (validation.data.title !== undefined) {
      updateData.title = validation.data.title
    }
    if (validation.data.body !== undefined) {
      updateData.body = validation.data.body
    }
    if (validation.data.audienceType !== undefined) {
      updateData.audienceType = validation.data.audienceType
    }
    if (validation.data.audienceRef !== undefined) {
      updateData.audienceRef = validation.data.audienceRef
    }

    // Validate audience requirements
    if (updateData.audienceType === 'UNIT' && !updateData.audienceRef && !announcement.audienceRef) {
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

    const updatedAnnouncement = await prisma.announcement.update({
      where: { id },
      data: updateData
    })

    return NextResponse.json(
      {
        ok: true,
        data: updatedAnnouncement
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Update announcement error:', error)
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

export async function DELETE(request: NextRequest, { params }: RouteParams) {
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

    const announcement = await prisma.announcement.findUnique({
      where: { id }
    })

    if (!announcement) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'ANNOUNCEMENT_NOT_FOUND',
            message: 'Announcement not found'
          }
        },
        { status: 404 }
      )
    }

    // Check permissions
    if (!canManageAnnouncements(user, announcement.communityId)) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to delete this announcement'
          }
        },
        { status: 403 }
      )
    }

    await prisma.announcement.delete({
      where: { id }
    })

    return NextResponse.json(
      {
        ok: true,
        data: { message: 'Announcement deleted successfully' }
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Delete announcement error:', error)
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