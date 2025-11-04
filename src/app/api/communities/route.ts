import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromAuthHeader } from '@/lib/auth'
import { isSuperAdmin } from '@/lib/rbac'
import { CreateCommunitySchema } from '@/lib/validation/communities'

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

    // Only SuperAdmin can create communities
    if (!isSuperAdmin(user)) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Only SuperAdmin can create communities'
          }
        },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validation = CreateCommunitySchema.safeParse(body)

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

    const { name, rules } = validation.data

    // Check if community name already exists
    const existingCommunity = await prisma.community.findFirst({
      where: { name: { mode: 'insensitive', equals: name } }
    })

    if (existingCommunity) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'COMMUNITY_EXISTS',
            message: 'Community with this name already exists'
          }
        },
        { status: 400 }
      )
    }

    const community = await prisma.community.create({
      data: {
        name,
        rules
      },
      include: {
        _count: {
          select: {
            units: true,
            users: true,
            areas: true
          }
        }
      }
    })

    return NextResponse.json(
      {
        ok: true,
        data: community
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Create community error:', error)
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