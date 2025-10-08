import { Op } from 'sequelize';
import {
  User, TodoTask, SupportTicket,
} from '../models/index.js';
import logger from '../config/logger.js';

// @desc    Get all users
// @route   GET /api/v1/users
// @access  Private (Admin)
export const getUsers = async (req, res) => {
  try {
    const {
      page = 1, limit = 10, search, role,
    } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = { isActive: true };

    if (search) {
      whereClause[Op.or] = [
        { firstName: { [Op.like]: `%${search}%` } },
        { lastName: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { department: { [Op.like]: `%${search}%` } },
        { nationalId: { [Op.like]: `%${search}%` } },
        { phoneNumber: { [Op.like]: `%${search}%` } },
      ];
    }

    if (role) {
      whereClause.role = role;
    }

    const { count, rows: users } = await User.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10),
      order: [['createdAt', 'DESC']],
    });

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page: parseInt(page, 10),
          limit: parseInt(limit, 10),
          total: count,
          pages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    logger.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching users',
    });
  }
};

// @desc    Get user by ID
// @route   GET /api/v1/users/:id
// @access  Private
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id, {
      include: [
        {
          model: TodoTask,
          as: 'todos',
          limit: 5,
          order: [['createdAt', 'DESC']],
        },
        {
          model: SupportTicket,
          as: 'tickets',
          limit: 5,
          order: [['createdAt', 'DESC']],
        },
      ],
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    logger.error('Get user by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user',
    });
  }
};

// @desc    Update user
// @route   PUT /api/v1/users/:id
// @access  Private (Admin)
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      firstName, lastName, email, role, isActive, nationalId, phoneNumber, department,
    } = req.body;

    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Check if email is being changed and if it's already taken by another user
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ 
        where: { 
          email, 
          id: { [Op.ne]: id } // Exclude current user
        } 
      });
      
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email address is already in use by another user',
          errors: [{ path: 'email', message: 'Email address is already in use' }]
        });
      }
    }

    // Check if nationalId is being changed and if it's already taken by another user
    if (nationalId && nationalId !== user.nationalId) {
      const existingUser = await User.findOne({ 
        where: { 
          nationalId, 
          id: { [Op.ne]: id } // Exclude current user
        } 
      });
      
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'National ID is already in use by another user',
          errors: [{ path: 'nationalId', message: 'National ID is already in use' }]
        });
      }
    }

    await user.update({
      firstName: firstName || user.firstName,
      lastName: lastName || user.lastName,
      email: email || user.email,
      role: role || user.role,
      isActive: isActive !== undefined ? isActive : user.isActive,
      nationalId: nationalId !== undefined ? nationalId : user.nationalId,
      phoneNumber: phoneNumber !== undefined ? phoneNumber : user.phoneNumber,
      department: department !== undefined ? department : user.department,
    });

    logger.info(`User updated: ${user.email} by ${req.user.email}`);

    // Emit real-time user update event
    if (req.io) {
      req.io.emit('user-updated', {
        type: 'user-update',
        userId: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        timestamp: new Date().toISOString(),
        updatedBy: req.user.firstName + ' ' + req.user.lastName,
      });
    }

    res.json({
      success: true,
      message: 'User updated successfully',
      data: user,
    });
  } catch (error) {
    logger.error('Update user error:', error);
    
    // Handle Sequelize validation errors
    if (error.name === 'SequelizeValidationError') {
      const validationErrors = error.errors.map(err => ({
        path: err.path,
        message: err.message,
      }));
      
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors,
      });
    }
    
    // Handle unique constraint errors
    if (error.name === 'SequelizeUniqueConstraintError') {
      const field = error.errors[0]?.path;
      let message = 'This value is already in use';
      
      if (field === 'email') {
        message = 'Email address is already in use';
      } else if (field === 'nationalId') {
        message = 'National ID is already in use';
      }
      
      return res.status(400).json({
        success: false,
        message,
        errors: [{ path: field, message }],
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Error updating user',
    });
  }
};

// @desc    Delete user (soft delete)
// @route   DELETE /api/v1/users/:id
// @access  Private (Admin)
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    await user.update({ isActive: false });

    logger.info(`User deactivated: ${user.email} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'User deactivated successfully',
    });
  } catch (error) {
    logger.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting user',
    });
  }
};
