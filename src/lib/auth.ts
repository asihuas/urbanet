import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import { prisma } from './prisma'
import type { User } from '@prisma/client'

export interface JWTPayload {
  userId: string
  email: string
  role: string
  communityId?: string
}

export const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-in-production'

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword)
}

export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' })
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload
  } catch {
    return null
  }
}

export function extractTokenFromHeader(authHeader: string | undefined): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null
  }
  return authHeader.substring(7)
}

export async function getUserFromAuthHeader(authHeader: string | undefined): Promise<User | null> {
  const token = extractTokenFromHeader(authHeader)
  if (!token) return null

  const payload = verifyToken(token)
  if (!payload) return null

  return prisma.user.findUnique({
    where: { id: payload.userId },
    include: {
      community: true,
      unit: true,
    },
  })
}

export function generateAuthToken(user: User & { community?: any; unit?: any }): string {
  return signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    communityId: user.communityId || undefined,
  })
}