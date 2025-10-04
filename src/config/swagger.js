import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Decasoft API',
      version: '1.0.0',
      description: 'A comprehensive REST API for the Decasoft Dashboard application',
      contact: {
        name: 'Decasoft Team',
        email: 'support@decasoft.com',
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT',
      },
    },
    servers: [
      {
        url: process.env.API_BASE_URL || 'http://localhost:3000',
        description: 'Development server',
      },
      {
        url: 'https://api.decasoft.com',
        description: 'Production server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter JWT token obtained from login',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'User ID',
            },
            firstName: {
              type: 'string',
              description: 'User first name',
            },
            lastName: {
              type: 'string',
              description: 'User last name',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'User email address',
            },
            role: {
              type: 'string',
              enum: ['admin', 'user', 'manager'],
              description: 'User role',
            },
            avatar: {
              type: 'string',
              description: 'User avatar URL (optional)',
              nullable: true,
            },
            isActive: {
              type: 'boolean',
              description: 'Whether the user is active',
            },
            nationalId: {
              type: 'string',
              description: 'National ID number (optional)',
              nullable: true,
              minLength: 6,
              maxLength: 20,
            },
            phoneNumber: {
              type: 'string',
              description: 'Phone number in Kenyan format +254XXXXXXXXX (optional)',
              nullable: true,
              pattern: '^\\+254\\d{9}$',
            },
            department: {
              type: 'string',
              description: 'User department (optional)',
              nullable: true,
              minLength: 2,
              maxLength: 100,
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'User creation timestamp',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'User last update timestamp',
            },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: {
              type: 'string',
              format: 'email',
              description: 'User email address',
            },
            password: {
              type: 'string',
              minLength: 6,
              description: 'User password',
            },
          },
        },
        RegisterRequest: {
          type: 'object',
          required: ['firstName', 'lastName', 'email', 'password'],
          properties: {
            firstName: {
              type: 'string',
              minLength: 2,
              maxLength: 50,
              description: 'User first name',
            },
            lastName: {
              type: 'string',
              minLength: 2,
              maxLength: 50,
              description: 'User last name',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'User email address',
            },
            password: {
              type: 'string',
              minLength: 6,
              pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$&^!%*?]).*$',
              description: 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character (@, $, &, ^, !, %, *, ?)',
            },
            role: {
              type: 'string',
              enum: ['admin', 'user', 'manager'],
              description: 'User role (optional, defaults to user)',
            },
            nationalId: {
              type: 'string',
              description: 'National ID number (optional)',
              minLength: 6,
              maxLength: 20,
            },
            phoneNumber: {
              type: 'string',
              description: 'Phone number in Kenyan format +254XXXXXXXXX (optional)',
              pattern: '^\\+254\\d{9}$',
            },
            department: {
              type: 'string',
              description: 'User department (optional)',
              minLength: 2,
              maxLength: 100,
            },
          },
        },
        UpdateUserRequest: {
          type: 'object',
          properties: {
            firstName: {
              type: 'string',
              minLength: 2,
              maxLength: 50,
              description: 'User first name (optional)',
            },
            lastName: {
              type: 'string',
              minLength: 2,
              maxLength: 50,
              description: 'User last name (optional)',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'User email address (optional)',
            },
            role: {
              type: 'string',
              enum: ['admin', 'user', 'manager'],
              description: 'User role (optional)',
            },
            nationalId: {
              type: 'string',
              description: 'National ID number (optional)',
              minLength: 6,
              maxLength: 20,
            },
            phoneNumber: {
              type: 'string',
              description: 'Phone number in Kenyan format +254XXXXXXXXX (optional)',
              pattern: '^\\+254\\d{9}$',
            },
            department: {
              type: 'string',
              description: 'User department (optional)',
              minLength: 2,
              maxLength: 100,
            },
            isActive: {
              type: 'boolean',
              description: 'Whether the user is active (optional)',
            },
          },
        },
        ProfileUpdateRequest: {
          type: 'object',
          properties: {
            firstName: {
              type: 'string',
              minLength: 2,
              maxLength: 50,
              description: 'User first name (optional)',
            },
            lastName: {
              type: 'string',
              minLength: 2,
              maxLength: 50,
              description: 'User last name (optional)',
            },
            avatar: {
              type: 'string',
              format: 'url',
              description: 'User avatar URL (optional)',
            },
            nationalId: {
              type: 'string',
              description: 'National ID number (optional)',
              minLength: 6,
              maxLength: 20,
            },
            phoneNumber: {
              type: 'string',
              description: 'Phone number in Kenyan format +254XXXXXXXXX (optional)',
              pattern: '^\\+254\\d{9}$',
            },
            department: {
              type: 'string',
              description: 'User department (optional)',
              minLength: 2,
              maxLength: 100,
            },
          },
        },
        Beneficiary: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'Beneficiary ID',
            },
            userId: {
              type: 'integer',
              description: 'User ID of the beneficiary owner',
            },
            fullName: {
              type: 'string',
              description: 'Beneficiary full name',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Beneficiary email address (optional)',
              nullable: true,
            },
            dateOfBirth: {
              type: 'string',
              format: 'date',
              description: 'Beneficiary date of birth (optional)',
              nullable: true,
            },
            age: {
              type: 'integer',
              description: 'Calculated age from date of birth',
              nullable: true,
            },
            relationship: {
              type: 'string',
              enum: ['spouse', 'child', 'parent', 'sibling', 'other'],
              description: 'Relationship to the user',
            },
            percentage: {
              type: 'number',
              format: 'decimal',
              minimum: 0.01,
              maximum: 100.00,
              description: 'Benefit percentage allocation',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Last update timestamp',
            },
          },
        },
        CreateBeneficiaryRequest: {
          type: 'object',
          required: ['fullName', 'relationship', 'percentage'],
          properties: {
            fullName: {
              type: 'string',
              minLength: 2,
              maxLength: 100,
              description: 'Beneficiary full name',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Beneficiary email address (optional)',
            },
            dateOfBirth: {
              type: 'string',
              format: 'date',
              description: 'Beneficiary date of birth (optional)',
            },
            relationship: {
              type: 'string',
              enum: ['spouse', 'child', 'parent', 'sibling', 'other'],
              description: 'Relationship to the user',
            },
            percentage: {
              type: 'number',
              format: 'decimal',
              minimum: 0.01,
              maximum: 100.00,
              description: 'Benefit percentage allocation',
            },
          },
        },
        UpdateBeneficiaryRequest: {
          type: 'object',
          properties: {
            fullName: {
              type: 'string',
              minLength: 2,
              maxLength: 100,
              description: 'Beneficiary full name (optional)',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Beneficiary email address (optional)',
            },
            dateOfBirth: {
              type: 'string',
              format: 'date',
              description: 'Beneficiary date of birth (optional)',
            },
            relationship: {
              type: 'string',
              enum: ['spouse', 'child', 'parent', 'sibling', 'other'],
              description: 'Relationship to the user (optional)',
            },
            percentage: {
              type: 'number',
              format: 'decimal',
              minimum: 0.01,
              maximum: 100.00,
              description: 'Benefit percentage allocation (optional)',
            },
          },
        },
        AuthResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
            },
            message: {
              type: 'string',
            },
            token: {
              type: 'string',
              description: 'JWT access token',
            },
            user: {
              $ref: '#/components/schemas/User',
            },
          },
        },
        DashboardStats: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
            },
            name: {
              type: 'string',
            },
            value: {
              type: 'number',
            },
            category: {
              type: 'string',
            },
            period: {
              type: 'string',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        ChartData: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
            },
            chartType: {
              type: 'string',
              enum: ['line', 'bar', 'pie', 'doughnut', 'area'],
            },
            label: {
              type: 'string',
            },
            value: {
              type: 'number',
            },
            color: {
              type: 'string',
            },
            category: {
              type: 'string',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        SupportTicket: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
            },
            title: {
              type: 'string',
            },
            description: {
              type: 'string',
            },
            status: {
              type: 'string',
              enum: ['open', 'in_progress', 'resolved', 'closed'],
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high', 'urgent'],
            },
            userId: {
              type: 'integer',
            },
            assignedTo: {
              type: 'integer',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        TodoTask: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
            },
            title: {
              type: 'string',
            },
            description: {
              type: 'string',
            },
            completed: {
              type: 'boolean',
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high'],
            },
            dueDate: {
              type: 'string',
              format: 'date-time',
            },
            userId: {
              type: 'integer',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        TimelineEvent: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
            },
            title: {
              type: 'string',
            },
            description: {
              type: 'string',
            },
            eventType: {
              type: 'string',
              enum: ['info', 'warning', 'success', 'error'],
            },
            userId: {
              type: 'integer',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false,
            },
            message: {
              type: 'string',
            },
            error: {
              type: 'string',
            },
            stack: {
              type: 'string',
              description: 'Error stack trace (development only)',
            },
          },
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true,
            },
            message: {
              type: 'string',
            },
            data: {
              type: 'object',
            },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/routes/*.js', './src/controllers/*.js'], // Path to the API docs
};

const specs = swaggerJSDoc(options);

export { swaggerUi, specs };