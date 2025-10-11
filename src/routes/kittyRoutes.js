import express from 'express';
import kittyController from '../controllers/kittyController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { body, param, query } from 'express-validator';
import { handleValidationErrors } from '../middleware/validationMiddleware.js';

const router = express.Router();

// Middleware shortcuts
const adminOnly = authorize('admin');

/**
 * @swagger
 * tags:
 *   name: Kitty Management
 *   description: Kitty loan management system endpoints
 */

// Apply authentication middleware to all routes
router.use(authenticate);

// GET route for fetching loan repayments
router.get('/loans/:loanId/repayments', [
  param('loanId')
    .isInt({ min: 1 })
    .withMessage('Loan ID must be a positive integer'),
  handleValidationErrors,
], kittyController.getLoanRepayments);

// POST route for creating repayments
router.post('/loans/:loanId/repayments', [
  param('loanId')
    .isInt({ min: 1 })
    .withMessage('Loan ID must be a positive integer'),
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be greater than 0'),
  body('paymentMethod')
    .optional()
    .isString()
    .trim()
    .isUppercase()
    .withMessage('Payment method must be a valid payment mode code'),
  body('referenceNumber')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Reference number must be less than 100 characters'),
  body('notes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Notes must be less than 1000 characters'),
  handleValidationErrors,
], kittyController.recordRepayment);

// ===== KITTY CONFIGURATION ROUTES =====

/**
 * @swagger
 * /api/v1/kitty/config:
 *   get:
 *     summary: Get kitty configuration
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Kitty configuration retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     total_cap:
 *                       type: number
 *                       example: 1000000.00
 *                     current_interest_rate:
 *                       type: number
 *                       example: 0.025
 *                     default_loan_duration_days:
 *                       type: integer
 *                       example: 30
 *                     max_loan_amount:
 *                       type: number
 *                       example: 100000.00
 *                     grace_period_days:
 *                       type: integer
 *                       example: 3
 *                     default_block_duration_months:
 *                       type: integer
 *                       example: 6
 *                     is_active:
 *                       type: boolean
 *                       example: true
 */
router.get('/config', kittyController.getKittyConfig);

/**
 * @swagger
 * /api/v1/kitty/payment-modes:
 *   get:
 *     summary: Get all active payment modes
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Payment modes retrieved successfully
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
 *                   example: "Payment modes retrieved successfully"
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 1
 *                       name:
 *                         type: string
 *                         example: "Cash"
 *                       code:
 *                         type: string
 *                         example: "CASH"
 *                       description:
 *                         type: string
 *                         example: "Physical cash payment"
 *                       displayColor:
 *                         type: string
 *                         example: "#22c55e"
 *                       iconClass:
 *                         type: string
 *                         example: "pe-7s-cash"
 *       500:
 *         description: Server error
 */
router.get('/payment-modes', kittyController.getPaymentModes);

/**
 * @swagger
 * /api/v1/kitty/config:
 *   put:
 *     summary: Update kitty configuration
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               totalCap:
 *                 type: number
 *               currentInterestRate:
 *                 type: number
 *               defaultLoanDurationDays:
 *                 type: integer
 *               maxLoanAmount:
 *                 type: number
 *               gracePeriodDays:
 *                 type: integer
 *               defaultBlockDurationMonths:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Configuration updated successfully
 */
router.put('/config', [
  body('totalCap')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Total cap must be a positive number'),
  body('currentInterestRate')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Interest rate must be between 0 and 1'),
  body('defaultLoanDurationDays')
    .optional()
    .isInt({ min: 1, max: 365 })
    .withMessage('Loan duration must be between 1 and 365 days'),
  body('maxLoanAmount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Max loan amount must be positive'),
  body('gracePeriodDays')
    .optional()
    .isInt({ min: 0, max: 30 })
    .withMessage('Grace period must be between 0 and 30 days'),
  body('defaultBlockDurationMonths')
    .optional()
    .isInt({ min: 1, max: 60 })
    .withMessage('Block duration must be between 1 and 60 months'),
  handleValidationErrors,
], kittyController.updateKittyConfig);

