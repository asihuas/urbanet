import type { User, Role, Community, Unit } from '@prisma/client'

export function isSuperAdmin(user: User): boolean {
  return user.role === 'SUPERADMIN'
}

export function isAdmin(user: User): boolean {
  return user.role === 'ADMIN'
}

export function isResident(user: User): boolean {
  return user.role === 'RESIDENT'
}

export function canManageCommunity(user: User, community: Community): boolean {
  if (isSuperAdmin(user)) return true
  if (isAdmin(user) && user.communityId === community.id) return true
  return false
}

export function canManageUsers(user: User, targetCommunityId: string): boolean {
  if (isSuperAdmin(user)) return true
  if (isAdmin(user) && user.communityId === targetCommunityId) return true
  return false
}

export function canManageUser(user: User, targetUser: User): boolean {
  if (isSuperAdmin(user)) return true
  if (isAdmin(user) && user.communityId === targetUser.communityId) return true
  if (user.id === targetUser.id) return true
  return false
}

export function canManageReservations(user: User, targetCommunityId: string, targetUserId?: string): boolean {
  if (isSuperAdmin(user)) return true
  if (isAdmin(user) && user.communityId === targetCommunityId) return true
  if (isResident(user) && targetUserId && user.id === targetUserId) return true
  return false
}

export function canManageAnnouncements(user: User, communityId: string): boolean {
  if (isSuperAdmin(user)) return true
  if (isAdmin(user) && user.communityId === communityId) return true
  return false
}

export function canManageCharges(user: User, targetCommunityId: string): boolean {
  if (isSuperAdmin(user)) return true
  if (isAdmin(user) && user.communityId === targetCommunityId) return true
  return false
}

export function canViewCharges(user: User, unitId: string): boolean {
  if (isSuperAdmin(user)) return true
  if (isAdmin(user) && user.unitId === unitId) return true
  if (isResident(user) && user.unitId === unitId) return true
  return false
}

export function canMakePayments(user: User, unitId: string): boolean {
  if (isResident(user) && user.unitId === unitId) return true
  return false
}

export function canManageAreas(user: User, communityId: string): boolean {
  if (isSuperAdmin(user)) return true
  if (isAdmin(user) && user.communityId === communityId) return true
  return false
}

export function canManageUnits(user: User, communityId: string): boolean {
  if (isSuperAdmin(user)) return true
  if (isAdmin(user) && user.communityId === communityId) return true
  return false
}

export function canAssignRole(user: User, targetRole: Role): boolean {
  if (isSuperAdmin(user)) return true
  if (isAdmin(user) && targetRole !== 'SUPERADMIN') return true
  return false
}

export function getAccessibleCommunities(user: User): string[] {
  if (isSuperAdmin(user)) return [] // SuperAdmin can access all
  if (user.communityId) return [user.communityId]
  return []
}

export function getAccessibleUnits(user: User): string[] {
  if (isSuperAdmin(user)) return [] // SuperAdmin can access all
  if (user.unitId) return [user.unitId]
  return []
}

export function filterByUserRole<T extends { communityId?: string; unitId?: string }>(
  user: User,
  items: T[]
): T[] {
  if (isSuperAdmin(user)) return items

  const communityId = user.communityId
  if (!communityId) return []

  return items.filter(item => {
    if (isAdmin(user)) return item.communityId === communityId
    if (isResident(user)) return item.communityId === communityId && (!item.unitId || item.unitId === user.unitId)
    return false
  })
}