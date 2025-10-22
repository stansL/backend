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
        url: process.env.API_BASE_URL || 'https://app.decagonpride.com',
        description: 'Production server',
      },
      {
        url: 'http://localhost:3000',
        description: 'Development server',
      },
    ],
    tags: [
      {
        name: 'Authentication',
        description: 'User authentication and authorization endpoints',
      },
      {
        name: 'Users',
        description: 'User profile and account management endpoints',
      },
      {
        name: 'Dashboard',
        description: 'Dashboard statistics and overview endpoints',  
      },
      {
        name: 'Kitty Management',
        description: 'Kitty loan management and operations endpoints',
      },
      {
        name: 'Configuration Management',
        description: 'System and notification configuration endpoints',
      },
      {
        name: 'Transactions',
        description: 'Financial transaction management endpoints',
      },
      {
        name: 'Statistics',
        description: 'Statistical reporting and analytics endpoints',
      },
      {
        name: 'Beneficiaries',
        description: 'Beneficiary management endpoints',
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
        // ===== KITTY MANAGEMENT SCHEMAS =====
        KittyConfig: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'Configuration ID',
              example: 1,
            },
            total_cap: {
              type: 'number',
              format: 'decimal',
              description: 'Maximum amount available in the kitty',
              example: 1000000.00,
            },
            current_interest_rate: {
              type: 'number',
              format: 'decimal',
              description: 'Current interest rate as decimal (e.g., 0.025 for 2.5%)',
              example: 0.025,
            },
            default_loan_duration_days: {
              type: 'integer',
              description: 'Default loan duration in days',
              example: 30,
            },
            max_loan_amount: {
              type: 'number',
              format: 'decimal',
              description: 'Maximum loan amount per member',
              example: 100000.00,
            },
            grace_period_days: {
              type: 'integer',
              description: 'Grace period before default',
              example: 3,
            },
            default_block_duration_months: {
              type: 'integer',
              description: 'How long to block defaulters (months)',
              example: 6,
            },
            auto_rollover: {
              type: 'boolean',
              description: 'Allow automatic rollover of loans',
              example: true,
            },
            auto_default: {
              type: 'boolean',
              description: 'Enable automated defaulting of overdue loans',
              example: false,
            },
            is_active: {
              type: 'boolean',
              description: 'Whether configuration is active',
              example: true,
            },
            created_at: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp',
            },
            updated_at: {
              type: 'string',
              format: 'date-time',
              description: 'Last update timestamp',
            },
          },
        },
        MemberLoanStatus: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'Status record ID',
              example: 1,
            },
            user_id: {
              type: 'integer',
              description: 'User ID',
              example: 5,
            },
            is_eligible: {
              type: 'boolean',
              description: 'Current eligibility status',
              example: true,
            },
            blocked_until: {
              type: 'string',
              format: 'date-time',
              description: 'Date until which member is blocked (null if not blocked)',
              nullable: true,
            },
            block_reason: {
              type: 'string',
              enum: ['DEFAULT', 'MANUAL_ADMIN', 'LATE_PAYMENT', 'OTHER'],
              description: 'Reason for blocking',
              nullable: true,
            },
            last_payment_behavior: {
              type: 'string',
              enum: ['EXCELLENT', 'GOOD', 'AVERAGE', 'POOR', 'DEFAULTED'],
              description: 'Assessment of payment behavior',
              example: 'GOOD',
            },
            total_loans_taken: {
              type: 'integer',
              description: 'Total number of loans taken',
              example: 2,
            },
            total_defaults: {
              type: 'integer',
              description: 'Total number of defaults',
              example: 0,
            },
            last_default_date: {
              type: 'string',
              format: 'date-time',
              description: 'Date of last default',
              nullable: true,
            },
            notes: {
              type: 'string',
              description: 'Additional notes',
              example: 'Good payment history',
            },
          },
        },
        KittyLoan: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'Loan record ID',
              example: 1,
            },
            loan_id: {
              type: 'string',
              description: 'Unique loan identifier',
              example: 'KL_2025_001',
            },
            user_id: {
              type: 'integer',
              description: 'Borrower user ID',
              example: 5,
            },
            principal_amount: {
              type: 'number',
              format: 'decimal',
              description: 'Original loan amount',
              example: 50000.00,
            },
            interest_rate: {
              type: 'number',
              format: 'decimal',
              description: 'Interest rate applied to this loan',
              example: 0.025,
            },
            interest_amount: {
              type: 'number',
              format: 'decimal',
              description: 'Total interest amount calculated',
              example: 1250.00,
            },
            total_amount_due: {
              type: 'number',
              format: 'decimal',
              description: 'Principal + Interest',
              example: 51250.00,
            },
            outstanding_principal: {
              type: 'number',
              format: 'decimal',
              description: 'Remaining principal amount',
              example: 25000.00,
            },
            outstanding_interest: {
              type: 'number',
              format: 'decimal',
              description: 'Remaining interest amount',
              example: 0.00,
            },
            total_paid: {
              type: 'number',
              format: 'decimal',
              description: 'Total amount paid so far',
              example: 26250.00,
            },
            disbursement_date: {
              type: 'string',
              format: 'date-time',
              description: 'Date loan was disbursed',
            },
            due_date: {
              type: 'string',
              format: 'date-time',
              description: 'Original due date',
            },
            current_due_date: {
              type: 'string',
              format: 'date-time',
              description: 'Current due date (may change with rollovers)',
            },
            status: {
              type: 'string',
              enum: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER', 'COMPLETED', 'DEFAULTED', 'WRITTEN_OFF'],
              description: 'Current loan status',
              example: 'PARTIALLY_PAID',
            },
            rollover_count: {
              type: 'integer',
              description: 'Number of times loan has been rolled over',
              example: 0,
            },
            is_rollover_eligible: {
              type: 'boolean',
              description: 'Whether loan can be rolled over (interest paid)',
              example: true,
            },
            default_date: {
              type: 'string',
              format: 'date-time',
              description: 'Date loan was marked as defaulted',
              nullable: true,
            },
            completion_date: {
              type: 'string',
              format: 'date-time',
              description: 'Date loan was fully paid',
              nullable: true,
            },
            notes: {
              type: 'string',
              description: 'Additional loan notes',
              example: 'Regular payment schedule',
            },
          },
        },
        LoanRepayment: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'Repayment record ID',
              example: 1,
            },
            repayment_id: {
              type: 'string',
              description: 'Unique repayment identifier',
              example: 'REP_2025_001',
            },
            loan_id: {
              type: 'integer',
              description: 'Associated loan ID',
              example: 1,
            },
            user_id: {
              type: 'integer',
              description: 'Payer user ID',
              example: 5,
            },
            amount: {
              type: 'number',
              format: 'decimal',
              description: 'Total repayment amount',
              example: 26250.00,
            },
            principal_portion: {
              type: 'number',
              format: 'decimal',
              description: 'Amount allocated to principal',
              example: 25000.00,
            },
            interest_portion: {
              type: 'number',
              format: 'decimal',
              description: 'Amount allocated to interest',
              example: 1250.00,
            },
            payment_date: {
              type: 'string',
              format: 'date-time',
              description: 'Date payment was made',
            },
            payment_method: {
              type: 'string',
              enum: ['CASH', 'MOBILE_MONEY', 'BANK_TRANSFER', 'CHEQUE', 'OTHER'],
              description: 'Payment method used',
              example: 'MOBILE_MONEY',
            },
            reference_number: {
              type: 'string',
              description: 'Payment reference (e.g., M-Pesa code)',
              example: 'PH12345678',
            },
            receipt_number: {
              type: 'string',
              description: 'Internal receipt number',
              example: 'RCP001',
            },
            status: {
              type: 'string',
              enum: ['PENDING', 'CONFIRMED', 'REVERSED'],
              description: 'Repayment status',
              example: 'CONFIRMED',
            },
            notes: {
              type: 'string',
              description: 'Payment notes',
              example: 'Partial payment - interest cleared',
            },
          },
        },
        LoanHistory: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'History record ID',
              example: 1,
            },
            loan_id: {
              type: 'integer',
              description: 'Associated loan ID',
              example: 1,
            },
            action: {
              type: 'string',
              enum: ['CREATED', 'DISBURSED', 'PAYMENT_RECEIVED', 'ROLLED_OVER', 'DEFAULTED', 'COMPLETED', 'WRITTEN_OFF'],
              description: 'Action performed',
              example: 'PAYMENT_RECEIVED',
            },
            description: {
              type: 'string',
              description: 'Action description',
              example: 'Partial payment received - 26250.00 KES',
            },
            amount_involved: {
              type: 'number',
              format: 'decimal',
              description: 'Amount involved in this action (if applicable)',
              example: 26250.00,
              nullable: true,
            },
            performed_by: {
              type: 'integer',
              description: 'User who performed the action',
              example: 1,
            },
            created_at: {
              type: 'string',
              format: 'date-time',
              description: 'Action timestamp',
            },
          },
        },
        KittyDashboard: {
          type: 'object',
          properties: {
            kittyConfig: {
              type: 'object',
              properties: {
                totalCap: {
                  type: 'number',
                  format: 'decimal',
                  description: 'Total kitty capacity',
                  example: 1000000.00,
                },
                currentInterestRate: {
                  type: 'number',
                  format: 'decimal',
                  description: 'Current interest rate',
                  example: 0.025,
                },
                availableFunds: {
                  type: 'number',
                  format: 'decimal',
                  description: 'Amount available for new loans',
                  example: 550000.00,
                },
                utilization: {
                  type: 'string',
                  description: 'Utilization percentage as string',
                  example: '45.00',
                },
              },
            },
            loanStats: {
              type: 'object',
              properties: {
                totalActiveLoans: {
                  type: 'integer',
                  description: 'Number of active loans',
                  example: 8,
                },
                totalOutstandingAmount: {
                  type: 'number',
                  format: 'decimal',
                  description: 'Total outstanding loan amount',
                  example: 450000.00,
                },
                totalOverdueLoans: {
                  type: 'integer',
                  description: 'Number of overdue loans',
                  example: 2,
                },
                totalCompletedLoans: {
                  type: 'integer',
                  description: 'Number of completed loans',
                  example: 15,
                },
                totalDefaultedLoans: {
                  type: 'integer',
                  description: 'Number of defaulted loans',
                  example: 1,
                },
                totalMembersWithLoans: {
                  type: 'integer',
                  description: 'Number of members with active loans',
                  example: 6,
                },
                totalBlockedMembers: {
                  type: 'integer',
                  description: 'Number of blocked members',
                  example: 2,
                },
                totalInterestEarned: {
                  type: 'number',
                  format: 'decimal',
                  description: 'Total interest collected from confirmed repayments',
                  example: 12500.00,
                },
              },
            },
          },
        },
        KittyDashboardLegacy: {
          type: 'object',
          properties: {
            total_members: {
              type: 'integer',
              description: 'Total eligible members',
              example: 45,
            },
            blocked_members: {
              type: 'integer',
              description: 'Number of blocked members',
              example: 2,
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