// ===== STRUCTURED CONFIGURATION ROUTES =====

/**
 * @swagger
 * /api/v1/kitty/config/structured:
 *   get:
 *     summary: Get structured kitty configuration
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Structured configuration retrieved successfully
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
 *                   example: "Structured kitty configuration retrieved successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     loanSettings:
 *                       type: object
 *                       properties:
 *                         totalCap:
 *                           type: number
 *                           format: decimal
 *                           example: 500000.00
 *                         currentInterestRate:
 *                           type: number
 *                           format: decimal
 *                           example: 0.025
 *                         minLoanAmount:
 *                           type: number
 *                           format: decimal
 *                           example: 1000.00
 *                         maxLoanAmount:
 *                           type: number
 *                           format: decimal
 *                           example: 50000.00
 *                         defaultLoanDurationDays:
 *                           type: integer
 *                           example: 30
 *                     businessRules:
 *                       type: object
 *                       properties:
 *                         gracePeriodDays:
 *                           type: integer
 *                           example: 3
 *                         defaultBlockDurationMonths:
 *                           type: integer
 *                           example: 6
 *                         maxActiveLoans:
 *                           type: integer
 *                           example: 3
 *                         lateFeePercentage:
 *                           type: number
 *                           format: decimal
 *                           example: 5.00
 *                         allowEarlyRepayment:
 *                           type: boolean
 *                           example: true
 *                         allowPartialPayments:
 *                           type: boolean
 *                           example: true
 *                         requireGuarantor:
 *                           type: boolean
 *                           example: false
 *                         autoRollover:
 *                           type: boolean
 *                           example: false
 *                         autoDefault:
 *                           type: boolean
 *                           example: false
 *                     paymentMethods:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                           name:
 *                             type: string
 *                           enabled:
 *                             type: boolean
 *                     notificationSettings:
 *                       type: object
 *                       properties:
 *                         emailNotifications:
 *                           type: boolean
 *                           example: true
 *                         smsNotifications:
 *                           type: boolean
 *                           example: false
 *                         reminderDays:
 *                           type: integer
 *                           example: 3
 *                         overdueReminderFrequency:
 *                           type: string
 *                           enum: [daily, weekly, monthly]
 *                           example: "weekly"
 *                     systemSettings:
 *                       type: object
 *                       properties:
 *                         currency:
 *                           type: string
 *                           enum: [KSH, USD, EUR, GBP]
 *                           example: "KSH"
 *                         timezone:
 *                           type: string
 *                           example: "Africa/Nairobi"
 *                         dateFormat:
 *                           type: string
 *                           enum: [DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD]
 *                           example: "DD/MM/YYYY"
 *       404:
 *         description: Kitty configuration not found
 *       500:
 *         description: Internal server error
 */
router.get('/config/structured', kittyController.getStructuredKittyConfig);

/**
 * @swagger
 * /api/v1/kitty/config/structured:
 *   put:
 *     summary: Update structured kitty configuration
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               loanSettings:
 *                 type: object
 *                 properties:
 *                   totalCap:
 *                     type: number
 *                     format: decimal
 *                     example: 500000.00
 *                   currentInterestRate:
 *                     type: number
 *                     format: decimal
 *                     example: 0.025
 *                     description: "Interest rate as decimal (0.025 = 2.5%)"
 *                   minLoanAmount:
 *                     type: number
 *                     format: decimal
 *                     example: 1000.00
 *                   maxLoanAmount:
 *                     type: number
 *                     format: decimal
 *                     example: 50000.00
 *                   defaultLoanDurationDays:
 *                     type: integer
 *                     example: 30
 *                     minimum: 1
 *                     maximum: 365
 *               businessRules:
 *                 type: object
 *                 properties:
 *                   gracePeriodDays:
 *                     type: integer
 *                     example: 3
 *                     minimum: 0
 *                     maximum: 30
 *                   defaultBlockDurationMonths:
 *                     type: integer
 *                     example: 6
 *                     minimum: 1
 *                     maximum: 60
 *                   maxActiveLoans:
 *                     type: integer
 *                     example: 3
 *                     minimum: 1
 *                     maximum: 10
 *                   lateFeePercentage:
 *                     type: number
 *                     format: decimal
 *                     example: 5.00
 *                     minimum: 0
 *                     maximum: 100
 *                   allowEarlyRepayment:
 *                     type: boolean
 *                     example: true
 *                   allowPartialPayments:
 *                     type: boolean
 *                     example: true
 *                   requireGuarantor:
 *                     type: boolean
 *                     example: false
 *                   autoRollover:
 *                     type: boolean
 *                     example: false
 *                   autoDefault:
 *                     type: boolean
 *                     example: false
 *     responses:
 *       200:
 *         description: Configuration updated successfully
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
 *                   example: "Structured kitty configuration updated successfully"
 *                 data:
 *                   type: object
 *                   description: "Updated configuration object"
 *       400:
 *         description: Invalid input data
 *       404:
 *         description: Kitty configuration not found
 *       500:
 *         description: Internal server error
 */
