import { Op } from 'sequelize';
import { User, Beneficiary } from '../models/index.js';
import logger from '../config/logger.js';

// @desc    Get all beneficiaries for a user
// @route   GET /api/v1/users/:userId/beneficiaries
// @access  Private (User or Admin)
export const getBeneficiaries = async (req, res) => {
  try {
    const { userId } = req.params;

    // Check if user exists
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Authorization: Users can only access their own beneficiaries, admins can access any
    if (req.user.role !== 'admin' && req.user.id !== parseInt(userId, 10)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own beneficiaries',
      });
    }

    const beneficiaries = await Beneficiary.findAll({
      where: { userId },
      order: [['createdAt', 'DESC']],
    });

    // Calculate total allocation
    const totalAllocation = beneficiaries.reduce((sum, beneficiary) => {
      return sum + parseFloat(beneficiary.percentage);
    }, 0);

    res.json({
      success: true,
      data: {
        beneficiaries,
        totalAllocation: parseFloat(totalAllocation.toFixed(2)),
        isComplete: Math.abs(totalAllocation - 100) < 0.01, // Allow for floating point precision
      },
    });
  } catch (error) {
    logger.error('Get beneficiaries error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving beneficiaries',
    });
  }
};

// @desc    Create new beneficiary
// @route   POST /api/v1/users/:userId/beneficiaries
// @access  Private (User or Admin)
export const createBeneficiary = async (req, res) => {
  try {
    const { userId } = req.params;
    const {
      fullName, email, dateOfBirth, relationship, percentage,
    } = req.body;

    // Check if user exists
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Authorization: Users can only create beneficiaries for themselves, admins can for any
    if (req.user.role !== 'admin' && req.user.id !== parseInt(userId, 10)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only manage your own beneficiaries',
      });
    }

    // Check if email is unique for this user (if provided)
    if (email) {
      const existingBeneficiary = await Beneficiary.findOne({
        where: {
          userId,
          email: email.toLowerCase(),
        },
      });

      if (existingBeneficiary) {
        return res.status(400).json({
          success: false,
          message: 'A beneficiary with this email already exists',
        });
      }
    }

    // Calculate current total allocation
    const currentBeneficiaries = await Beneficiary.findAll({
      where: { userId },
    });

    const currentTotal = currentBeneficiaries.reduce((sum, beneficiary) => {
      return sum + parseFloat(beneficiary.percentage);
    }, 0);

    const newTotal = currentTotal + parseFloat(percentage);

    // Check if new total would exceed 100%
    if (newTotal > 100.01) { // Allow small floating point precision
      return res.status(400).json({
        success: false,
        message: `Total allocation would exceed 100%. Current: ${currentTotal.toFixed(2)}%, Attempting to add: ${percentage}%`,
      });
    }

    // Create beneficiary
    const beneficiary = await Beneficiary.create({
      userId,
      fullName,
      email: email ? email.toLowerCase() : null,
      dateOfBirth,
      relationship,
      percentage,
    });

    logger.info(`New beneficiary created for user ${userId}: ${fullName}`);

    res.status(201).json({
      success: true,
      message: 'Beneficiary created successfully',
      data: beneficiary,
    });
  } catch (error) {
    logger.error('Create beneficiary error:', error);
    
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.errors.map(err => ({
          field: err.path,
          message: err.message,
        })),
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error creating beneficiary',
    });
  }
};

