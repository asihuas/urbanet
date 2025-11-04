import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword, generateAuthToken } from '@/lib/auth'
import { RegisterSchema } from '@/lib/validation/auth'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validation = RegisterSchema.safeParse(body)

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

    const { email, password, name, invitationId } = validation.data

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'USER_EXISTS',
            message: 'User with this email already exists'
          }
        },
        { status: 400 }
      )
    }

    // Find and validate invitation
    const invitation = await prisma.invitation.findUnique({
      where: { id: invitationId },
      include: { community: true }
    })

    if (!invitation) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'INVITATION_NOT_FOUND',
            message: 'Invalid invitation'
          }
        },
        { status: 400 }
      )
    }

    if (invitation.usedBy) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'INVITATION_USED',
            message: 'This invitation has already been used'
          }
        },
        { status: 400 }
      )
    }

    if (new Date() > invitation.expiresAt) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'INVITATION_EXPIRED',
            message: 'This invitation has expired'
          }
        },
        { status: 400 }
      )
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        role: invitation.role,
        communityId: invitation.communityId,
        unitId: invitation.unitId
      },
      include: {
        community: true,
        unit: true
      }
    })

    // Mark invitation as used
    await prisma.invitation.update({
      where: { id: invitationId },
      data: {
        usedBy: user.id,
        usedAt: new Date()
      }
    })

    // Generate auth token
    const token = generateAuthToken(user)

    // Remove password hash from response
    const { passwordHash: _, ...userResponse } = user

    return NextResponse.json(
      {
        ok: true,
        data: {
          user: userResponse,
          token
        }
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Registration error:', error)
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