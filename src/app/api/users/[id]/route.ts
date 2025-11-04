import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromAuthHeader } from '@/lib/auth'
import { canManageUser, canAssignRole } from '@/lib/rbac'
import { UpdateUserSchema } from '@/lib/validation/users'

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

    // Find the user to update
    const targetUser = await prisma.user.findUnique({
      where: { id },
      include: { community: true, unit: true }
    })

    if (!targetUser) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User not found'
          }
        },
        { status: 404 }
      )
    }

    // Check permissions
    if (!canManageUser(user, targetUser)) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to manage this user'
          }
        },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validation = UpdateUserSchema.safeParse(body)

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
      updateData.name = validation.data.name
    }

    if (validation.data.isActive !== undefined) {
      updateData.isActive = validation.data.isActive
    }

    if (validation.data.unitId !== undefined) {
      updateData.unitId = validation.data.unitId
    }

    if (validation.data.role !== undefined) {
      // Check if user can assign this role
      if (!canAssignRole(user, validation.data.role)) {
        return NextResponse.json(
          {
            ok: false,
            error: {
              code: 'FORBIDDEN',
              message: 'You do not have permission to assign this role'
            }
          },
          { status: 403 }
        )
      }
      updateData.role = validation.data.role
    }

    // Don't allow users to modify their own role or active status
    if (user.id === targetUser.id) {
      delete updateData.role
      delete updateData.isActive
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      include: {
        community: true,
        unit: true
      }
    })

    // Remove password hash from response
    const { passwordHash: _, ...userResponse } = updatedUser

    return NextResponse.json(
      {
        ok: true,
        data: userResponse
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Update user error:', error)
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