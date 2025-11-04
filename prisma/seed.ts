import { PrismaClient } from '@prisma/client'
import { hashPassword } from '../src/lib/auth'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // Clean existing data
  await prisma.payment.deleteMany()
  await prisma.charge.deleteMany()
  await prisma.reservation.deleteMany()
  await prisma.announcement.deleteMany()
  await prisma.invitation.deleteMany()
  await prisma.user.deleteMany()
  await prisma.area.deleteMany()
  await prisma.unit.deleteMany()
  await prisma.community.deleteMany()

  console.log('🧹 Cleaned existing data')

  // Create SuperAdmin
  const superAdminPassword = await hashPassword('Admin123!')
  const superAdmin = await prisma.user.create({
    data: {
      email: 'admin@urbanet.com',
      passwordHash: superAdminPassword,
      name: 'Super Admin',
      role: 'SUPERADMIN',
      isActive: true
    }
  })
  console.log('👑 Created SuperAdmin:', superAdmin.email)

  // Create Communities
  const community1 = await prisma.community.create({
    data: {
      name: 'Sunset Apartments',
      rules: 'Pool hours: 8AM-10PM. No pets in common areas. Quiet hours: 10PM-7AM.'
    }
  })

  const community2 = await prisma.community.create({
    data: {
      name: 'Garden Hills Condominium',
      rules: 'Gym access: 6AM-10PM. Rooftop terrace: Residents only. No smoking indoors.'
    }
  })
  console.log('🏢 Created communities:', community1.name, community2.name)

  // Create Units
  const unit1A = await prisma.unit.create({
    data: { code: 'A-101', communityId: community1.id }
  })
  const unit1B = await prisma.unit.create({
    data: { code: 'A-102', communityId: community1.id }
  })
  const unit1C = await prisma.unit.create({
    data: { code: 'B-201', communityId: community1.id }
  })

  const unit2A = await prisma.unit.create({
    data: { code: 'PH-001', communityId: community2.id }
  })
  const unit2B = await prisma.unit.create({
    data: { code: 'GH-305', communityId: community2.id }
  })
  console.log('🏠 Created units for communities')

  // Create Admins and Residents for Community 1
  const admin1Password = await hashPassword('Admin123!')
  const admin1 = await prisma.user.create({
    data: {
      email: 'john.admin@sunset.com',
      passwordHash: admin1Password,
      name: 'John Administrator',
      role: 'ADMIN',
      communityId: community1.id,
      unitId: unit1A.id,
      isActive: true
    }
  })

  const resident1Password = await hashPassword('Resident123!')
  const resident1 = await prisma.user.create({
    data: {
      email: 'mary.resident@sunset.com',
      passwordHash: resident1Password,
      name: 'Mary Resident',
      role: 'RESIDENT',
      communityId: community1.id,
      unitId: unit1B.id,
      isActive: true
    }
  })

  const resident2Password = await hashPassword('Resident123!')
  const resident2 = await prisma.user.create({
    data: {
      email: 'bob.resident@sunset.com',
      passwordHash: resident2Password,
      name: 'Bob Resident',
      role: 'RESIDENT',
      communityId: community1.id,
      unitId: unit1C.id,
      isActive: true
    }
  })
  console.log('👥 Created admin and residents for Sunset Apartments')

  // Create Admin for Community 2
  const admin2Password = await hashPassword('Admin123!')
  const admin2 = await prisma.user.create({
    data: {
      email: 'sarah.admin@garden.com',
      passwordHash: admin2Password,
      name: 'Sarah Administrator',
      role: 'ADMIN',
      communityId: community2.id,
      unitId: unit2A.id,
      isActive: true
    }
  })
  console.log('👤 Created admin for Garden Hills')

  // Create Areas for Community 1
  const pool = await prisma.area.create({
    data: {
      name: 'Swimming Pool',
      communityId: community1.id,
      rules: 'Maximum 8 people per reservation. No diving. Children must be supervised.',
      bufferMins: 30,
      weeklyHourCap: 4,
      minAdvanceHours: 2,
      maxAdvanceDays: 14,
      allowedWeekdays: JSON.stringify([0, 1, 2, 3, 4, 5, 6]) // All days
    }
  })

  const gym = await prisma.area.create({
    data: {
      name: 'Gym',
      communityId: community1.id,
      rules: 'Maximum 4 people per reservation. Wipe equipment after use. No grunting.',
      bufferMins: 15,
      weeklyHourCap: 6,
      minAdvanceHours: 1,
      maxAdvanceDays: 7,
      allowedWeekdays: JSON.stringify([1, 2, 3, 4, 5]) // Weekdays only
    }
  })

  const bbq = await prisma.area.create({
    data: {
      name: 'BBQ Area',
      communityId: community1.id,
      rules: 'Maximum 10 people per reservation. Clean grill after use. No alcohol after 10PM.',
      bufferMins: 60,
      weeklyHourCap: 3,
      minAdvanceHours: 24,
      maxAdvanceDays: 30,
      allowedWeekdays: JSON.stringify([5, 6, 0]) // Fri, Sat, Sun
    }
  })
  console.log('🏊 Created areas for Sunset Apartments')

  // Create Areas for Community 2
  const rooftop = await prisma.area.create({
    data: {
      name: 'Rooftop Terrace',
      communityId: community2.id,
      rules: 'Maximum 15 people. No loud music after 10PM. No glass containers.',
      bufferMins: 30,
      weeklyHourCap: 8,
      minAdvanceHours: 4,
      maxAdvanceDays: 21,
      allowedWeekdays: JSON.stringify([4, 5, 6, 0]) // Thu-Sun
    }
  })

  const lounge = await prisma.area.create({
    data: {
      name: 'Residents Lounge',
      communityId: community2.id,
      rules: 'Maximum 12 people. No smoking. Clean up after events.',
      bufferMins: 30,
      weeklyHourCap: 5,
      minAdvanceHours: 2,
      maxAdvanceDays: 14,
      allowedWeekdays: JSON.stringify([0, 1, 2, 3, 4, 5, 6])
    }
  })
  console.log('🌆 Created areas for Garden Hills')

  // Create Sample Announcements
  await prisma.announcement.createMany({
    data: [
      {
        title: 'Pool Maintenance Schedule',
        body: 'The swimming pool will be closed for maintenance every Monday from 7AM to 9AM. We apologize for any inconvenience.',
        communityId: community1.id,
        audienceType: 'COMMUNITY'
      },
      {
        title: 'Community Meeting',
        body: 'Monthly community meeting will be held on Thursday at 7PM in the lounge. All residents are welcome to attend.',
        communityId: community1.id,
        audienceType: 'COMMUNITY'
      },
      {
        title: 'Elevator Maintenance - Tower A',
        body: 'Elevator in Tower A will be out of service this Friday from 9AM to 5PM for routine maintenance.',
        communityId: community1.id,
        audienceType: 'TOWER',
        audienceRef: 'A'
      },
      {
        title: 'Package Delivery Notice',
        body: 'You have a package waiting at the front desk. Please pick it up during office hours.',
        communityId: community1.id,
        audienceType: 'UNIT',
        audienceRef: unit1B.id
      },
      {
        title: 'Rooftop Party Rules',
        body: 'Reminder: Rooftop parties require advance booking and must end by 11PM. Please be considerate of neighbors.',
        communityId: community2.id,
        audienceType: 'COMMUNITY'
      }
    ]
  })
  console.log('📢 Created sample announcements')

  // Create Sample Charges
  const charges = await prisma.charge.createMany({
    data: [
      // Community 1 charges
      { unitId: unit1A.id, concept: 'Monthly Maintenance', amount: 150.00, dueDate: new Date('2024-12-01'), status: 'PENDING' },
      { unitId: unit1B.id, concept: 'Monthly Maintenance', amount: 150.00, dueDate: new Date('2024-12-01'), status: 'PENDING' },
      { unitId: unit1C.id, concept: 'Monthly Maintenance', amount: 150.00, dueDate: new Date('2024-12-01'), status: 'OVERDUE' },
      { unitId: unit1B.id, concept: 'Parking Space Rental', amount: 50.00, dueDate: new Date('2024-12-15'), status: 'PENDING' },
      { unitId: unit1C.id, concept: 'Storage Unit Fee', amount: 25.00, dueDate: new Date('2024-11-15'), status: 'PAID' },

      // Community 2 charges
      { unitId: unit2A.id, concept: 'Monthly Maintenance', amount: 200.00, dueDate: new Date('2024-12-01'), status: 'PENDING' },
      { unitId: unit2B.id, concept: 'Monthly Maintenance', amount: 200.00, dueDate: new Date('2024-12-01'), status: 'PENDING' },
      { unitId: unit2A.id, concept: 'Condo Insurance', amount: 75.00, dueDate: new Date('2024-12-10'), status: 'PENDING' }
    ]
  })
  console.log('💰 Created sample charges')

  // Create Sample Payments
  const allCharges = await prisma.charge.findMany()
  await prisma.payment.createMany({
    data: [
      { chargeId: allCharges[4].id, amount: 25.00, method: 'TRANSFER', receiptUrl: 'https://example.com/receipt1.pdf' },
      { chargeId: allCharges[0].id, amount: 50.00, method: 'CASH' },
      { chargeId: allCharges[0].id, amount: 100.00, method: 'TRANSFER' }
    ]
  })
  console.log('💳 Created sample payments')

  // Create Sample Reservations
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(10, 0, 0, 0)

  const dayAfterTomorrow = new Date(tomorrow)
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1)
  dayAfterTomorrow.setHours(14, 0, 0, 0)

  await prisma.reservation.createMany({
    data: [
      {
        areaId: pool.id,
        userId: resident1.id,
        startAt: tomorrow,
        endAt: new Date(tomorrow.getTime() + 2 * 60 * 60 * 1000), // 2 hours
        status: 'APPROVED',
        notes: 'Family swim time'
      },
      {
        areaId: gym.id,
        userId: resident2.id,
        startAt: dayAfterTomorrow,
        endAt: new Date(dayAfterTomorrow.getTime() + 1 * 60 * 60 * 1000), // 1 hour
        status: 'PENDING',
        notes: 'Morning workout'
      }
    ]
  })
  console.log('📅 Created sample reservations')

  // Create Sample Invitations
  const futureDate = new Date()
  futureDate.setDate(futureDate.getDate() + 30)

  await prisma.invitation.createMany({
    data: [
      {
        email: 'new.resident1@sunset.com',
        role: 'RESIDENT',
        communityId: community1.id,
        unitId: unit1A.id,
        expiresAt: futureDate
      },
      {
        email: 'new.resident2@sunset.com',
        role: 'RESIDENT',
        communityId: community1.id,
        expiresAt: futureDate
      },
      {
        email: 'assistant.admin@garden.com',
        role: 'ADMIN',
        communityId: community2.id,
        expiresAt: futureDate
      }
    ]
  })
  console.log('✉️ Created sample invitations')

  console.log('\n🎉 Database seed completed successfully!')
  console.log('\n📋 Login Credentials:')
  console.log('SuperAdmin: admin@urbanet.com / Admin123!')
  console.log('Admin (Sunset): john.admin@sunset.com / Admin123!')
  console.log('Resident (Sunset): mary.resident@sunset.com / Resident123!')
  console.log('Admin (Garden): sarah.admin@garden.com / Admin123!')
  console.log('\n🏢 Communities:')
  console.log('- Sunset Apartments (3 units)')
  console.log('- Garden Hills Condominium (2 units)')
  console.log('\n🎯 Available invitation emails for testing:')
  console.log('- new.resident1@sunset.com (Unit A-101)')
  console.log('- new.resident2@sunset.com (No unit assigned)')
  console.log('- assistant.admin@garden.com (Admin role)')
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })