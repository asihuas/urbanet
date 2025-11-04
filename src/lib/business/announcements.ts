import { prisma } from '../prisma'
import type { User, Announcement, AudienceType } from '@prisma/client'

export function canViewAnnouncement(user: User, announcement: Announcement): boolean {
  // Users can only see announcements from their own community
  if (user.communityId !== announcement.communityId) {
    return false
  }

  switch (announcement.audienceType) {
    case 'COMMUNITY':
      return true
    case 'TOWER':
      // For now, treat TOWER as same as COMMUNITY (could be enhanced later)
      return true
    case 'UNIT':
      return announcement.audienceRef === user.unitId
    default:
      return false
  }
}

export async function filterAnnouncementsByAudience(
  user: User,
  communityId: string
): Promise<Announcement[]> {
  const announcements = await prisma.announcement.findMany({
    where: { communityId },
    orderBy: { createdAt: 'desc' }
  })

  return announcements.filter(announcement => canViewAnnouncement(user, announcement))
}

export async function getAudienceUsers(
  communityId: string,
  audienceType: AudienceType,
  audienceRef?: string
): Promise<User[]> {
  const baseWhere = {
    communityId,
    isActive: true
  }

  switch (audienceType) {
    case 'COMMUNITY':
      return prisma.user.findMany({
        where: baseWhere
      })
    case 'TOWER':
      // For now, treat TOWER as same as COMMUNITY
      return prisma.user.findMany({
        where: baseWhere
      })
    case 'UNIT':
      if (!audienceRef) return []
      return prisma.user.findMany({
        where: {
          ...baseWhere,
          unitId: audienceRef
        }
      })
    default:
      return []
  }
}

export async function getAnnouncementStats(
  communityId: string,
  announcementId: string
): Promise<{
  totalAudience: number
  viewedBy: number
  viewRate: number
}> {
  const announcement = await prisma.announcement.findUnique({
    where: { id: announcementId }
  })

  if (!announcement) {
    return { totalAudience: 0, viewedBy: 0, viewRate: 0 }
  }

  const audienceUsers = await getAudienceUsers(
    communityId,
    announcement.audienceType,
    announcement.audienceRef || undefined
  )

  // Note: This would require tracking views in a separate table
  // For now, we'll return the total audience size
  const totalAudience = audienceUsers.length

  return {
    totalAudience,
    viewedBy: 0, // Would be implemented with view tracking
    viewRate: 0 // Would be calculated from actual views
  }
}