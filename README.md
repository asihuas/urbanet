# UrbaNet - Residential Community Management SaaS

A comprehensive backend solution for managing residential communities, providing tools for user management, area reservations, community announcements, and financial operations.

## 🏗️ Architecture

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript
- **Database**: Prisma ORM with SQLite (development) / PostgreSQL (production)
- **Authentication**: JWT with role-based access control (RBAC)
- **Validation**: Zod schemas
- **Security**: Bcrypt password hashing
- **API Documentation**: OpenAPI 3.1 specification

## 🚀 Features

### Authentication & Authorization
- JWT-based authentication with 7-day expiration
- Role-based access control: SUPERADMIN, ADMIN, RESIDENT
- Registration by invitation system
- Password security with bcrypt hashing

### User Management
- Multi-community support
- User profiles with unit assignment
- Role-based permissions
- Account activation/deactivation

### Community & Unit Management
- Multi-tenant community management
- Unit assignment and organization
- Community-specific rules and configurations

### Area Reservations
- Common area booking with business rules
- Overlap prevention and time slot management
- Weekly hour limits and advance booking rules
- Buffer time between reservations
- Debt-based reservation blocking
- Configurable area rules and constraints

### Communications
- Community announcements with audience targeting
- Support for COMMUNITY, TOWER, and UNIT level targeting
- Rich text content with metadata

### Financial Management
- Charge generation and management
- Bulk charge operations
- Payment processing and tracking
- Account statements and balances
- Automated status updates

### Business Rules
- **Reservation Validation**: Prevents overlapping bookings
- **Time Management**: Configurable advance booking windows
- **Usage Limits**: Weekly hour caps per unit
- **Financial Controls**: Automated charge status updates
- **Access Control**: Role-based resource access

## 📋 Prerequisites

- Node.js 18+
- npm or yarn
- SQLite (development) or PostgreSQL (production)

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd urbanet
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment setup**
   ```bash
   cp .env.example .env
   ```

4. **Configure environment variables**
   Edit `.env` with your configuration:
   ```env
   # Database
   DATABASE_URL="file:./dev.db"

   # JWT (use a strong secret in production!)
   JWT_SECRET="your-secret-key-change-this-in-production"

   # Next.js
   NEXTAUTH_URL="http://localhost:3000"
   NEXTAUTH_SECRET="your-nextauth-secret"
   ```

5. **Database setup**
   ```bash
   # Generate Prisma client
   npm run db:generate

   # Run database migrations
   npm run db:migrate

   # Seed initial data
   npm run db:seed
   ```

6. **Start development server**
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:3000`

## 🗄️ Database Schema

### Core Entities

- **Community**: Residential communities with rules and settings
- **Unit**: Individual residential units within communities
- **User**: Users with roles (SUPERADMIN, ADMIN, RESIDENT)
- **Area**: Common areas available for reservation
- **Reservation**: Area bookings with business rule validation
- **Announcement**: Community communications with audience targeting
- **Charge**: Financial charges assigned to units
- **Payment**: Payment records with receipt tracking
- **Invitation**: User registration invitations with role assignment

### Key Relationships

- Community → Units → Users (hierarchical structure)
- Community → Areas → Reservations (resource management)
- Units → Charges → Payments (financial tracking)
- Users ↔ Reservations (ownership and permissions)

## 🔌 API Documentation

### Authentication

All API endpoints (except `/api/auth/login`, `/api/auth/register`, and `/api/docs/json`) require authentication using JWT tokens.

**Authorization Header**:
```
Authorization: Bearer <your-jwt-token>
```

### Core Endpoints

#### Authentication
- `POST /api/auth/register` - Register with invitation
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

#### Users
- `GET /api/users` - List users (Admin only)
- `PATCH /api/users/{id}` - Update user (Admin only)

#### Communities
- `POST /api/communities` - Create community (SuperAdmin only)
- `GET /api/communities/{id}` - Get community details

#### Units
- `GET /api/units` - List units
- `POST /api/units` - Create unit (Admin only)

#### Areas
- `GET /api/areas` - List areas
- `POST /api/areas` - Create area (Admin only)
- `PATCH /api/areas/{id}` - Update area (Admin only)

#### Reservations
- `GET /api/reservations` - List reservations
- `POST /api/reservations` - Create reservation (Residents only)

#### Announcements
- `GET /api/announcements` - List announcements (filtered by audience)
- `POST /api/announcements` - Create announcement (Admin only)
- `GET /api/announcements/{id}` - Get announcement
- `PATCH /api/announcements/{id}` - Update announcement (Admin only)
- `DELETE /api/announcements/{id}` - Delete announcement (Admin only)

#### Charges & Payments
- `GET /api/charges` - List charges
- `POST /api/charges` - Create charges (Admin only)
- `GET /api/payments` - List payments
- `POST /api/payments` - Create payment (Residents only)

#### Documentation
- `GET /api/docs/json` - Get OpenAPI specification

### OpenAPI Documentation

Complete API documentation is available at:
- Interactive JSON: `GET /api/docs/json`
- Static specification: [openapi.yaml](./openapi.yaml)

## 🎯 Business Rules

### Reservation System

1. **Overlap Prevention**: No overlapping reservations in the same area
2. **Weekly Limits**: Configurable maximum hours per week per unit
3. **Advance Booking**: Minimum advance hours and maximum advance days
4. **Buffer Time**: Required gap between consecutive reservations
5. **Day Restrictions**: Configurable allowed weekdays
6. **Debt Blocking**: Reservations blocked for units with overdue charges

### Access Control

- **SUPERADMIN**: Full system access across all communities
- **ADMIN**: Community-wide management (own community only)
- **RESIDENT**: Personal reservations and unit charges

### Financial Operations

- Automated charge status updates based on payments
- Support for partial payments and multiple payment methods
- Bulk charge operations for community-wide billing
- Receipt tracking and verification

## 🛠️ Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run db:generate` - Generate Prisma client
- `npm run db:migrate` - Run database migrations
- `npm run db:seed` - Seed database with sample data
- `npm run db:studio` - Open Prisma Studio
- `npm run db:reset` - Reset database (⚠️ destructive)

