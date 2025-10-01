import express from 'express';
import {
  getDashboardOverview,
  getDashboardStats,
  updateDashboardStat,
  getChartData,
  updateChartData,
  getUserDashboard,
  refreshDashboard,
} from '../controllers/dashboardController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { idValidation, handleValidationErrors } from '../middleware/validationMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Dashboard
 *   description: Dashboard data and analytics
 */

/**
 * @swagger
 * /api/v1/dashboard:
 *   get:
 *     summary: Get dashboard overview
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard overview retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     stats:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/DashboardStats'
 *                     charts:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/ChartData'
 *                     recentActivity:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/TimelineEvent'
 */

/**
 * @swagger
 * /api/v1/dashboard/refresh:
 *   post:
 *     summary: Refresh dashboard data
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard data refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 */

/**
 * @swagger
 * /api/v1/dashboard/stats:
 *   get:
 *     summary: Get dashboard statistics
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard statistics retrieved successfully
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
 *                     $ref: '#/components/schemas/DashboardStats'
 */

/**
 * @swagger
 * /api/v1/dashboard/stats/{id}:
 *   put:
 *     summary: Update dashboard statistic (Admin only)
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Dashboard statistic ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               value:
 *                 type: number
 *               category:
 *                 type: string
 *     responses:
 *       200:
 *         description: Dashboard statistic updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       403:
 *         description: Forbidden - Admin access required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /api/v1/dashboard/charts:
 *   get:
 *     summary: Get chart data
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Chart data retrieved successfully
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
 *                     $ref: '#/components/schemas/ChartData'
 */

/**
 * @swagger
 * /api/v1/dashboard/charts/{id}:
 *   put:
 *     summary: Update chart data (Admin only)
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Chart data ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               chartType:
 *                 type: string
 *                 enum: [line, bar, pie, doughnut, area]
 *               label:
 *                 type: string
 *               value:
 *                 type: number
 *               color:
 *                 type: string
 *               category:
 *                 type: string
 *     responses:
 *       200:
 *         description: Chart data updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       403:
 *         description: Forbidden - Admin access required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

// All routes require authentication
router.use(authenticate);

// Dashboard overview
router.get('/', getDashboardOverview);
router.post('/refresh', refreshDashboard);

// Dashboard statistics
router.get('/stats', getDashboardStats);
router.put('/stats/:id', authorize('admin'), idValidation, handleValidationErrors, updateDashboardStat);

// Chart data
router.get('/charts', getChartData);
router.put('/charts/:id', authorize('admin'), idValidation, handleValidationErrors, updateChartData);

// User-specific dashboard
router.get('/user', getUserDashboard);

export default router;
