import express from 'express';
import {
  getBeneficiaries,
  createBeneficiary,
  updateBeneficiary,
  deleteBeneficiary,
  getBeneficiary,
} from '../controllers/beneficiaryController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import {
  beneficiaryValidation,
  updateBeneficiaryValidation,
  userIdValidation,
  beneficiaryIdValidation,
  handleValidationErrors,
} from '../middleware/validationMiddleware.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Beneficiaries
 *   description: Beneficiary management for users
 */

/**
 * @swagger
 * /api/v1/users/{userId}/beneficiaries:
 *   get:
 *     summary: Get all beneficiaries for a user
 *     tags: [Beneficiaries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     responses:
 *       200:
 *         description: Beneficiaries retrieved successfully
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
 *                     beneficiaries:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Beneficiary'
 *                     totalAllocation:
 *                       type: number
 *                       description: Total percentage allocated
 *                     isComplete:
 *                       type: boolean
 *                       description: Whether allocation equals 100%
 *       403:
 *         description: Access denied
 *       404:
 *         description: User not found
 *   post:
 *     summary: Create a new beneficiary
 *     tags: [Beneficiaries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateBeneficiaryRequest'
 *     responses:
 *       201:
 *         description: Beneficiary created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Beneficiary'
 *       400:
 *         description: Validation error or allocation exceeds 100%
 *       403:
 *         description: Access denied
 *       404:
 *         description: User not found
 */

/**
 * @swagger
 * /api/v1/beneficiaries/{id}:
 *   get:
 *     summary: Get a specific beneficiary
 *     tags: [Beneficiaries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Beneficiary ID
 *     responses:
 *       200:
 *         description: Beneficiary retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Beneficiary'
 *       403:
 *         description: Access denied
 *       404:
 *         description: Beneficiary not found
 *   put:
 *     summary: Update a beneficiary
 *     tags: [Beneficiaries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Beneficiary ID
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateBeneficiaryRequest'
 *     responses:
 *       200:
 *         description: Beneficiary updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Beneficiary'
 *       400:
 *         description: Validation error or allocation exceeds 100%
 *       403:
 *         description: Access denied
 *       404:
 *         description: Beneficiary not found
 *   delete:
 *     summary: Delete a beneficiary
 *     tags: [Beneficiaries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Beneficiary ID
 *     responses:
 *       200:
 *         description: Beneficiary deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       403:
 *         description: Access denied
 *       404:
 *         description: Beneficiary not found
 */

// Routes for user's beneficiaries
router.get('/users/:userId/beneficiaries', authenticate, userIdValidation, handleValidationErrors, getBeneficiaries);
router.post('/users/:userId/beneficiaries', authenticate, userIdValidation, beneficiaryValidation, handleValidationErrors, createBeneficiary);

// Routes for individual beneficiaries
router.get('/beneficiaries/:id', authenticate, beneficiaryIdValidation, handleValidationErrors, getBeneficiary);
router.put('/beneficiaries/:id', authenticate, beneficiaryIdValidation, updateBeneficiaryValidation, handleValidationErrors, updateBeneficiary);
router.delete('/beneficiaries/:id', authenticate, beneficiaryIdValidation, handleValidationErrors, deleteBeneficiary);

export default router;