router.put('/config/structured', kittyController.updateStructuredKittyConfig);

// ===== NOTIFICATION SETTINGS ROUTES =====

/**
 * @swagger
 * /api/v1/kitty/config/notifications:
 *   get:
 *     summary: Get notification settings
 *     tags: [Configuration Management]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Notification settings retrieved successfully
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
 *                   example: "Notification settings retrieved successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     emailNotifications:
 *                       type: boolean
 *                       example: true
 *                     smsNotifications:
 *                       type: boolean
 *                       example: false
 *                     reminderDays:
 *                       type: integer
 *                       example: 3
 *                       minimum: 1
 *                       maximum: 30
 *                     overdueReminderFrequency:
 *                       type: string
 *                       enum: [daily, weekly, monthly]
 *                       example: "weekly"
 *                     isActive:
 *                       type: boolean
 *                       example: true
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *       404:
 *         description: Notification settings not found
 *       500:
 *         description: Internal server error
 */
router.get('/config/notifications', kittyController.getNotificationSettings);

/**
 * @swagger
 * /api/v1/kitty/config/notifications:
 *   put:
 *     summary: Update notification settings
 *     tags: [Configuration Management]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               emailNotifications:
 *                 type: boolean
 *                 example: true
 *                 description: "Enable or disable email notifications"
 *               smsNotifications:
 *                 type: boolean
 *                 example: false
 *                 description: "Enable or disable SMS notifications"
 *               reminderDays:
 *                 type: integer
 *                 example: 3
 *                 minimum: 1
 *                 maximum: 30
 *                 description: "Number of days before due date to send reminders"
 *               overdueReminderFrequency:
 *                 type: string
 *                 enum: [daily, weekly, monthly]
 *                 example: "weekly"
 *                 description: "Frequency of overdue payment reminders"
 *           example:
 *             emailNotifications: true
 *             smsNotifications: false
 *             reminderDays: 3
 *             overdueReminderFrequency: "weekly"
 *     responses:
 *       200:
 *         description: Notification settings updated successfully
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
 *                   example: "Notification settings updated successfully"
 *                 data:
 *                   type: object
 *                   description: "Updated notification settings object"
 *       400:
 *         description: Invalid input data
 *       404:
 *         description: Notification settings not found
 *       500:
 *         description: Internal server error
 */
router.put('/config/notifications', [
  body('emailNotifications')
    .optional()
    .isBoolean()
    .withMessage('emailNotifications must be a boolean'),
  body('smsNotifications')
    .optional()
    .isBoolean()
    .withMessage('smsNotifications must be a boolean'),
  body('reminderDays')
    .optional()
    .isInt({ min: 1, max: 30 })
    .withMessage('reminderDays must be between 1 and 30'),
  body('overdueReminderFrequency')
    .optional()
    .isIn(['daily', 'weekly', 'monthly'])
    .withMessage('overdueReminderFrequency must be daily, weekly, or monthly'),
  handleValidationErrors,
], kittyController.updateNotificationSettings);

// ===== SYSTEM SETTINGS ROUTES =====