### Database Management

```bash
# View and edit data
npm run db:studio

# Create new migration
npx prisma migrate dev --name <migration-name>

# Reset database (use with caution!)
npm run db:reset

# Push schema changes (development only)
npm run db:push
```

### Environment Variables

#### Required
- `DATABASE_URL` - Database connection string
- `JWT_SECRET` - JWT signing secret (32+ characters recommended)

#### Optional
- `NEXTAUTH_URL` - Application URL (for production)
- `NEXTAUTH_SECRET` - Next.js secret key
- `SMTP_*` - Email configuration (for future notifications)

## 🌱 Default Data

The seed script creates comprehensive sample data:

### Users
- **SuperAdmin**: `admin@urbanet.com` / `Admin123!`
- **Admin (Sunset)**: `john.admin@sunset.com` / `Admin123!`
- **Resident (Sunset)**: `mary.resident@sunset.com` / `Resident123!`
- **Admin (Garden)**: `sarah.admin@garden.com` / `Admin123!`

### Communities
- **Sunset Apartments** - 3 units, pool, gym, BBQ area
- **Garden Hills Condominium** - 2 units, rooftop terrace, lounge

### Sample Content
- Multiple common areas with different configurations
- Sample announcements with various audience targets
- Financial charges and payment records
- Example reservations demonstrating business rules

### Invitations for Testing
- `new.resident1@sunset.com` (Unit A-101)
- `new.resident2@sunset.com` (No unit assigned)
- `assistant.admin@garden.com` (Admin role)

## 🔒 Security Considerations

### Authentication
- JWT tokens with 7-day expiration
- Password requirements: 8+ chars, uppercase, lowercase, number, special char
- Secure password hashing with bcrypt

### Access Control
- Role-based permissions enforced at API level
- Community data isolation
- Input validation with Zod schemas

### Data Protection
- No password exposure in API responses
- SQL injection prevention via Prisma ORM
- Input sanitization and validation

## 🚀 Deployment

### Production Setup

1. **Environment Variables**
   ```env
   DATABASE_URL="postgresql://user:pass@host:5432/urbanet"
   JWT_SECRET="production-secret-key-minimum-32-characters"
   NEXTAUTH_URL="https://your-domain.com"
   ```

2. **Database Migration**
   ```bash
   npm run db:migrate
   ```

3. **Build and Deploy**
   ```bash
   npm run build
   npm start
   ```

### Database Considerations

- Use PostgreSQL for production (SQLite for development)
- Configure connection pooling for scalability
- Set up regular backups
- Monitor query performance

## 📝 API Response Format

All API responses follow this structure:

```json
{
  "ok": boolean,
  "data": any, // Successful responses only
  "error": {   // Error responses only
    "code": "ERROR_CODE",
    "message": "Human readable description",
    "details": {} // Additional context
  }
}
```

### Error Codes

- `UNAUTHORIZED` - Authentication required or invalid
- `FORBIDDEN` - Insufficient permissions
- `NOT_FOUND` - Resource not found
- `VALIDATION_ERROR` - Input validation failed
- `BUSINESS_RULE_VIOLATION` - Business rule conflict
- `INTERNAL_ERROR` - Server error

## 🔄 Business Logic Examples

### Reservation Validation
```javascript
// Example: Creating a reservation that violates business rules
POST /api/reservations
{
  "areaId": "pool_area",
  "startAt": "2024-02-01T14:00:00Z",
  "endAt": "2024-02-01T16:00:00Z"
}

// Response: Overlap detected
{
  "ok": false,
  "error": {
    "code": "OVERLAP",
    "message": "This time slot conflicts with an existing reservation",
    "details": {
      "conflictingReservationId": "res_123",
      "conflictingStart": "2024-02-01T13:30:00Z",
      "conflictingEnd": "2024-02-01T15:30:00Z"
    }
  }
}
```

### Role-Based Access
```javascript
// Admin trying to access other community data
GET /api/users?communityId=other_community

// Response: Access denied
{
  "ok": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "You can only manage users in your own community"
  }
}
```

## 🤝 Contributing

1. Follow the existing code style and patterns
2. Add comprehensive error handling
3. Update OpenAPI documentation for new endpoints
4. Include tests for new business logic
5. Update the README for new features

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Email: support@urbanet.com
- Documentation: Check the OpenAPI spec at `/api/docs/json`
- Issues: Report via project issue tracker

---

Built with ❤️ for residential communities worldwide.