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
        PaymentMode: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'Payment mode ID',
            },
            name: {
              type: 'string',
              description: 'Payment mode name',
              example: 'M-Pesa',
            },
            code: {
              type: 'string',
              description: 'Payment mode code',
              example: 'MPESA',
            },
            description: {
              type: 'string',
              description: 'Payment mode description',
              example: 'Mobile money payment via M-Pesa',
            },
            displayColor: {
              type: 'string',
              description: 'Color for UI display',
              example: '#059669',
            },
            iconClass: {
              type: 'string',
              description: 'CSS icon class',
              example: 'pe-7s-phone',
            },
            sortOrder: {
              type: 'integer',
              description: 'Display order',
              example: 2,
            },
          },
        },
        TransactionType: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'Transaction type ID',
            },
            name: {
              type: 'string',
              description: 'Transaction type name',
              example: 'Share Contribution',
            },
            code: {
              type: 'string',
              description: 'Transaction type code',
              example: 'SHARES',
            },
            description: {
              type: 'string',
              description: 'Transaction type description',
              example: 'Monthly share contributions',
            },
            category: {
              type: 'string',
              enum: ['INCOME', 'EXPENSE', 'TRANSFER'],
              description: 'Transaction category',
              example: 'INCOME',
            },
            affectsBalance: {
              type: 'boolean',
              description: 'Whether this transaction affects account balance',
              example: true,
            },
            displayColor: {
              type: 'string',
              description: 'Color for UI display',
              example: '#3b82f6',
            },
            iconClass: {
              type: 'string',
              description: 'CSS icon class',
              example: 'pe-7s-graph1',
            },
            sortOrder: {
              type: 'integer',
              description: 'Display order',
              example: 1,
            },
          },
        },
        MemberTransaction: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'Transaction ID',
            },
            transactionId: {
              type: 'string',
              description: 'Unique transaction identifier',
              example: 'TXN1728042034ABC123',
            },
            userId: {
              type: 'integer',
              description: 'User ID who made the transaction',
            },
            transactionTypeId: {
              type: 'integer',
              description: 'Transaction type ID',
            },
            paymentModeId: {
              type: 'integer',
              description: 'Payment mode ID',
            },
            amount: {
              type: 'number',
              format: 'decimal',
              description: 'Transaction amount',
              example: 5000.00,
            },
            referenceNumber: {
              type: 'string',
              description: 'External reference number',
              example: 'REF123456789',
            },
            description: {
              type: 'string',
              description: 'Transaction description',
              example: 'Monthly share contribution for October',
            },
            transactionDate: {
              type: 'string',
              format: 'date-time',
              description: 'Transaction date',
            },
            status: {
              type: 'string',
              enum: ['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'],
              description: 'Transaction status',
              example: 'COMPLETED',
            },
            balanceBefore: {
              type: 'number',
              format: 'decimal',
              description: 'Account balance before transaction',
              example: 45000.00,
            },
            balanceAfter: {
              type: 'number',
              format: 'decimal',
              description: 'Account balance after transaction',
              example: 50000.00,
            },
            processedBy: {
              type: 'integer',
              description: 'ID of user who processed the transaction',
            },
            processedAt: {
              type: 'string',
              format: 'date-time',
              description: 'When the transaction was processed',
            },
            notes: {
              type: 'string',
              description: 'Additional notes',
            },
            metadata: {
              type: 'object',
              description: 'Additional transaction data',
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
            user: {
              $ref: '#/components/schemas/User',
            },
            transactionType: {
              $ref: '#/components/schemas/TransactionType',
            },
            paymentMode: {
              $ref: '#/components/schemas/PaymentMode',
            },
          },
        },
        CreateTransactionRequest: {
          type: 'object',
          required: ['user_id', 'transaction_type_id', 'payment_mode_id', 'amount'],
          properties: {
            user_id: {
              type: 'integer',
              minimum: 1,
              description: 'User ID making the transaction',
            },
            transaction_type_id: {
              type: 'integer',
              minimum: 1,
              description: 'Transaction type ID',
            },
            payment_mode_id: {
              type: 'integer',
              minimum: 1,
              description: 'Payment mode ID',
            },
            amount: {
              type: 'number',
              format: 'decimal',
              minimum: 0.01,
              description: 'Transaction amount',
              example: 5000.00,
            },
            reference_number: {
              type: 'string',
              maxLength: 100,
              description: 'External reference number (optional)',
            },
            description: {
              type: 'string',
              maxLength: 1000,
              description: 'Transaction description (optional)',
            },
            transaction_date: {
              type: 'string',
              format: 'date-time',
              description: 'Transaction date (optional, defaults to now)',
            },
            notes: {
              type: 'string',
              maxLength: 1000,
              description: 'Additional notes (optional)',
            },
            metadata: {
              type: 'object',
              description: 'Additional transaction data (optional)',
            },
          },
        },
        UpdateTransactionRequest: {
          type: 'object',
          properties: {
            transaction_type_id: {
              type: 'integer',
              minimum: 1,
              description: 'Transaction type ID (optional)',
            },
            payment_mode_id: {
              type: 'integer',
              minimum: 1,
              description: 'Payment mode ID (optional)',
            },
            amount: {
              type: 'number',
              format: 'decimal',
              minimum: 0.01,
              description: 'Transaction amount (optional)',
            },
            reference_number: {
              type: 'string',
              maxLength: 100,
              description: 'External reference number (optional)',
            },
            description: {
              type: 'string',
              maxLength: 1000,
              description: 'Transaction description (optional)',
            },
            transaction_date: {
              type: 'string',
              format: 'date-time',
              description: 'Transaction date (optional)',
            },
            status: {
              type: 'string',
              enum: ['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'],
              description: 'Transaction status (optional)',
            },
            notes: {
              type: 'string',
              maxLength: 1000,
              description: 'Additional notes (optional)',
            },
            metadata: {
              type: 'object',
              description: 'Additional transaction data (optional)',
            },
          },
        },
        TransactionStats: {
          type: 'object',
          properties: {
            total_transactions: {
              type: 'integer',
              description: 'Total number of transactions',
              example: 25,
            },
            total_income: {
              type: 'number',
              format: 'decimal',
              description: 'Total income amount',
              example: 125000.00,
            },
            total_expense: {
              type: 'number',
              format: 'decimal',
              description: 'Total expense amount',
              example: 15000.00,
            },
            net_amount: {
              type: 'number',
              format: 'decimal',
              description: 'Net amount (income - expense)',
              example: 110000.00,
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