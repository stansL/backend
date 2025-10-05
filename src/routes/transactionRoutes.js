import express from 'express';
import transactionController from '../controllers/transactionController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validationMiddleware.js';
import { body, param, query } from 'express-validator';

const router = express.Router();

// Authentication middleware for all routes
router.use(authenticate);

// Validation rules
const createTransactionValidation = [
  body('user_id')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer'),
  body('transaction_type_id')
    .isInt({ min: 1 })
    .withMessage('Transaction type ID must be a positive integer'),
  body('payment_mode_id')
    .isInt({ min: 1 })
    .withMessage('Payment mode ID must be a positive integer'),
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be a positive number'),
  body('reference_number')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Reference number must not exceed 100 characters'),
  body('description')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  body('transaction_date')
    .optional()
    .isISO8601()
    .withMessage('Transaction date must be a valid date'),
  body('notes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Notes must not exceed 1000 characters'),
  body('metadata')
    .optional()
    .isObject()
    .withMessage('Metadata must be a valid JSON object'),
];

const updateTransactionValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Transaction ID must be a positive integer'),
  body('transaction_type_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Transaction type ID must be a positive integer'),
  body('payment_mode_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Payment mode ID must be a positive integer'),
  body('amount')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be a positive number'),
  body('reference_number')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Reference number must not exceed 100 characters'),
  body('description')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  body('transaction_date')
    .optional()
    .isISO8601()
    .withMessage('Transaction date must be a valid date'),
  body('status')
    .optional()
    .isIn(['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'])
    .withMessage('Status must be one of: PENDING, COMPLETED, FAILED, CANCELLED'),
  body('notes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Notes must not exceed 1000 characters'),
  body('metadata')
    .optional()
    .isObject()
    .withMessage('Metadata must be a valid JSON object'),
];

const paginationValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
];

const transactionFilterValidation = [
  query('user_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer'),
  query('transaction_type_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Transaction type ID must be a positive integer'),
  query('payment_mode_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Payment mode ID must be a positive integer'),
  query('status')
    .optional()
    .isIn(['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'])
    .withMessage('Status must be one of: PENDING, COMPLETED, FAILED, CANCELLED'),
  query('start_date')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  query('end_date')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date'),
  query('search')
    .optional()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search term must be between 1 and 100 characters'),
];

/**
 * @swagger
 * /api/v1/transactions/payment-modes:
 *   get:
 *     summary: Get all active payment modes
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of active payment modes
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/PaymentMode'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Payment Modes Routes
router.get('/payment-modes', transactionController.getPaymentModes);

/**
 * @swagger
 * /api/v1/transactions/transaction-types:
 *   get:
 *     summary: Get all active transaction types
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *           enum: [INCOME, EXPENSE, TRANSFER]
 *         description: Filter by transaction category
 *     responses:
 *       200:
 *         description: List of active transaction types
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/TransactionType'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Transaction Types Routes
router.get('/transaction-types', 
  query('category')
    .optional()
    .isIn(['INCOME', 'EXPENSE', 'TRANSFER'])
    .withMessage('Category must be one of: INCOME, EXPENSE, TRANSFER'),
  handleValidationErrors,
  transactionController.getTransactionTypes,
);

/**
 * @swagger
 * /api/v1/transactions:
 *   get:
 *     summary: Get transactions with filtering and pagination
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: user_id
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Filter by user ID
 *       - in: query
 *         name: payment_mode_id
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Filter by payment mode
 *       - in: query
 *         name: transaction_type_id
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Filter by transaction type
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, COMPLETED, FAILED, CANCELLED]
 *         description: Filter by transaction status
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter transactions from this date
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter transactions until this date
 *       - in: query
 *         name: min_amount
 *         schema:
 *           type: number
 *           minimum: 0
 *         description: Filter by minimum amount
 *       - in: query
 *         name: max_amount
 *         schema:
 *           type: number
 *           minimum: 0
 *         description: Filter by maximum amount
 *     responses:
 *       200:
 *         description: List of transactions with pagination
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/MemberTransaction'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     current_page:
 *                       type: integer
 *                     total_pages:
 *                       type: integer
 *                     total_items:
 *                       type: integer
 *                     per_page:
 *                       type: integer
 *                     has_next:
 *                       type: boolean
 *                     has_prev:
 *                       type: boolean
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Transaction Routes
router.get('/', 
  paginationValidation,
  transactionFilterValidation,
  handleValidationErrors,
  transactionController.getTransactions,
);

/**
 * @swagger
 * /api/v1/transactions/stats:
 *   get:
 *     summary: Get transaction statistics
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: user_id
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Filter statistics by user ID
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date for statistics period
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date
 *         description: End date for statistics period
 *     responses:
 *       200:
 *         description: Transaction statistics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/TransactionStats'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/stats',
  query('user_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer'),
  query('start_date')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  query('end_date')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date'),
  handleValidationErrors,
  transactionController.getTransactionStats,
);

/**
 * @swagger
 * /api/v1/transactions/{id}:
 *   get:
 *     summary: Get a specific transaction by ID
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Transaction ID
 *     responses:
 *       200:
 *         description: Transaction details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/MemberTransaction'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Transaction not found
 *       500:
 *         description: Server error
 */
router.get('/:id',
  param('id')
    .isInt({ min: 1 })
    .withMessage('Transaction ID must be a positive integer'),
  handleValidationErrors,
  transactionController.getTransaction,
);

/**
 * @swagger
 * /api/v1/transactions:
 *   post:
 *     summary: Create a new transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateTransactionRequest'
 *     responses:
 *       201:
 *         description: Transaction created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Transaction created successfully"
 *                 data:
 *                   $ref: '#/components/schemas/MemberTransaction'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Referenced resource not found
 *       500:
 *         description: Server error
 */
router.post('/',
  createTransactionValidation,
  handleValidationErrors,
  transactionController.createTransaction,
);

/**
 * @swagger
 * /api/v1/transactions/{id}:
 *   put:
 *     summary: Update a specific transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Transaction ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateTransactionRequest'
 *     responses:
 *       200:
 *         description: Transaction updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Transaction updated successfully"
 *                 data:
 *                   $ref: '#/components/schemas/MemberTransaction'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Transaction not found
 *       500:
 *         description: Server error
 */
router.put('/:id',
  updateTransactionValidation,
  handleValidationErrors,
  transactionController.updateTransaction,
);

/**
 * @swagger
 * /api/v1/transactions/{id}:
 *   delete:
 *     summary: Delete a specific transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Transaction ID
 *     responses:
 *       200:
 *         description: Transaction deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Transaction deleted successfully"
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Transaction not found
 *       500:
 *         description: Server error
 */
router.delete('/:id',
  param('id')
    .isInt({ min: 1 })
    .withMessage('Transaction ID must be a positive integer'),
  handleValidationErrors,
  transactionController.deleteTransaction,
);

export default router;