// @desc    Update beneficiary
// @route   PUT /api/v1/beneficiaries/:id
// @access  Private (User or Admin)
export const updateBeneficiary = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      fullName, email, dateOfBirth, relationship, percentage,
    } = req.body;

    const beneficiary = await Beneficiary.findByPk(id);

    if (!beneficiary) {
      return res.status(404).json({
        success: false,
        message: 'Beneficiary not found',
      });
    }

    // Authorization: Users can only update their own beneficiaries, admins can update any
    if (req.user.role !== 'admin' && req.user.id !== beneficiary.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only manage your own beneficiaries',
      });
    }

    // Check if email is unique for this user (if provided and changed)
    if (email && email.toLowerCase() !== beneficiary.email) {
      const existingBeneficiary = await Beneficiary.findOne({
        where: {
          userId: beneficiary.userId,
          email: email.toLowerCase(),
          id: { [Op.ne]: id },
        },
      });

      if (existingBeneficiary) {
        return res.status(400).json({
          success: false,
          message: 'A beneficiary with this email already exists',
        });
      }
    }

    // Check percentage allocation if percentage is being updated
    if (percentage !== undefined && parseFloat(percentage) !== parseFloat(beneficiary.percentage)) {
      const otherBeneficiaries = await Beneficiary.findAll({
        where: {
          userId: beneficiary.userId,
          id: { [Op.ne]: id },
        },
      });

      const otherTotal = otherBeneficiaries.reduce((sum, other) => {
        return sum + parseFloat(other.percentage);
      }, 0);

      const newTotal = otherTotal + parseFloat(percentage);

      if (newTotal > 100.01) { // Allow small floating point precision
        return res.status(400).json({
          success: false,
          message: `Total allocation would exceed 100%. Other beneficiaries: ${otherTotal.toFixed(2)}%, Attempting to set: ${percentage}%`,
        });
      }
    }

    // Update beneficiary
    await beneficiary.update({
      fullName: fullName || beneficiary.fullName,
      email: email ? email.toLowerCase() : beneficiary.email,
      dateOfBirth: dateOfBirth !== undefined ? dateOfBirth : beneficiary.dateOfBirth,
      relationship: relationship || beneficiary.relationship,
      percentage: percentage !== undefined ? percentage : beneficiary.percentage,
    });

    logger.info(`Beneficiary updated: ${beneficiary.fullName} for user ${beneficiary.userId}`);

    res.json({
      success: true,
      message: 'Beneficiary updated successfully',
      data: beneficiary,
    });
  } catch (error) {
    logger.error('Update beneficiary error:', error);
    
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.errors.map(err => ({
          field: err.path,
          message: err.message,
        })),
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error updating beneficiary',
    });
  }
};

// @desc    Delete beneficiary
// @route   DELETE /api/v1/beneficiaries/:id
// @access  Private (User or Admin)
export const deleteBeneficiary = async (req, res) => {
  try {
    const { id } = req.params;

    const beneficiary = await Beneficiary.findByPk(id);

    if (!beneficiary) {
      return res.status(404).json({
        success: false,
        message: 'Beneficiary not found',
      });
    }

    // Authorization: Users can only delete their own beneficiaries, admins can delete any
    if (req.user.role !== 'admin' && req.user.id !== beneficiary.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only manage your own beneficiaries',
      });
    }

    await beneficiary.destroy();

    logger.info(`Beneficiary deleted: ${beneficiary.fullName} for user ${beneficiary.userId}`);

    res.json({
      success: true,
      message: 'Beneficiary deleted successfully',
    });
  } catch (error) {
    logger.error('Delete beneficiary error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting beneficiary',
    });
  }
};

// @desc    Get single beneficiary
// @route   GET /api/v1/beneficiaries/:id
// @access  Private (User or Admin)
export const getBeneficiary = async (req, res) => {
  try {
    const { id } = req.params;

    const beneficiary = await Beneficiary.findByPk(id, {
      include: [{
        model: User,
        as: 'user',
        attributes: ['id', 'firstName', 'lastName', 'email'],
      }],
    });

    if (!beneficiary) {
      return res.status(404).json({
        success: false,
        message: 'Beneficiary not found',
      });
    }

    // Authorization: Users can only view their own beneficiaries, admins can view any
    if (req.user.role !== 'admin' && req.user.id !== beneficiary.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own beneficiaries',
      });
    }

    res.json({
      success: true,
      data: beneficiary,
    });
  } catch (error) {
    logger.error('Get beneficiary error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving beneficiary',
    });
  }
};