/**
 * @swagger
 * /api/v1/kitty/config/system:
 *   get:
 *     summary: Get system settings
 *     tags: [Configuration Management]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: System settings retrieved successfully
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
 *                   example: "System settings retrieved successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     currency:
 *                       type: string
 *                       enum: [KSH, USD, EUR, GBP]
 *                       example: "KSH"
 *                     timezone:
 *                       type: string
 *                       example: "Africa/Nairobi"
 *                       description: "System timezone identifier"
 *                     dateFormat:
 *                       type: string
 *                       enum: [DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD]
 *                       example: "DD/MM/YYYY"
 *                     isActive:
 *                       type: boolean
 *                       example: true
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *       404:
 *         description: System settings not found
 *       500:
 *         description: Internal server error
 */
router.get('/config/system', kittyController.getSystemSettings);

/**
 * @swagger
 * /api/v1/kitty/config/system:
 *   put:
 *     summary: Update system settings
 *     tags: [Configuration Management]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               currency:
 *                 type: string
 *                 enum: [KSH, USD, EUR, GBP]
 *                 example: "KSH"
 *                 description: "Default system currency"
 *               timezone:
 *                 type: string
 *                 example: "Africa/Nairobi"
 *                 description: "System timezone identifier"
 *               dateFormat:
 *                 type: string
 *                 enum: [DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD]
 *                 example: "DD/MM/YYYY"
 *                 description: "Default date display format"
 *           example:
 *             currency: "KSH"
 *             timezone: "Africa/Nairobi"
 *             dateFormat: "DD/MM/YYYY"
 *     responses:
 *       200:
 *         description: System settings updated successfully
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
 *                   example: "System settings updated successfully"
 *                 data:
 *                   type: object
 *                   description: "Updated system settings object"
 *       400:
 *         description: Invalid input data
 *       404:
 *         description: System settings not found
 *       500:
 *         description: Internal server error
 */
