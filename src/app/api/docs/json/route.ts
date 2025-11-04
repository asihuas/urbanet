import { NextRequest, NextResponse } from 'next/server'
import { readFileSync } from 'fs'
import { join } from 'path'

export async function GET(request: NextRequest) {
  try {
    const openApiPath = join(process.cwd(), 'openapi.yaml')

    let openApiSpec
    try {
      const yamlContent = readFileSync(openApiPath, 'utf8')
      // In a real implementation, you'd parse YAML to JSON
      // For now, return a basic OpenAPI spec
      openApiSpec = {
        openapi: '3.1.0',
        info: {
          title: 'UrbaNet API',
          description: 'Residential Community Management SaaS API',
          version: '1.0.0',
          contact: {
            name: 'UrbaNet Support',
            email: 'support@urbanet.com'
          }
        },
        servers: [
          {
            url: process.env.NEXTAUTH_URL || 'http://localhost:3000',
            description: 'Development server'
          }
        ],
        paths: {
          '/api/auth/login': {
            post: {
              tags: ['Authentication'],
              summary: 'User login',
              description: 'Authenticate user with email and password',
              requestBody: {
                required: true,
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        email: { type: 'string', format: 'email' },
                        password: { type: 'string', minLength: 8 }
                      },
                      required: ['email', 'password']
                    }
                  }
                }
              },
              responses: {
                '200': {
                  description: 'Login successful',
                  content: {
                    'application/json': {
                      schema: {
                        type: 'object',
                        properties: {
                          ok: { type: 'boolean', example: true },
                          data: {
                            type: 'object',
                            properties: {
                              user: { $ref: '#/components/schemas/User' },
                              token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' }
                            }
                          }
                        }
                      }
                    }
                  }
                },
                '401': { $ref: '#/components/responses/Unauthorized' }
              }
            }
          },
          '/api/auth/register': {
            post: {
              tags: ['Authentication'],
              summary: 'User registration by invitation',
              description: 'Register a new user using an invitation',
              requestBody: {
                required: true,
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        email: { type: 'string', format: 'email' },
                        password: { type: 'string', minLength: 8 },
                        name: { type: 'string', minLength: 2, maxLength: 100 },
                        invitationId: { type: 'string' }
                      },
                      required: ['email', 'password', 'name', 'invitationId']
                    }
                  }
                }
              },
              responses: {
                '201': {
                  description: 'Registration successful',
                  content: {
                    'application/json': {
                      schema: {
                        type: 'object',
                        properties: {
                          ok: { type: 'boolean', example: true },
                          data: {
                            type: 'object',
                            properties: {
                              user: { $ref: '#/components/schemas/User' },
                              token: { type: 'string' }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          '/api/auth/me': {
            get: {
              tags: ['Authentication'],
              summary: 'Get current user info',
              description: 'Retrieve current authenticated user information',
              security: [{ bearerAuth: [] }],
              responses: {
                '200': {
                  description: 'User information retrieved successfully',
                  content: {
                    'application/json': {
                      schema: {
                        type: 'object',
                        properties: {
                          ok: { type: 'boolean', example: true },
                          data: { $ref: '#/components/schemas/User' }
                        }
                      }
                    }
                  }
                },
                '401': { $ref: '#/components/responses/Unauthorized' }
              }
            }
          }
        },
        components: {
          securitySchemes: {
            bearerAuth: {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT'
            }
          },
          schemas: {
            User: {
              type: 'object',
              properties: {
                id: { type: 'string', example: 'user_123' },
                email: { type: 'string', format: 'email', example: 'user@example.com' },
                name: { type: 'string', example: 'John Doe' },
                role: { type: 'string', enum: ['SUPERADMIN', 'ADMIN', 'RESIDENT'], example: 'RESIDENT' },
                communityId: { type: 'string', example: 'community_123' },
                unitId: { type: 'string', example: 'unit_123' },
                isActive: { type: 'boolean', example: true },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' }
              }
            },
            Community: {
              type: 'object',
              properties: {
                id: { type: 'string', example: 'community_123' },
                name: { type: 'string', example: 'Sunset Apartments' },
                rules: { type: 'string', example: 'Pool hours: 8AM-10PM' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' }
              }
            },
            Unit: {
              type: 'object',
              properties: {
                id: { type: 'string', example: 'unit_123' },
                code: { type: 'string', example: 'A-101' },
                communityId: { type: 'string', example: 'community_123' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' }
              }
            },
            Area: {
              type: 'object',
              properties: {
                id: { type: 'string', example: 'area_123' },
                name: { type: 'string', example: 'Swimming Pool' },
                rules: { type: 'string', example: 'Maximum 6 people per reservation' },
                communityId: { type: 'string', example: 'community_123' },
                bufferMins: { type: 'integer', example: 30 },
                weeklyHourCap: { type: 'integer', example: 4 },
                minAdvanceHours: { type: 'integer', example: 24 },
                maxAdvanceDays: { type: 'integer', example: 60 },
                allowedWeekdays: { type: 'array', items: { type: 'integer' }, example: [1, 2, 3, 4, 5] },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' }
              }
            },
            Reservation: {
              type: 'object',
              properties: {
                id: { type: 'string', example: 'reservation_123' },
                areaId: { type: 'string', example: 'area_123' },
                userId: { type: 'string', example: 'user_123' },
                startAt: { type: 'string', format: 'date-time' },
                endAt: { type: 'string', format: 'date-time' },
                status: { type: 'string', enum: ['PENDING', 'APPROVED', 'CANCELLED'], example: 'APPROVED' },
                notes: { type: 'string', example: 'Birthday party' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' }
              }
            },
            Announcement: {
              type: 'object',
              properties: {
                id: { type: 'string', example: 'announcement_123' },
                title: { type: 'string', example: 'Pool Maintenance' },
                body: { type: 'string', example: 'The pool will be closed for maintenance on Monday.' },
                communityId: { type: 'string', example: 'community_123' },
                audienceType: { type: 'string', enum: ['COMMUNITY', 'TOWER', 'UNIT'], example: 'COMMUNITY' },
                audienceRef: { type: 'string', example: 'unit_123' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' }
              }
            },
            Charge: {
              type: 'object',
              properties: {
                id: { type: 'string', example: 'charge_123' },
                unitId: { type: 'string', example: 'unit_123' },
                concept: { type: 'string', example: 'Monthly Maintenance' },
                amount: { type: 'number', example: 150.00 },
                dueDate: { type: 'string', format: 'date-time' },
                status: { type: 'string', enum: ['PENDING', 'PAID', 'OVERDUE'], example: 'PENDING' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' }
              }
            },
            Payment: {
              type: 'object',
              properties: {
                id: { type: 'string', example: 'payment_123' },
                chargeId: { type: 'string', example: 'charge_123' },
                amount: { type: 'number', example: 150.00 },
                method: { type: 'string', enum: ['TRANSFER', 'CASH', 'CHECK', 'OTHER'], example: 'TRANSFER' },
                receiptUrl: { type: 'string', example: 'https://example.com/receipt.pdf' },
                paidAt: { type: 'string', format: 'date-time' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' }
              }
            },
            Error: {
              type: 'object',
              properties: {
                ok: { type: 'boolean', example: false },
                error: {
                  type: 'object',
                  properties: {
                    code: { type: 'string', example: 'VALIDATION_ERROR' },
                    message: { type: 'string', example: 'Invalid input data' },
                    details: { type: 'object' }
                  }
                }
              }
            }
          },
          responses: {
            Unauthorized: {
              description: 'Unauthorized access',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            },
            Forbidden: {
              description: 'Access forbidden',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            },
            NotFound: {
              description: 'Resource not found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            },
            ValidationError: {
              description: 'Validation error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            }
          }
        },
        tags: [
          {
            name: 'Authentication',
            description: 'User authentication and authorization'
          },
          {
            name: 'Users',
            description: 'User management'
          },
          {
            name: 'Communities',
            description: 'Community management'
          },
          {
            name: 'Units',
            description: 'Unit management'
          },
          {
            name: 'Areas',
            description: 'Common area management'
          },
          {
            name: 'Reservations',
            description: 'Reservation system'
          },
          {
            name: 'Announcements',
            description: 'Community announcements'
          },
          {
            name: 'Charges',
            description: 'Charge management'
          },
          {
            name: 'Payments',
            description: 'Payment processing'
          }
        ]
      }
    } catch (error) {
      console.error('Error reading OpenAPI spec:', error)
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'SPEC_NOT_FOUND',
            message: 'OpenAPI specification not found'
          }
        },
        { status: 404 }
      )
    }

    return NextResponse.json(openApiSpec)
  } catch (error) {
    console.error('Get OpenAPI spec error:', error)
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