import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromAuthHeader } from '@/lib/auth'
import { canManageAreas } from '@/lib/rbac'
import { UpdateAreaSchema } from '@/lib/validation/areas'

interface RouteParams {
  params: {
    id: string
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

    const area = await prisma.area.findUnique({
      where: { id },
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

    if (!canManageAreas(user, area.communityId)) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to update this area'
          }
        },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validation = UpdateAreaSchema.safeParse(body)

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

    if (validation.data.name !== undefined) {
      // Check if new name already exists in the community (excluding this area)
      const existingArea = await prisma.area.findFirst({
        where: {
          name: { mode: 'insensitive', equals: validation.data.name },
          communityId: area.communityId,
          id: { not: id }
        }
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
      updateData.name = validation.data.name
    }

    if (validation.data.rules !== undefined) {
      updateData.rules = validation.data.rules
    }
    if (validation.data.bufferMins !== undefined) {
      updateData.bufferMins = validation.data.bufferMins
    }
    if (validation.data.weeklyHourCap !== undefined) {
      updateData.weeklyHourCap = validation.data.weeklyHourCap
    }
    if (validation.data.minAdvanceHours !== undefined) {
      updateData.minAdvanceHours = validation.data.minAdvanceHours
    }
    if (validation.data.maxAdvanceDays !== undefined) {
      updateData.maxAdvanceDays = validation.data.maxAdvanceDays
    }
    if (validation.data.allowedWeekdays !== undefined) {
      updateData.allowedWeekdays = JSON.stringify(validation.data.allowedWeekdays)
    }

    const updatedArea = await prisma.area.update({
      where: { id },
      data: updateData,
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
      ...updatedArea,
      allowedWeekdays: JSON.parse(updatedArea.allowedWeekdays)
    }

    return NextResponse.json(
      {
        ok: true,
        data: areaWithParsedWeekdays
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Update area error:', error)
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