router.put('/config/system', [
  body('currency')
    .optional()
    .isIn(['KSH', 'USD', 'EUR', 'GBP'])
    .withMessage('currency must be KSH, USD, EUR, or GBP'),
  body('timezone')
    .optional()
    .isLength({ min: 1, max: 50 })
    .withMessage('timezone must be between 1 and 50 characters'),
  body('dateFormat')
    .optional()
    .isIn(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'])
    .withMessage('dateFormat must be DD/MM/YYYY, MM/DD/YYYY, or YYYY-MM-DD'),
  handleValidationErrors,
], kittyController.updateSystemSettings);

// ===== DASHBOARD ROUTES =====

/**
 * @swagger
 * /api/v1/kitty/dashboard:
 *   get:
 *     summary: Get kitty dashboard statistics
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/KittyDashboard'
 *       404:
 *         description: Kitty configuration not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/dashboard', kittyController.getKittyDashboard);

// ===== MEMBER ELIGIBILITY ROUTES =====

/**
 * @swagger
 * /api/v1/kitty/members/eligibility:
 *   get:
 *     summary: Get all member eligibility status
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Number of items per page
 *       - in: query
 *         name: eligibilityFilter
 *         schema:
 *           type: string
 *           enum: [all, eligible, blocked, ineligible]
 *         description: Filter by eligibility status
 *     responses:
 *       200:
 *         description: Member eligibility data retrieved successfully
 */
router.get('/members/eligibility', [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('eligibilityFilter')
    .optional()
    .isIn(['all', 'eligible', 'blocked', 'ineligible'])
    .withMessage('Invalid eligibility filter'),
  handleValidationErrors,
], kittyController.getAllMemberEligibility);

/**
 * @swagger
 * /api/v1/kitty/members/{userId}/eligibility:
 *   get:
 *     summary: Get specific member eligibility status
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Member eligibility retrieved successfully
 */
router.get('/members/:userId/eligibility', [
  param('userId')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer'),
  handleValidationErrors,
], kittyController.getMemberEligibility);

/**
 * @swagger
 * /api/v1/kitty/members/{userId}/eligibility:
 *   put:
 *     summary: Update member eligibility status
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               isEligible:
 *                 type: boolean
 *               blockReason:
 *                 type: string
 *                 enum: [DEFAULT, MANUAL_ADMIN, LATE_PAYMENT, OTHER]
 *               blockedUntil:
 *                 type: string
 *                 format: date
 *               lastPaymentBehavior:
 *                 type: string
 *                 enum: [EXCELLENT, GOOD, AVERAGE, POOR, DEFAULTED]
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Member eligibility updated successfully
 */
router.put('/members/:userId/eligibility', [
  param('userId')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer'),
  body('isEligible')
    .optional()
    .isBoolean()
    .withMessage('isEligible must be a boolean'),
  body('blockReason')
    .optional({ nullable: true })
    .custom((value) => {
      if (value === null || value === undefined) return true;
      if (['DEFAULT', 'MANUAL_ADMIN', 'LATE_PAYMENT', 'OTHER'].includes(value)) return true;
      throw new Error('Invalid block reason');
    }),
  body('blockedUntil')
    .optional({ nullable: true })
    .custom((value) => {
      if (value === null || value === undefined) return true;
      if (new Date(value).toString() !== 'Invalid Date') return true;
      throw new Error('blockedUntil must be a valid date');
    }),
  body('lastPaymentBehavior')
    .optional()
    .isIn(['EXCELLENT', 'GOOD', 'AVERAGE', 'POOR', 'DEFAULTED'])
    .withMessage('Invalid payment behavior'),
  body('notes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Notes must be less than 1000 characters'),
  handleValidationErrors,
], kittyController.updateMemberEligibility);

// ===== LOAN MANAGEMENT ROUTES =====

/**
 * @swagger
 * /api/v1/kitty/loans:
 *   get:
 *     summary: Get all loans with filtering and pagination
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [all, active, COMPLETED, DEFAULTED]
 *       - in: query
 *         name: userId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: overdue
 *         schema:
 *           type: string
 *           enum: [all, true, false]
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [ASC, DESC]
 *     responses:
 *       200:
 *         description: Loans retrieved successfully
 */
router.get('/loans', [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('userId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer'),
  query('status')
    .optional()
    .isIn(['all', 'active', 'COMPLETED', 'DEFAULTED'])
    .withMessage('Invalid status filter'),
  query('overdue')
    .optional()
    .isIn(['all', 'true', 'false'])
    .withMessage('Invalid overdue filter'),
  query('sortOrder')
    .optional()
    .isIn(['ASC', 'DESC'])
    .withMessage('Sort order must be ASC or DESC'),
  handleValidationErrors,
], kittyController.getLoans);

/**
 * @swagger
 * /api/v1/kitty/loans:
 *   post:
 *     summary: Create a new loan
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - user_id
 *               - principal_amount
 *             properties:
 *               user_id:
 *                 type: integer
 *                 description: ID of the member taking the loan
 *                 example: 1
 *               principal_amount:
 *                 type: number
 *                 format: decimal
 *                 description: Loan amount requested
 *                 example: 50000.00
 *               disbursement_date:
 *                 type: string
 *                 format: date
 *                 description: Date when loan should be disbursed (defaults to today)
 *                 example: "2025-01-09"
 *               disbursement_method:
 *                 type: string
 *                 enum: [CASH, BANK_TRANSFER, MOBILE_MONEY, CHEQUE, OTHER]
 *                 description: Method of disbursement
 *                 example: "MOBILE_MONEY"
 *               notes:
 *                 type: string
 *                 description: Additional notes about the loan
 *                 example: "Emergency medical loan"
 *     responses:
 *       201:
 *         description: Loan created successfully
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
 *                   example: "Loan created successfully"
 *                 data:
 *                   type: object
 *                   description: Created loan details with borrower information
 *       400:
 *         description: Validation error or business rule violation
 *       404:
 *         description: Member or configuration not found
 *       503:
 *         description: Service temporarily unavailable (high load or transaction conflict)
 */
router.post('/loans', [
  body('user_id')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer'),
  body('principal_amount')
    .isFloat({ min: 0.01 })
    .withMessage('Principal amount must be greater than 0'),
  body('disbursement_date')
    .optional()
    .isISO8601()
    .withMessage('Disbursement date must be a valid date'),
  body('disbursement_method')
    .optional()
    .isString()
    .trim()
    .isUppercase()
    .withMessage('Disbursement method must be a valid payment mode code'),
  body('notes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Notes must be less than 1000 characters'),
  handleValidationErrors,
], kittyController.createLoan); // Unified controller with optimized transaction handling

/**
 * @swagger
 * /api/v1/kitty/loans/{loanId}:
 *   get:
 *     summary: Get loan details
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: loanId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Loan details retrieved successfully
 */
router.get('/loans/:loanId', [
  param('loanId')
    .isInt({ min: 1 })
    .withMessage('Loan ID must be a positive integer'),
  handleValidationErrors,
], kittyController.getLoan);

// ===== REPAYMENT ROUTES =====

/**
 * @swagger
 * /api/v1/kitty/loans/{loanId}/repayments:
 *   get:
 *     summary: Get all repayments for a loan
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: loanId
 *         required: true
 *         schema:
 *           type: integer
 *           description: The loan ID (database primary key)
 *     responses:
 *       200:
 *         description: Loan repayments retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       loanId:
 *                         type: integer
 *                       amount:
 *                         type: number
 *                       principalPortion:
 *                         type: number
 *                       interestPortion:
 *                         type: number
 *                       paymentDate:
 *                         type: string
 *                         format: date-time
 *                       paymentMethod:
 *                         type: string
 *                       referenceNumber:
 *                         type: string
 *                       status:
 *                         type: string
 *                       processor:
 *                         type: object
 *                 meta:
 *                   type: object
 *                   properties:
 *                     loanId:
 *                       type: integer
 *                     totalRepayments:
 *                       type: integer
 *                     totalAmount:
 *                       type: number
 *       404:
 *         description: Loan not found
 *       500:
 *         description: Internal server error
 *   post:
 *     summary: Record a loan repayment
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: loanId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *             properties:
 *               amount:
 *                 type: number
 *               paymentMethod:
 *                 type: string
 *                 enum: [CASH, MOBILE_MONEY, BANK_TRANSFER, CHEQUE, OTHER]
 *               referenceNumber:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Repayment recorded successfully
 */
router.post('/loans/:loanId/repayments', [
  param('loanId')
    .isInt({ min: 1 })
    .withMessage('Loan ID must be a positive integer'),
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be greater than 0'),
  body('paymentMethod')
    .optional()
    .isIn(['CASH', 'MOBILE_MONEY', 'BANK_TRANSFER', 'CHEQUE', 'OTHER'])
    .withMessage('Invalid payment method'),
  body('referenceNumber')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Reference number must be less than 100 characters'),
  body('notes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Notes must be less than 1000 characters'),
  handleValidationErrors,
], kittyController.recordRepayment);

// ===== LOAN LIFECYCLE ROUTES =====

/**
 * @swagger
 * /api/v1/kitty/loans/{loanId}/rollover:
 *   post:
 *     summary: Rollover a loan
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: loanId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Loan rolled over successfully
 */
router.post('/loans/:loanId/rollover', [
  param('loanId')
    .isInt({ min: 1 })
    .withMessage('Loan ID must be a positive integer'),
  body('notes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Notes must be less than 1000 characters'),
  handleValidationErrors,
], kittyController.rolloverLoan);

/**
 * @swagger
 * /api/v1/kitty/loans/{loanId}/default:
 *   post:
 *     summary: Mark loan as defaulted
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: loanId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Loan marked as defaulted successfully
 */
router.post('/loans/:loanId/default', [
  param('loanId')
    .isInt({ min: 1 })
    .withMessage('Loan ID must be a positive integer'),
  body('reason')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Reason must be less than 500 characters'),
  body('notes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Notes must be less than 1000 characters'),
  handleValidationErrors,
], kittyController.markLoanAsDefault);

// ===== REPORTING ROUTES =====

/**
 * @swagger
 * /api/v1/kitty/reports/overdue:
 *   get:
 *     summary: Get overdue loans report
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: gracePeriod
 *         schema:
 *           type: boolean
 *         description: Consider grace period
 *     responses:
 *       200:
 *         description: Overdue loans report retrieved successfully
 */
router.get('/reports/overdue', [
  query('gracePeriod')
    .optional()
    .isBoolean()
    .withMessage('Grace period must be a boolean'),
  handleValidationErrors,
], kittyController.getOverdueLoans);

/**
 * @swagger
 * /api/v1/kitty/reports:
 *   get:
 *     summary: Get comprehensive kitty reports
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: reportType
 *         schema:
 *           type: string
 *           enum: [summary, detailed]
 *     responses:
 *       200:
 *         description: Reports generated successfully
 */
router.get('/reports', [
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date'),
  query('reportType')
    .optional()
    .isIn(['summary', 'detailed'])
    .withMessage('Report type must be summary or detailed'),
  handleValidationErrors,
], kittyController.getKittyReports);

/**
 * @swagger
 * /api/v1/kitty/reports/auto-default:
 *   get:
 *     summary: Get auto-default analytics and reports
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Auto-default reports generated successfully
 */
router.get('/reports/auto-default', [
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date'),
  handleValidationErrors,
], kittyController.getAutoDefaultReports);

// ===== AUTO-DEFAULT MANAGEMENT ROUTES =====

/**
 * @swagger
 * /api/v1/kitty/auto-default/trigger:
 *   post:
 *     summary: Manually trigger auto-default check (Admin only)
 *     tags: [Kitty - Auto-Default]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Auto-default check triggered successfully
 *       500:
 *         description: Server error
 */
router.post('/auto-default/trigger', adminOnly, kittyController.triggerAutoDefault);

/**
 * @swagger
 * /api/v1/kitty/auto-default/stats:
 *   get:
 *     summary: Get auto-default scheduler statistics
 *     tags: [Kitty - Auto-Default]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Statistics retrieved successfully
 */
router.get('/auto-default/stats', adminOnly, kittyController.getAutoDefaultStats);

/**
 * @swagger
 * /api/v1/kitty/auto-default/pending-review:
 *   get:
 *     summary: Get loans pending manual review for default
 *     tags: [Kitty - Auto-Default]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Pending loans retrieved successfully
 */
router.get('/auto-default/pending-review', adminOnly, kittyController.getPendingDefaultLoans);

/**
 * @swagger
 * /api/v1/kitty/loans/{loanId}/approve-default:
 *   post:
 *     summary: Approve pending default (admin confirms auto-default)
 *     tags: [Kitty - Auto-Default]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: loanId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Default approved successfully
 */
router.post('/loans/:loanId/approve-default', adminOnly, kittyController.approvePendingDefault);

/**
 * @swagger
 * /api/v1/kitty/loans/{loanId}/reject-default:
 *   post:
 *     summary: Reject pending default (grant extension)
 *     tags: [Kitty - Auto-Default]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: loanId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *               newDueDate:
 *                 type: string
 *                 format: date
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Default rejected successfully
 */
router.post('/loans/:loanId/reject-default', adminOnly, kittyController.rejectPendingDefault);

/**
 * @swagger
 * /api/v1/kitty/members/{userId}/auto-default-exemption:
 *   put:
 *     summary: Toggle member exemption from auto-default
 *     tags: [Kitty - Auto-Default]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - exempt
 *             properties:
 *               exempt:
 *                 type: boolean
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Exemption updated successfully
 */
router.put('/members/:userId/auto-default-exemption', adminOnly, kittyController.toggleMemberAutoDefaultExemption);

/**
 * @swagger
 * /api/v1/kitty/loans/{loanId}/auto-default-exemption:
 *   put:
 *     summary: Toggle loan exemption from auto-default
 *     tags: [Kitty - Auto-Default]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: loanId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - exempt
 *             properties:
 *               exempt:
 *                 type: boolean
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Exemption updated successfully
 */
router.put('/loans/:loanId/auto-default-exemption', adminOnly, kittyController.toggleLoanAutoDefaultExemption);

// ===== MEMBER LOAN PROFILE ROUTES =====

/**
 * @swagger
 * /api/kitty/member/eligibility/detailed:
 *   get:
 *     summary: Get detailed eligibility information for the logged-in member
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Detailed eligibility information retrieved successfully
 *       404:
 *         description: Member status not found
 */
router.get('/member/eligibility/detailed', kittyController.getMemberEligibilityDetailed);

/**
 * @swagger
 * /api/kitty/member/loans/history:
 *   get:
 *     summary: Get loan history for the logged-in member with pagination
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, APPROVED, DISBURSED, ACTIVE, OVERDUE, COMPLETED, DEFAULTED, REJECTED, CANCELLED]
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           default: createdAt
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [ASC, DESC]
 *           default: DESC
 *     responses:
 *       200:
 *         description: Loan history retrieved successfully
 */
router.get('/member/loans/history', [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('status')
    .optional()
    .isIn(['PENDING', 'APPROVED', 'DISBURSED', 'ACTIVE', 'OVERDUE', 'COMPLETED', 'DEFAULTED', 'REJECTED', 'CANCELLED'])
    .withMessage('Invalid status value'),
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid ISO 8601 date'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid ISO 8601 date'),
  query('sortBy')
    .optional()
    .isString()
    .withMessage('Sort by must be a string'),
  query('sortOrder')
    .optional()
    .isIn(['ASC', 'DESC'])
    .withMessage('Sort order must be ASC or DESC'),
  handleValidationErrors,
], kittyController.getMemberLoanHistory);

/**
 * @swagger
 * /api/kitty/member/loans/calculate:
 *   post:
 *     summary: Calculate loan details (interest, repayment amount, etc.)
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - loanAmount
 *               - duration
 *             properties:
 *               loanAmount:
 *                 type: number
 *                 minimum: 0.01
 *               duration:
 *                 type: integer
 *                 minimum: 1
 *               durationUnit:
 *                 type: string
 *                 enum: [MONTHS, WEEKS]
 *                 default: MONTHS
 *     responses:
 *       200:
 *         description: Loan calculation completed successfully
 *       400:
 *         description: Invalid input parameters
 */
router.post('/member/loans/calculate', [
  body('loanAmount')
    .isFloat({ min: 0.01 })
    .withMessage('Loan amount must be greater than 0'),
  body('duration')
    .isInt({ min: 1 })
    .withMessage('Duration must be a positive integer'),
  body('durationUnit')
    .optional()
    .isIn(['MONTHS', 'WEEKS'])
    .withMessage('Duration unit must be MONTHS or WEEKS'),
  handleValidationErrors,
], kittyController.calculateLoanDetails);

/**
 * @swagger
 * /api/kitty/member/loans/apply:
 *   post:
 *     summary: Apply for a loan (member-initiated)
 *     tags: [Kitty Management]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - loanAmount
 *               - duration
 *               - purpose
 *             properties:
 *               loanAmount:
 *                 type: number
 *                 minimum: 0.01
 *               duration:
 *                 type: integer
 *                 minimum: 1
 *               durationUnit:
 *                 type: string
 *                 enum: [MONTHS, WEEKS]
 *                 default: MONTHS
 *               purpose:
 *                 type: string
 *                 minLength: 10
 *                 maxLength: 500
 *     responses:
 *       201:
 *         description: Loan application submitted successfully
 *       400:
 *         description: Invalid input or validation error
 *       403:
 *         description: Member not eligible to apply
 */
router.post('/member/loans/apply', [
  body('loanAmount')
    .isFloat({ min: 0.01 })
    .withMessage('Loan amount must be greater than 0'),
  body('duration')
    .isInt({ min: 1 })
    .withMessage('Duration must be a positive integer'),
  body('durationUnit')
    .optional()
    .isIn(['MONTHS', 'WEEKS'])
    .withMessage('Duration unit must be MONTHS or WEEKS'),
  body('purpose')
    .isString()
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Purpose must be between 10 and 500 characters'),
  handleValidationErrors,
], kittyController.applyForLoanMember);

export default router;
