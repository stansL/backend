import { 
  KittyConfig, 
  MemberLoanStatus, 
  KittyLoan, 
  LoanRepayment, 
  LoanHistory, 
  User,
  NotificationSettings,
  SystemSettings,
  PaymentMode,
} from '../models/index.js';
import { Op, Transaction } from 'sequelize';
import sequelize from '../config/database.js';
import logger from '../config/logger.js';

// Helper function to calculate additional interest for overdue loans
const calculateAdditionalInterest = (loan) => {
  try {
    const disbursementDate = new Date(loan.disbursementDate);
    const today = new Date();
    
    // Count additional calendar months since disbursement
    // Start from the month after disbursement (original month interest is already included)
    let additionalMonths = 0;
    const currentMonth = new Date(disbursementDate);
    currentMonth.setMonth(currentMonth.getMonth() + 1);
    currentMonth.setDate(1); // First day of next month
    
    while (currentMonth <= today) {
      additionalMonths++;
      currentMonth.setMonth(currentMonth.getMonth() + 1);
    }
    
    // Calculate monthly interest based on principal amount and interest rate
    // Note: interestRate is already stored as a decimal (0.025 = 2.5%), so no need to divide by 100
    const monthlyInterest = loan.principalAmount * loan.interestRate;
    
    // Return additional interest for extra months
    return additionalMonths * monthlyInterest;
  } catch (error) {
    logger.error('Error calculating additional interest:', error);
    return 0;
  }
};

const kittyController = {
  // ===== KITTY CONFIGURATION MANAGEMENT =====
  
  async getKittyConfig(req, res) {
    try {
      const config = await KittyConfig.findOne({
        where: { isActive: true },
        include: [
          { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] },
          { model: User, as: 'updater', attributes: ['id', 'firstName', 'lastName'] },
        ],
      });

      if (!config) {
        return res.status(404).json({
          success: false,
          message: 'Kitty configuration not found',
        });
      }

      res.json({
        success: true,
        data: config,
      });
    } catch (error) {
      logger.error('Error fetching kitty config:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching kitty configuration',
        error: error.message,
      });
    }
  },

  async updateKittyConfig(req, res) {
    try {
      const {
        totalCap,
        currentInterestRate,
        defaultLoanDurationDays,
        maxLoanAmount,
        gracePeriodDays,
        defaultBlockDurationMonths,
      } = req.body;

      const config = await KittyConfig.findOne({
        where: { isActive: true },
      });

      if (!config) {
        return res.status(404).json({
          success: false,
          message: 'Kitty configuration not found',
        });
      }

      await config.update({
        totalCap,
        currentInterestRate,
        defaultLoanDurationDays,
        maxLoanAmount,
        gracePeriodDays,
        defaultBlockDurationMonths,
        updatedBy: req.user.id,
      });

      res.json({
        success: true,
        message: 'Kitty configuration updated successfully',
        data: config,
      });
    } catch (error) {
      logger.error('Error updating kitty config:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating kitty configuration',
        error: error.message,
      });
    }
  },

  // New structured configuration endpoint
  async getStructuredKittyConfig(req, res) {
    try {
      // Import cache service and models dynamically
      const configCache = (await import('../services/configCache.js')).default;

      
      // Check cache first for performance
      const cacheKey = 'structured_config';
      const cachedConfig = configCache.get(cacheKey);
      
      if (cachedConfig) {
        return res.status(200).json({
          success: true,
          message: 'Structured kitty configuration retrieved successfully (cached)',
          data: cachedConfig,
        });
      }
      
      // Fetch all configuration data in parallel for optimal performance
      const [config, notificationSettings, systemSettings, paymentMethods] = await Promise.all([
        KittyConfig.findOne({
          where: { isActive: true },
        }),
        NotificationSettings.findOne({
          where: { isActive: true },
        }),
        SystemSettings.findOne({
          where: { isActive: true },
        }),
        PaymentMode.findAll({
          where: { isActive: true },
          order: [['sortOrder', 'ASC']],
          attributes: ['id', 'name', 'code', 'description', 'displayColor', 'iconClass'],
        }),
      ]);

      if (!config) {
        return res.status(404).json({
          success: false,
          message: 'Kitty configuration not found',
        });
      }

      // Structure the response with live database values
      const structuredConfig = {
        loanSettings: {
          totalCap: config.totalCap,
          currentInterestRate: config.currentInterestRate,
          minLoanAmount: config.minLoanAmount,
          maxLoanAmount: config.maxLoanAmount,
          defaultLoanDurationDays: config.defaultLoanDurationDays,
        },
        businessRules: {
          gracePeriodDays: config.gracePeriodDays,
          defaultBlockDurationMonths: config.defaultBlockDurationMonths,
          maxActiveLoans: config.maxActiveLoans,
          lateFeePercentage: config.lateFeePercentage,
          allowEarlyRepayment: config.allowEarlyRepayment,
          allowPartialPayments: config.allowPartialPayments,
          requireGuarantor: config.requireGuarantor,
          autoRollover: config.autoRollover,
          autoDefault: config.autoDefault,
        },
        paymentMethods: paymentMethods.map(pm => ({
          id: pm.id,
          name: pm.name,
          code: pm.code,
          description: pm.description,
          displayColor: pm.displayColor,
          iconClass: pm.iconClass,
          enabled: true, // Since we're only fetching active ones
        })),
        notificationSettings: notificationSettings ? {
          emailNotifications: notificationSettings.emailNotifications,
          smsNotifications: notificationSettings.smsNotifications,
          reminderDays: notificationSettings.reminderDays,
          overdueReminderFrequency: notificationSettings.overdueReminderFrequency,
        } : {
          // Fallback values if notification settings don't exist
          emailNotifications: true,
          smsNotifications: false,
          reminderDays: 3,
          overdueReminderFrequency: 'weekly',
        },
        systemSettings: systemSettings ? {
          currency: systemSettings.currency,
          timezone: systemSettings.timezone,
          dateFormat: systemSettings.dateFormat,
        } : {
          // Fallback values if system settings don't exist
          currency: 'KSH',
          timezone: 'Africa/Nairobi',
          dateFormat: 'DD/MM/YYYY',
        },
      };

      // Cache the structured configuration for future requests
      configCache.set(cacheKey, structuredConfig);

      res.status(200).json({
        success: true,
        message: 'Structured kitty configuration retrieved successfully',
        data: structuredConfig,
      });
    } catch (error) {
      logger.error('Error fetching structured kitty config:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching structured kitty configuration',
        error: error.message,
      });
    }
  },

  // Update structured configuration endpoint
  async updateStructuredKittyConfig(req, res) {
    try {
      const { loanSettings, businessRules } = req.body;

      // Enhanced configuration validation
      const validationErrors = [];
      
      if (loanSettings) {
        if (loanSettings.minLoanAmount && loanSettings.maxLoanAmount) {
          if (parseFloat(loanSettings.minLoanAmount) >= parseFloat(loanSettings.maxLoanAmount)) {
            validationErrors.push('Minimum loan amount must be less than maximum loan amount');
          }
        }
        if (loanSettings.currentInterestRate) {
          if (loanSettings.currentInterestRate < 0 || loanSettings.currentInterestRate > 1) {
            validationErrors.push('Interest rate must be between 0 and 1 (0% to 100%)');
          }
        }
        if (loanSettings.totalCap && loanSettings.maxLoanAmount) {
          if (parseFloat(loanSettings.maxLoanAmount) > parseFloat(loanSettings.totalCap)) {
            validationErrors.push('Maximum loan amount cannot exceed total cap');
          }
        }
      }

      if (businessRules) {
        if (businessRules.gracePeriodDays && businessRules.gracePeriodDays < 0) {
          validationErrors.push('Grace period days cannot be negative');
        }
        if (businessRules.maxActiveLoans && businessRules.maxActiveLoans < 1) {
          validationErrors.push('Maximum active loans must be at least 1');
        }
        if (businessRules.lateFeePercentage && (businessRules.lateFeePercentage < 0 || businessRules.lateFeePercentage > 100)) {
          validationErrors.push('Late fee percentage must be between 0 and 100');
        }
      }

      if (validationErrors.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Configuration validation failed',
          errors: validationErrors,
        });
      }

      const config = await KittyConfig.findOne({
        where: { isActive: true },
      });

      if (!config) {
        return res.status(404).json({
          success: false,
          message: 'Kitty configuration not found',
        });
      }

      // Prepare update data from structured input
      const updateData = {};
      
      if (loanSettings) {
        if (loanSettings.totalCap !== undefined) updateData.totalCap = loanSettings.totalCap;
        if (loanSettings.currentInterestRate !== undefined) updateData.currentInterestRate = loanSettings.currentInterestRate;
        if (loanSettings.minLoanAmount !== undefined) updateData.minLoanAmount = loanSettings.minLoanAmount;
        if (loanSettings.maxLoanAmount !== undefined) updateData.maxLoanAmount = loanSettings.maxLoanAmount;
        if (loanSettings.defaultLoanDurationDays !== undefined) updateData.defaultLoanDurationDays = loanSettings.defaultLoanDurationDays;
      }

      if (businessRules) {
        if (businessRules.gracePeriodDays !== undefined) updateData.gracePeriodDays = businessRules.gracePeriodDays;
        if (businessRules.defaultBlockDurationMonths !== undefined) updateData.defaultBlockDurationMonths = businessRules.defaultBlockDurationMonths;
        if (businessRules.maxActiveLoans !== undefined) updateData.maxActiveLoans = businessRules.maxActiveLoans;
        if (businessRules.lateFeePercentage !== undefined) updateData.lateFeePercentage = businessRules.lateFeePercentage;
        if (businessRules.allowEarlyRepayment !== undefined) updateData.allowEarlyRepayment = businessRules.allowEarlyRepayment;
        if (businessRules.allowPartialPayments !== undefined) updateData.allowPartialPayments = businessRules.allowPartialPayments;
        if (businessRules.requireGuarantor !== undefined) updateData.requireGuarantor = businessRules.requireGuarantor;
        if (businessRules.autoRollover !== undefined) updateData.autoRollover = businessRules.autoRollover;
        if (businessRules.autoDefault !== undefined) updateData.autoDefault = businessRules.autoDefault;
      }

      // Add updatedBy field
      updateData.updatedBy = req.user?.id || null;

      // Create audit log of changes before updating
      const originalValues = {};
      const changedFields = [];
      
      Object.keys(updateData).forEach(key => {
        if (key !== 'updatedBy' && config[key] !== updateData[key]) {
          originalValues[key] = config[key];
          changedFields.push({
            field: key,
            oldValue: config[key],
            newValue: updateData[key],
          });
        }
      });

      await config.update(updateData);

      // Invalidate configuration cache after update
      const configCache = (await import('../services/configCache.js')).default;
      configCache.invalidate('structured_config');

      // Log configuration changes for audit trail
      if (changedFields.length > 0) {
        logger.info('Kitty configuration updated', {
          userId: req.user?.id,
          userEmail: req.user?.email,
          changedFields,
          timestamp: new Date().toISOString(),
          action: 'STRUCTURED_CONFIG_UPDATE',
        });
      }

      // Emit real-time update via Socket.IO
      const io = req.app.get('socketio');
      if (io) {
        io.emit('config-updated', {
          type: 'kitty-config',
          config,
          changedFields,
          updatedBy: req.user?.email,
          timestamp: new Date().toISOString(),
        });
      }

      res.status(200).json({
        success: true,
        message: 'Structured kitty configuration updated successfully',
        data: config,
      });
    } catch (error) {
      logger.error('Error updating structured kitty config:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating structured kitty configuration',
        error: error.message,
      });
    }
  },

  // ===== NOTIFICATION SETTINGS MANAGEMENT =====

  async getNotificationSettings(req, res) {
    try {
      const settings = await NotificationSettings.findOne({
        where: { isActive: true },
      });

      if (!settings) {
        return res.status(404).json({
          success: false,
          message: 'Notification settings not found',
        });
      }

      res.json({
        success: true,
        message: 'Notification settings retrieved successfully',
        data: settings,
      });
    } catch (error) {
      logger.error('Error fetching notification settings:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching notification settings',
        error: error.message,
      });
    }
  },

  async updateNotificationSettings(req, res) {
    try {
      const { emailNotifications, smsNotifications, reminderDays, overdueReminderFrequency } = req.body;

      const settings = await NotificationSettings.findOne({
        where: { isActive: true },
      });

      if (!settings) {
        return res.status(404).json({
          success: false,
          message: 'Notification settings not found',
        });
      }

      // Prepare update data
      const updateData = {};
      if (emailNotifications !== undefined) updateData.emailNotifications = emailNotifications;
      if (smsNotifications !== undefined) updateData.smsNotifications = smsNotifications;
      if (reminderDays !== undefined) updateData.reminderDays = reminderDays;
      if (overdueReminderFrequency !== undefined) updateData.overdueReminderFrequency = overdueReminderFrequency;
      
      // Add updatedBy field
      updateData.updatedBy = req.user?.id || null;

      // Create audit log of changes
      const changedFields = [];
      Object.keys(updateData).forEach(key => {
        if (key !== 'updatedBy' && settings[key] !== updateData[key]) {
          changedFields.push({
            field: key,
            oldValue: settings[key],
            newValue: updateData[key],
          });
        }
      });

      await settings.update(updateData);

      // Invalidate configuration cache after update
      const configCache = (await import('../services/configCache.js')).default;
      configCache.invalidate('structured_config');

      // Log configuration changes for audit trail
      if (changedFields.length > 0) {
        logger.info('Notification settings updated', {
          userId: req.user?.id,
          userEmail: req.user?.email,
          changedFields,
          timestamp: new Date().toISOString(),
          action: 'NOTIFICATION_SETTINGS_UPDATE',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Notification settings updated successfully',
        data: settings,
      });
    } catch (error) {
      logger.error('Error updating notification settings:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating notification settings',
        error: error.message,
      });
    }
  },

  // ===== SYSTEM SETTINGS MANAGEMENT =====

  async getSystemSettings(req, res) {
    try {
      const settings = await SystemSettings.findOne({
        where: { isActive: true },
      });

      if (!settings) {
        return res.status(404).json({
          success: false,
          message: 'System settings not found',
        });
      }

      res.json({
        success: true,
        message: 'System settings retrieved successfully',
        data: settings,
      });
    } catch (error) {
      logger.error('Error fetching system settings:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching system settings',
        error: error.message,
      });
    }
  },

  async updateSystemSettings(req, res) {
    try {
      const { currency, timezone, dateFormat } = req.body;

      const settings = await SystemSettings.findOne({
        where: { isActive: true },
      });

      if (!settings) {
        return res.status(404).json({
          success: false,
          message: 'System settings not found',
        });
      }

      // Prepare update data
      const updateData = {};
      if (currency !== undefined) updateData.currency = currency;
      if (timezone !== undefined) updateData.timezone = timezone;
      if (dateFormat !== undefined) updateData.dateFormat = dateFormat;
      
      // Add updatedBy field
      updateData.updatedBy = req.user?.id || null;

      // Create audit log of changes
      const changedFields = [];
      Object.keys(updateData).forEach(key => {
        if (key !== 'updatedBy' && settings[key] !== updateData[key]) {
          changedFields.push({
            field: key,
            oldValue: settings[key],
            newValue: updateData[key],
          });
        }
      });

      await settings.update(updateData);

      // Invalidate configuration cache after update
      const configCache = (await import('../services/configCache.js')).default;
      configCache.invalidate('structured_config');

      // Log configuration changes for audit trail
      if (changedFields.length > 0) {
        logger.info('System settings updated', {
          userId: req.user?.id,
          userEmail: req.user?.email,
          changedFields,
          timestamp: new Date().toISOString(),
          action: 'SYSTEM_SETTINGS_UPDATE',
        });
      }

      res.status(200).json({
        success: true,
        message: 'System settings updated successfully',
        data: settings,
      });
    } catch (error) {
      logger.error('Error updating system settings:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating system settings',
        error: error.message,
      });
    }
  },

  // ===== KITTY DASHBOARD & STATS =====
  
  async getKittyDashboard(req, res) {
    try {
      const config = await KittyConfig.findOne({
        where: { isActive: true },
      });

      if (!config) {
        return res.status(404).json({
          success: false,
          message: 'Kitty configuration not found',
        });
      }

      // Get loan statistics
      const [
        totalActiveLoans,
        activeOutstandingAmount,
        pendingDefaultAmount,
        totalOverdueLoans,
        totalCompletedLoans,
        totalDefaultedLoans,
        totalMembersWithActiveLoans,
        totalMembersUnderReview,
        totalBlockedMembers,
        totalLoansUnderReview,
        totalInterestEarned,
      ] = await Promise.all([
        KittyLoan.count({
          where: { status: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'] },
        }),
        // Sum outstanding for active loans
        KittyLoan.sum('outstandingPrincipal', {
          where: { status: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'] },
        }) || 0,
        // Sum outstanding for pending default loans (money still lent out)
        KittyLoan.sum('outstandingPrincipal', {
          where: { status: 'PENDING_DEFAULT' },
        }) || 0,
        KittyLoan.count({
          where: {
            status: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'],
            currentDueDate: { [Op.lt]: new Date() },
          },
        }),
        KittyLoan.count({
          where: { status: 'COMPLETED' },
        }),
        KittyLoan.count({
          where: { status: 'DEFAULTED' },
        }),
        // Count members with active loans (not including pending default)
        KittyLoan.count({
          distinct: true,
          col: 'userId',
          where: { status: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'] },
        }),
        // Count members with loans under review (PENDING_DEFAULT)
        KittyLoan.count({
          distinct: true,
          col: 'userId',
          where: { status: 'PENDING_DEFAULT' },
        }),
        MemberLoanStatus.count({
          where: { blockedUntil: { [Op.gt]: new Date() } },
        }),
        // Count total loans under review
        KittyLoan.count({
          where: { status: 'PENDING_DEFAULT' },
        }),
        LoanRepayment.sum('interestPortion', {
          where: { status: 'CONFIRMED' },
        }) || 0,
      ]);

      // Total outstanding includes both active and pending default loans
      const totalOutstandingAmount = parseFloat(activeOutstandingAmount || 0) + parseFloat(pendingDefaultAmount || 0);
      const availableFunds = parseFloat(config.totalCap) - totalOutstandingAmount;
      const utilization = (totalOutstandingAmount / parseFloat(config.totalCap)) * 100;
      
      // Total members with loans includes both active and under review
      const totalMembersWithLoans = totalMembersWithActiveLoans + totalMembersUnderReview;

      res.json({
        success: true,
        data: {
          kittyConfig: {
            totalCap: config.totalCap,
            currentInterestRate: config.currentInterestRate,
            availableFunds,
            utilization: utilization.toFixed(2),
          },
          loanStats: {
            totalActiveLoans,
            totalOutstandingAmount,
            totalOverdueLoans,
            totalCompletedLoans,
            totalDefaultedLoans,
            totalMembersWithLoans,
            totalMembersWithActiveLoans,
            totalMembersUnderReview,
            totalBlockedMembers,
            totalLoansUnderReview,
            totalInterestEarned,
          },
        },
      });
    } catch (error) {
      logger.error('Error fetching kitty dashboard:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching kitty dashboard',
        error: error.message,
      });
    }
  },

  // ===== MEMBER ELIGIBILITY MANAGEMENT =====
  
  async getMemberEligibility(req, res) {
    try {
      const { userId } = req.params;

      const memberStatus = await MemberLoanStatus.findOne({
        where: { userId },
        include: [
          { model: User, as: 'user', attributes: ['id', 'firstName', 'lastName', 'email'] },
        ],
      });

      if (!memberStatus) {
        return res.status(404).json({
          success: false,
          message: 'Member loan status not found',
        });
      }

      // Check for active loans (including PENDING_DEFAULT)
      const activeLoans = await KittyLoan.count({
        where: {
          userId,
          status: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER', 'PENDING_DEFAULT'],
        },
      });

      // Calculate actual eligibility
      const isCurrentlyBlocked = memberStatus.isCurrentlyBlocked();
      const hasActiveLoan = activeLoans > 0;
      const isEligible = memberStatus.isEligible && !isCurrentlyBlocked && !hasActiveLoan;

      res.json({
        success: true,
        data: {
          ...memberStatus.toJSON(),
          hasActiveLoan,
          isCurrentlyBlocked,
          actualEligibility: isEligible,
          daysUntilUnblocked: memberStatus.getDaysUntilUnblocked(),
        },
      });
    } catch (error) {
      logger.error('Error fetching member eligibility:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching member eligibility',
        error: error.message,
      });
    }
  },

  async getAllMemberEligibility(req, res) {
    try {
      const { page = 1, limit = 50, eligibilityFilter = 'all' } = req.query;
      const offset = (page - 1) * limit;

      const whereClause = {};
      
      if (eligibilityFilter === 'eligible') {
        whereClause.isEligible = true;
        whereClause.blockedUntil = { [Op.or]: [null, { [Op.lt]: new Date() }] };
      } else if (eligibilityFilter === 'blocked') {
        whereClause.blockedUntil = { [Op.gt]: new Date() };
      } else if (eligibilityFilter === 'ineligible') {
        whereClause.isEligible = false;
      }

      const { count, rows } = await MemberLoanStatus.findAndCountAll({
        where: whereClause,
        include: [
          { model: User, as: 'user', attributes: ['id', 'firstName', 'lastName', 'email', 'phoneNumber', 'nationalId'] },
        ],
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [['updatedAt', 'DESC']],
      });

      // Add comprehensive loan status for each member
      const memberIds = rows.map(row => row.userId);
      
      // Get active loans count (including PENDING_DEFAULT to accurately reflect member status)
      const activeLoansCount = await KittyLoan.findAll({
        where: {
          userId: { [Op.in]: memberIds },
          status: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER', 'PENDING_DEFAULT'],
        },
        attributes: ['userId', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
        group: ['userId'],
        raw: true,
      });

      // Get defaulted loans count
      const defaultedLoansCount = await KittyLoan.findAll({
        where: {
          userId: { [Op.in]: memberIds },
          status: 'DEFAULTED',
        },
        attributes: ['userId', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
        group: ['userId'],
        raw: true,
      });

      // Get overdue loans (active loans past due date OR PENDING_DEFAULT status)
      const overdueLoansCount = await KittyLoan.findAll({
        where: {
          userId: { [Op.in]: memberIds },
          [Op.or]: [
            {
              status: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'],
              currentDueDate: { [Op.lt]: new Date() },
            },
            {
              status: 'PENDING_DEFAULT',
            },
          ],
        },
        attributes: ['userId', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
        group: ['userId'],
        raw: true,
      });

      // Get total borrowed amount per member
      const totalBorrowedAmounts = await KittyLoan.findAll({
        where: {
          userId: { [Op.in]: memberIds },
        },
        attributes: [
          'userId',
          [sequelize.fn('SUM', sequelize.col('principal_amount')), 'totalBorrowed'],
        ],
        group: ['userId'],
        raw: true,
      });

      // Get last loan activity (most recent disbursement) per member
      const lastLoanActivity = await KittyLoan.findAll({
        where: {
          userId: { [Op.in]: memberIds },
        },
        attributes: [
          'userId',
          [sequelize.fn('MAX', sequelize.col('disbursement_date')), 'lastLoanDate'],
          [sequelize.fn('MAX', sequelize.col('completion_date')), 'lastCompletionDate'],
        ],
        group: ['userId'],
        raw: true,
      });

      // Get last repayment activity per member
      const lastRepaymentActivity = await LoanRepayment.findAll({
        where: {
          userId: { [Op.in]: memberIds },
        },
        attributes: [
          'userId',
          [sequelize.fn('MAX', sequelize.col('payment_date')), 'lastRepaymentDate'],
        ],
        group: ['userId'],
        raw: true,
      });

      // Create lookup maps
      const activeLoanMap = activeLoansCount.reduce((acc, item) => {
        acc[item.userId] = parseInt(item.count);
        return acc;
      }, {});

      const defaultedLoanMap = defaultedLoansCount.reduce((acc, item) => {
        acc[item.userId] = parseInt(item.count);
        return acc;
      }, {});

      const overdueLoanMap = overdueLoansCount.reduce((acc, item) => {
        acc[item.userId] = parseInt(item.count);
        return acc;
      }, {});

      const totalBorrowedMap = totalBorrowedAmounts.reduce((acc, item) => {
        acc[item.userId] = parseFloat(item.totalBorrowed) || 0;
        return acc;
      }, {});

      // Create lookup maps for activity data
      const loanActivityMap = lastLoanActivity.reduce((acc, item) => {
        acc[item.userId] = {
          lastLoanDate: item.lastLoanDate,
          lastCompletionDate: item.lastCompletionDate,
        };
        return acc;
      }, {});

      const repaymentActivityMap = lastRepaymentActivity.reduce((acc, item) => {
        acc[item.userId] = item.lastRepaymentDate;
        return acc;
      }, {});

      const membersWithStatus = rows.map(member => {
        const activeLoansCount = activeLoanMap[member.userId] || 0;
        const overdueLoansCount = overdueLoanMap[member.userId] || 0;
        const defaultedLoansCount = defaultedLoanMap[member.userId] || 0;
        const totalBorrowed = totalBorrowedMap[member.userId] || 0;

        // Calculate last activity
        const loanActivity = loanActivityMap[member.userId];
        const lastRepaymentDate = repaymentActivityMap[member.userId];
        
        let lastActivityDate = null;
        let lastActivityType = null;
        
        const candidateDates = [];
        
        if (loanActivity?.lastLoanDate) {
          candidateDates.push({
            date: new Date(loanActivity.lastLoanDate),
            type: 'LOAN_DISBURSEMENT',
          });
        }
        
        if (loanActivity?.lastCompletionDate) {
          candidateDates.push({
            date: new Date(loanActivity.lastCompletionDate),
            type: 'LOAN_COMPLETION',
          });
        }
        
        if (lastRepaymentDate) {
          candidateDates.push({
            date: new Date(lastRepaymentDate),
            type: 'REPAYMENT',
          });
        }
        
        if (candidateDates.length > 0) {
          const mostRecent = candidateDates.reduce((latest, current) => 
            current.date > latest.date ? current : latest,
          );
          lastActivityDate = mostRecent.date;
          lastActivityType = mostRecent.type;
        }

        // Calculate enhanced eligibility using new scoring system
        const loanData = {
          activeLoansCount,
          overdueLoansCount,
          defaultedLoansCount,
        };

        const eligibilityScore = member.calculateEligibilityScore(loanData);

        // Define helper variables for compatibility
        const hasActiveLoans = activeLoansCount > 0;
        const actualEligibility = eligibilityScore.isEligible;

        // Calculate repayment rate based on payment behavior and loan performance
        let repaymentRate = null;
        
        // Only calculate repayment rate for members who have actually taken loans
        if (member.totalLoansTaken > 0) {
          repaymentRate = 100; // Start with perfect rate
          
          if (overdueLoansCount > 0) {
            repaymentRate = Math.max(30, 100 - (overdueLoansCount * 20));
          } else {
            switch (member.lastPaymentBehavior) {
            case 'DEFAULTED':
              repaymentRate = 0;
              break;
            case 'POOR':
              repaymentRate = 60;
              break;
            case 'AVERAGE':
              repaymentRate = 75;
              break;
            case 'GOOD':
              repaymentRate = 85;
              break;
            case 'EXCELLENT':
              repaymentRate = 100;
              break;
            default:
              repaymentRate = 80;
            }
          }
        }
        // For members with no loan history, repaymentRate remains null

        return {
          ...member.toJSON(),
          // Legacy fields (maintain compatibility)
          hasActiveLoan: hasActiveLoans,
          isCurrentlyBlocked: member.isCurrentlyBlocked(),
          actualEligibility,
          daysUntilUnblocked: member.getDaysUntilUnblocked(),
          // New enhanced fields
          active_loans_count: activeLoansCount,
          overdue_loans_count: overdueLoansCount,
          defaulted_loans_count: defaultedLoansCount,
          total_borrowed: totalBorrowed,
          repayment_rate: repaymentRate,
          // Activity tracking data
          last_activity_date: lastActivityDate,
          last_activity_type: lastActivityType,
          // Enhanced eligibility data
          eligibility_score: eligibilityScore.score,
          eligibility_level: eligibilityScore.level,
          eligibility_reasons: eligibilityScore.reasons,
        };
      });

      res.json({
        success: true,
        data: membersWithStatus,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count,
          pages: Math.ceil(count / limit),
        },
      });
    } catch (error) {
      logger.error('Error fetching all member eligibility:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching member eligibility data',
        error: error.message,
      });
    }
  },

  async updateMemberEligibility(req, res) {
    try {
      const { userId } = req.params;
      const {
        isEligible,
        blockReason,
        blockedUntil,
        lastPaymentBehavior,
        notes,
      } = req.body;

      const memberStatus = await MemberLoanStatus.findOne({
        where: { userId },
      });

      if (!memberStatus) {
        return res.status(404).json({
          success: false,
          message: 'Member loan status not found',
        });
      }

      await memberStatus.update({
        isEligible,
        blockReason,
        blockedUntil,
        lastPaymentBehavior,
        notes,
        updatedBy: req.user.id,
      });

      // Emit real-time member status update event
      if (req.io) {
        req.io.emit('member-status-updated', {
          type: 'member-update',
          userId: memberStatus.userId,
          isEligible,
          blockReason,
          blockedUntil,
          lastPaymentBehavior,
          timestamp: new Date().toISOString(),
          updatedBy: req.user.firstName + ' ' + req.user.lastName,
        });
      }

      res.json({
        success: true,
        message: 'Member eligibility updated successfully',
        data: memberStatus,
      });
    } catch (error) {
      logger.error('Error updating member eligibility:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating member eligibility',
        error: error.message,
      });
    }
  },

  // ===== LOAN MANAGEMENT =====
  
  /**
   * Create a new loan with optimized transaction handling
   * Uses 3-phase architecture:
   * 1. Validation (no locks)
   * 2. Atomic creation (minimal lock time with performance indexes)
   * 3. Async logging (outside transaction)
   */
  async createLoan(req, res) {
    const startTime = Date.now();
    
    try {
      // Phase 1: Validation (no database locks)
      const {
        user_id: userId,
        principal_amount: principalAmount,
        disbursement_date: requestedDisbursementDate,
        disbursement_method: disbursementMethod,
        notes,
      } = req.body;

      // Get kitty configuration (read-only, no lock)
      const config = await KittyConfig.findOne({
        where: { isActive: true },
      });

      if (!config) {
        return res.status(404).json({
          success: false,
          message: 'Kitty configuration not found',
        });
      }

      // Validate loan amount against config
      if (principalAmount > config.maxLoanAmount) {
        return res.status(400).json({
          success: false,
          message: `Loan amount cannot exceed ${config.maxLoanAmount}`,
        });
      }

      // Validate disbursement date
      const disbursementDate = requestedDisbursementDate ? new Date(requestedDisbursementDate) : new Date();
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      
      if (disbursementDate > today) {
        return res.status(400).json({
          success: false,
          message: 'Disbursement date cannot be in the future',
        });
      }

      // Calculate loan terms
      const interestAmount = parseFloat(principalAmount) * parseFloat(config.currentInterestRate);
      const totalAmountDue = parseFloat(principalAmount) + interestAmount;
      const dueDate = new Date(disbursementDate.getTime() + (config.defaultLoanDurationDays * 24 * 60 * 60 * 1000));

      // Phase 2: Atomic transaction (minimal lock time)
      const transaction = await sequelize.transaction({
        isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED,
      });

      let loan, createdLoanId;

      try {
        // Check member status with lock
        const memberStatus = await MemberLoanStatus.findOne({
          where: { userId },
          lock: Transaction.LOCK.UPDATE,
          transaction,
        });

        if (!memberStatus) {
          await transaction.rollback();
          return res.status(404).json({
            success: false,
            message: 'Member loan status not found',
          });
        }

        // Check if member is blocked
        if (memberStatus.blockedUntil && new Date() < new Date(memberStatus.blockedUntil)) {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: `Member is blocked until ${memberStatus.blockedUntil}`,
          });
        }

        // Check for active loans (including PENDING_DEFAULT to prevent double-borrowing)
        const activeLoanCount = await KittyLoan.count({
          where: {
            userId,
            status: { [Op.in]: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER', 'PENDING_DEFAULT'] },
          },
          transaction,
        });

        if (activeLoanCount > 0) {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: 'Member already has an active loan',
          });
        }

        // Check available funds (including PENDING_DEFAULT as money is still lent out)
        const totalOutstanding = await KittyLoan.sum('outstandingPrincipal', {
          where: {
            status: { [Op.in]: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER', 'PENDING_DEFAULT'] },
          },
          transaction,
        }) || 0;

        const availableFunds = parseFloat(config.totalCap) - parseFloat(totalOutstanding);
        
        if (principalAmount > availableFunds) {
          await transaction.rollback();
          return res.status(400).json({
            success: false,
            message: `Insufficient funds in kitty. Available: ${availableFunds.toFixed(2)}`,
          });
        }

        // Create loan record
        const loanId = KittyLoan.generateLoanId();
        loan = await KittyLoan.create({
          loanId,
          userId,
          principalAmount,
          interestRate: config.currentInterestRate,
          interestAmount,
          totalAmountDue,
          outstandingPrincipal: principalAmount,
          outstandingInterest: interestAmount,
          disbursementDate,
          dueDate,
          currentDueDate: dueDate,
          disbursedBy: req.user.id,
          approvedBy: req.user.id,
          notes,
          metadata: disbursementMethod ? { disbursementMethod } : null,
        }, { transaction });

        createdLoanId = loan.id;

        // Update member statistics
        await memberStatus.update({
          totalLoansTaken: (memberStatus.totalLoansTaken || 0) + 1,
        }, { transaction });

        // Commit transaction (releases all locks)
        await transaction.commit();

        logger.info('Loan created successfully', {
          loanId: loan.loanId,
          userId,
          principalAmount,
          transactionTime: Date.now() - startTime,
        });

      } catch (transactionError) {
        await transaction.rollback();
        throw transactionError;
      }

      // Phase 3: Post-transaction operations (async, no locks held)
      
      // Fetch full loan details with associations
      const createdLoan = await KittyLoan.findByPk(createdLoanId, {
        include: [
          { model: User, as: 'borrower', attributes: ['id', 'firstName', 'lastName', 'email'] },
          { model: User, as: 'disburser', attributes: ['id', 'firstName', 'lastName'] },
        ],
      });

      // Async: Create loan history entries (separate transactions)
      setImmediate(async () => {
        try {
          await LoanHistory.logLoanCreation(
            createdLoanId,
            principalAmount,
            req.user.id,
            { loanId: loan.loanId, userId },
          );

          await LoanHistory.logDisbursement(
            createdLoanId,
            principalAmount,
            req.user.id,
            { method: disbursementMethod || 'SYSTEM', notes },
          );

          logger.info('Loan history logged', { loanId: loan.loanId });
        } catch (historyError) {
          logger.error('Failed to log loan history:', {
            error: historyError.message,
            loanId: loan.loanId,
          });
        }
      });

      // Async: Emit Socket.IO event
      setImmediate(() => {
        try {
          const io = req.app.get('socketio');
          if (io) {
            io.emit('loan-updated', {
              type: 'loan-created',
              loan: createdLoan,
              createdBy: req.user?.email,
              timestamp: new Date().toISOString(),
            });
          }
        } catch (socketError) {
          logger.error('Failed to emit Socket.IO event:', socketError);
        }
      });

      // Return success response
      res.status(201).json({
        success: true,
        message: 'Loan created successfully',
        data: createdLoan,
        metadata: {
          processingTime: Date.now() - startTime,
        },
      });

    } catch (error) {
      logger.error('Error creating loan:', {
        error: error.message,
        stack: error.stack,
        userId: req.body.user_id,
      });
      
      // Handle specific database errors
      if (error.name === 'SequelizeTimeoutError' || error.message.includes('Lock wait timeout')) {
        return res.status(503).json({
          success: false,
          message: 'Service temporarily unavailable due to high load',
          error: 'Please try again in a moment',
        });
      }
      
      if (error.name === 'SequelizeDeadlockError') {
        return res.status(503).json({
          success: false,
          message: 'Transaction conflict detected',
          error: 'Please try again',
        });
      }
      
      res.status(500).json({
        success: false,
        message: 'Error creating loan',
        error: error.message,
      });
    }
  },

  async getLoans(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        status = 'all',
        userId,
        overdue = 'all',
        sortBy = 'disbursementDate',
        sortOrder = 'DESC',
      } = req.query;

      const offset = (page - 1) * limit;
      const whereClause = {};

      // Filter by status
      if (status !== 'all') {
        if (status === 'active') {
          whereClause.status = ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'];
        } else {
          whereClause.status = status.toUpperCase();
        }
      }

      // Filter by user
      if (userId) {
        whereClause.userId = userId;
      }

      // Filter by overdue status
      if (overdue === 'true') {
        whereClause.currentDueDate = { [Op.lt]: new Date() };
        whereClause.status = ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'];
      } else if (overdue === 'false') {
        whereClause.currentDueDate = { [Op.gte]: new Date() };
      }

      const { count, rows } = await KittyLoan.findAndCountAll({
        where: whereClause,
        include: [
          { model: User, as: 'borrower', attributes: ['id', 'firstName', 'lastName', 'email'] },
          { model: User, as: 'disburser', attributes: ['id', 'firstName', 'lastName'] },
          { model: User, as: 'approver', attributes: ['id', 'firstName', 'lastName'] },
        ],
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [[sortBy, sortOrder.toUpperCase()]],
      });

      // Add computed fields
      const loansWithDetails = rows.map(loan => ({
        ...loan.toJSON(),
        isOverdue: loan.isOverdue(),
        daysOverdue: loan.getDaysOverdue(),
        canRollover: loan.canRollover(),
        totalOutstanding: loan.getTotalOutstanding(),
        paymentProgress: loan.getPaymentProgress(),
      }));

      res.json({
        success: true,
        data: loansWithDetails,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count,
          pages: Math.ceil(count / limit),
        },
      });
    } catch (error) {
      logger.error('Error fetching loans:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching loans',
        error: error.message,
      });
    }
  },

  async getLoan(req, res) {
    try {
      const { loanId } = req.params;

      const loan = await KittyLoan.findByPk(loanId, {
        include: [
          { model: User, as: 'borrower', attributes: ['id', 'firstName', 'lastName', 'email'] },
          { model: User, as: 'disburser', attributes: ['id', 'firstName', 'lastName'] },
          { model: User, as: 'approver', attributes: ['id', 'firstName', 'lastName'] },
          {
            model: LoanRepayment,
            as: 'repayments',
            include: [
              { model: User, as: 'processor', attributes: ['id', 'firstName', 'lastName'] },
            ],
            order: [['paymentDate', 'DESC']],
          },
          {
            model: LoanHistory,
            as: 'history',
            include: [
              { model: User, as: 'performer', attributes: ['id', 'firstName', 'lastName'] },
            ],
            order: [['createdAt', 'DESC']],
          },
        ],
      });

      if (!loan) {
        return res.status(404).json({
          success: false,
          message: 'Loan not found',
        });
      }

      res.json({
        success: true,
        data: {
          ...loan.toJSON(),
          isOverdue: loan.isOverdue(),
          daysOverdue: loan.getDaysOverdue(),
          canRollover: loan.canRollover(),
          totalOutstanding: loan.getTotalOutstanding(),
          paymentProgress: loan.getPaymentProgress(),
        },
      });
    } catch (error) {
      logger.error('Error fetching loan details:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching loan details',
        error: error.message,
      });
    }
  },

  // ===== LOAN REPAYMENT MANAGEMENT =====
  
  async recordRepayment(req, res) {
    const transaction = await sequelize.transaction({
      isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED,
    });
    
    try {
      const { loanId } = req.params;
      const {
        amount,
        paymentMethod = 'CASH',
        referenceNumber,
        notes,
      } = req.body;

      // 1. Validate loan exists and is active (with lock for update)
      const loan = await KittyLoan.findByPk(loanId, {
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });

      if (!loan) {
        await transaction.rollback();
        return res.status(404).json({
          success: false,
          message: 'Loan not found',
        });
      }

      if (!['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'].includes(loan.status)) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: 'Cannot make payment on this loan',
        });
      }

      // 2. Validate payment amount
      const totalOutstanding = loan.getTotalOutstanding();
      if (parseFloat(amount) > totalOutstanding || parseFloat(amount) <= 0) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: `Payment amount must be between 0 and ${totalOutstanding}`,
        });
      }

      // 3. Calculate payment allocation (interest first)
      const allocation = LoanRepayment.calculateAllocation(
        amount,
        loan.outstandingInterest,
        loan.outstandingPrincipal,
      );

      // 4. Create repayment record
      const repaymentId = LoanRepayment.generateRepaymentId();
      const repayment = await LoanRepayment.create({
        repaymentId,
        loanId: loan.id,
        userId: loan.userId,
        amount,
        principalPortion: allocation.principalPortion,
        interestPortion: allocation.interestPortion,
        paymentDate: new Date(),
        paymentMethod,
        referenceNumber,
        processedBy: req.user.id,
        notes,
      }, { transaction });

      // 5. Update loan outstanding amounts
      const newOutstandingInterest = Math.max(0, parseFloat(loan.outstandingInterest) - allocation.interestPortion);
      const newOutstandingPrincipal = Math.max(0, parseFloat(loan.outstandingPrincipal) - allocation.principalPortion);
      const newTotalPaid = parseFloat(loan.totalPaid) + parseFloat(amount);

      // 6. Determine new loan status
      let newStatus = loan.status;
      let completionDate = null;
      let isRolloverEligible = false;

      if (newOutstandingPrincipal === 0 && newOutstandingInterest === 0) {
        newStatus = 'COMPLETED';
        completionDate = new Date();
      } else if (newTotalPaid > 0) {
        newStatus = 'PARTIALLY_PAID';
        // Check if interest is fully paid (eligible for rollover)
        if (newOutstandingInterest === 0) {
          isRolloverEligible = true;
        }
      }

      // 7. Update loan
      await loan.update({
        outstandingPrincipal: newOutstandingPrincipal,
        outstandingInterest: newOutstandingInterest,
        totalPaid: newTotalPaid,
        status: newStatus,
        completionDate,
        isRolloverEligible,
      }, { transaction });

      // 8. Update member loan status if completed
      if (newStatus === 'COMPLETED') {
        const memberStatus = await MemberLoanStatus.findOne({
          where: { userId: loan.userId },
          transaction,
          lock: Transaction.LOCK.UPDATE,
        });

        if (memberStatus && memberStatus.lastPaymentBehavior !== 'EXCELLENT') {
          await memberStatus.update({
            lastPaymentBehavior: 'GOOD', // Improve behavior on completion
          }, { transaction });
        }

        // Log completion
        await LoanHistory.logCompletion(loan.id, req.user.id, {
          finalPayment: amount,
          repaymentId,
        }, transaction);
      } else {
        // Log payment
        await LoanHistory.logPayment(loan.id, amount, req.user.id, {
          allocation,
          repaymentId,
          paymentMethod,
        }, transaction);
      }

      await transaction.commit();

      // Fetch updated loan with repayment
      const updatedLoan = await KittyLoan.findByPk(loan.id, {
        include: [
          { model: User, as: 'borrower', attributes: ['id', 'firstName', 'lastName'] },
          {
            model: LoanRepayment,
            as: 'repayments',
            where: { id: repayment.id },
            required: false,
            include: [
              { model: User, as: 'processor', attributes: ['id', 'firstName', 'lastName'] },
            ],
          },
        ],
      });

      // Emit real-time payment event
      if (req.io) {
        req.io.emit('payment-recorded', {
          type: 'payment',
          loanId: loan.id,
          loan: updatedLoan,
          repayment: updatedLoan.repayments[0],
          allocation,
          amount: parseFloat(amount),
          paymentMethod,
          timestamp: new Date().toISOString(),
          processedBy: req.user.firstName + ' ' + req.user.lastName,
        });
      }

      res.json({
        success: true,
        message: 'Payment recorded successfully',
        data: {
          loan: updatedLoan,
          repayment: updatedLoan.repayments[0],
          allocation,
        },
      });
    } catch (error) {
      await transaction.rollback();
      logger.error('Error recording repayment:', error);
      res.status(500).json({
        success: false,
        message: 'Error recording repayment',
        error: error.message,
      });
    }
  },

  async getLoanRepayments(req, res) {
    try {
      const { loanId } = req.params;

      // First verify the loan exists
      const loan = await KittyLoan.findByPk(loanId);
      if (!loan) {
        return res.status(404).json({
          success: false,
          message: 'Loan not found',
        });
      }

      // Get all repayments for this loan
      const repayments = await LoanRepayment.findAll({
        where: { loanId },
        include: [
          {
            model: User,
            as: 'processor',
            attributes: ['id', 'firstName', 'lastName', 'email'],
          },
        ],
        order: [['paymentDate', 'DESC']], // Most recent first
      });

      res.json({
        success: true,
        data: repayments,
        meta: {
          loanId: parseInt(loanId),
          totalRepayments: repayments.length,
          totalAmount: repayments.reduce((sum, rep) => sum + parseFloat(rep.amount), 0),
        },
      });
    } catch (error) {
      logger.error('Error fetching loan repayments:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching loan repayments',
        error: error.message,
      });
    }
  },

  // ===== LOAN LIFECYCLE MANAGEMENT =====
  
  async rolloverLoan(req, res) {
    const transaction = await sequelize.transaction({
      isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED,
    });
    
    try {
      const { loanId } = req.params;
      const { notes } = req.body;

      // 1. Validate loan
      const loan = await KittyLoan.findByPk(loanId, {
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });

      if (!loan) {
        await transaction.rollback();
        return res.status(404).json({
          success: false,
          message: 'Loan not found',
        });
      }

      if (!loan.canRollover()) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: 'Loan is not eligible for rollover. Interest must be fully paid.',
        });
      }

      // 2. Get current kitty config for new interest rate
      const config = await KittyConfig.findOne({
        where: { isActive: true },
        transaction,
      });

      if (!config) {
        await transaction.rollback();
        return res.status(404).json({
          success: false,
          message: 'Kitty configuration not found',
        });
      }

      // 3. Calculate new interest on remaining principal
      const remainingPrincipal = parseFloat(loan.outstandingPrincipal);
      const newInterestAmount = remainingPrincipal * parseFloat(config.currentInterestRate);
      const newDueDate = new Date(Date.now() + (config.defaultLoanDurationDays * 24 * 60 * 60 * 1000));
      const newTotalAmountDue = remainingPrincipal + newInterestAmount;

      // 4. Update loan
      await loan.update({
        interestRate: config.currentInterestRate,
        interestAmount: parseFloat(loan.interestAmount) + newInterestAmount,
        outstandingInterest: newInterestAmount,
        totalAmountDue: newTotalAmountDue,
        currentDueDate: newDueDate,
        status: 'ROLLED_OVER',
        rolloverCount: loan.rolloverCount + 1,
        isRolloverEligible: false,
      }, { transaction });

      // 5. Log rollover
      await LoanHistory.logRollover(loan.id, remainingPrincipal, req.user.id, {
        newInterestAmount,
        newDueDate,
        rolloverCount: loan.rolloverCount + 1,
        notes,
      }, transaction);

      await transaction.commit();

      // Emit real-time rollover event
      if (req.io) {
        req.io.emit('loan-rolled-over', {
          type: 'loan-rollover',
          loanId: loan.loanId,
          remainingPrincipal,
          newInterestAmount,
          newDueDate,
          rolloverCount: loan.rolloverCount + 1,
          timestamp: new Date().toISOString(),
          processedBy: req.user.firstName + ' ' + req.user.lastName,
        });
      }

      res.json({
        success: true,
        message: 'Loan rolled over successfully',
        data: {
          loanId: loan.loanId,
          remainingPrincipal,
          newInterestAmount,
          newDueDate,
          rolloverCount: loan.rolloverCount + 1,
        },
      });
    } catch (error) {
      await transaction.rollback();
      logger.error('Error rolling over loan:', error);
      res.status(500).json({
        success: false,
        message: 'Error rolling over loan',
        error: error.message,
      });
    }
  },

  async markLoanAsDefault(req, res) {
    const transaction = await sequelize.transaction({
      isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED,
    });
    
    try {
      const { loanId } = req.params;
      const { reason, notes } = req.body;

      // 1. Validate loan
      const loan = await KittyLoan.findByPk(loanId, {
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });

      if (!loan) {
        await transaction.rollback();
        return res.status(404).json({
          success: false,
          message: 'Loan not found',
        });
      }

      if (loan.status === 'DEFAULTED') {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: 'Loan is already marked as defaulted',
        });
      }

      // 2. Get kitty config for block duration
      const config = await KittyConfig.findOne({
        where: { isActive: true },
        transaction,
      });

      if (!config) {
        await transaction.rollback();
        return res.status(404).json({
          success: false,
          message: 'Kitty configuration not found',
        });
      }

      // 3. Calculate block until date
      const blockUntilDate = new Date();
      blockUntilDate.setMonth(blockUntilDate.getMonth() + config.defaultBlockDurationMonths);

      // 4. Update loan status
      const outstandingAmount = loan.getTotalOutstanding();
      await loan.update({
        status: 'DEFAULTED',
        defaultDate: new Date(),
      }, { transaction });

      // 5. Update member loan status
      const memberStatus = await MemberLoanStatus.findOne({
        where: { userId: loan.userId },
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });

      if (memberStatus) {
        await memberStatus.update({
          isEligible: false,
          blockedUntil: blockUntilDate,
          blockReason: 'DEFAULT',
          lastPaymentBehavior: 'DEFAULTED',
          totalDefaults: memberStatus.totalDefaults + 1,
          lastDefaultDate: new Date(),
          notes: `Blocked due to loan default. ${notes || ''}`,
          updatedBy: req.user.id,
        }, { transaction });
      }

      // 6. Log default
      await LoanHistory.logDefault(loan.id, outstandingAmount, req.user.id, {
        reason,
        blockUntilDate,
        outstandingPrincipal: loan.outstandingPrincipal,
        outstandingInterest: loan.outstandingInterest,
        notes,
      }, transaction);

      await transaction.commit();

      res.json({
        success: true,
        message: 'Loan marked as defaulted and member blocked',
        data: {
          loanId: loan.loanId,
          outstandingAmount,
          blockUntilDate,
          memberBlocked: true,
        },
      });
    } catch (error) {
      await transaction.rollback();
      logger.error('Error marking loan as default:', error);
      res.status(500).json({
        success: false,
        message: 'Error marking loan as default',
        error: error.message,
      });
    }
  },

  // ===== REPORTING & ANALYTICS =====
  
  async getOverdueLoans(req, res) {
    try {
      const { gracePeriod = false } = req.query;

      // Get kitty config for grace period
      const config = await KittyConfig.findOne({
        where: { isActive: true },
      });

      if (!config) {
        return res.status(404).json({
          success: false,
          message: 'Kitty configuration not found',
        });
      }

      // Calculate overdue date considering grace period
      const overdueDate = new Date();
      if (gracePeriod === 'true') {
        overdueDate.setDate(overdueDate.getDate() - config.gracePeriodDays);
      }

      const overdueLoans = await KittyLoan.findAll({
        where: {
          status: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'],
          currentDueDate: { [Op.lt]: overdueDate },
        },
        include: [
          { model: User, as: 'borrower', attributes: ['id', 'firstName', 'lastName', 'email'] },
        ],
        order: [['currentDueDate', 'ASC']],
      });

      const overdueLoansWithDetails = overdueLoans.map(loan => ({
        ...loan.toJSON(),
        daysOverdue: loan.getDaysOverdue(),
        totalOutstanding: loan.getTotalOutstanding(),
        gracePeriodExpired: loan.getDaysOverdue() > config.gracePeriodDays,
      }));

      res.json({
        success: true,
        data: overdueLoansWithDetails,
        summary: {
          totalOverdueLoans: overdueLoans.length,
          totalOverdueAmount: overdueLoans.reduce((sum, loan) => sum + loan.getTotalOutstanding(), 0),
          gracePeriodDays: config.gracePeriodDays,
        },
      });
    } catch (error) {
      logger.error('Error fetching overdue loans:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching overdue loans',
        error: error.message,
      });
    }
  },

  async getKittyReports(req, res) {
    try {
      const { startDate, endDate, reportType = 'summary' } = req.query;

      logger.info('=== KITTY REPORTS WITH WORKING DATE FILTER ===');
      logger.info('Query params:', { startDate, endDate, reportType });

      // Create date filter using the WORKING method
      let dateFilter = {};
      let whereClause = {};
      
      if (startDate && endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        
        dateFilter = {
          [Op.gte]: start,
          [Op.lte]: end,
        };
        
        whereClause = {
          disbursementDate: dateFilter,
        };
        
        logger.info('Date filter created:', { start, end, dateFilter });
      }

      logger.info('Using whereClause:', whereClause);

      // Get comprehensive loan statistics with WORKING date filter
      const [
        totalLoansInPeriod,
        totalDisbursedAmount,
        totalRepaidAmount,
        totalInterestEarned,
        completedLoans,
        defaultedLoans,
        activeLoans,
        pendingDefaultLoans,
        overdueLoansCount,
      ] = await Promise.all([
        KittyLoan.count({ where: whereClause }),
        KittyLoan.sum('principalAmount', { where: whereClause }) || 0,
        KittyLoan.sum('totalPaid', { where: whereClause }) || 0,
        LoanRepayment.sum('interestPortion', {
          where: Object.keys(dateFilter).length > 0 
            ? { paymentDate: dateFilter }
            : {},
        }) || 0,
        KittyLoan.count({ where: { ...whereClause, status: 'COMPLETED' } }),
        KittyLoan.count({ where: { ...whereClause, status: 'DEFAULTED' } }),
        KittyLoan.count({ where: { status: { [Op.in]: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'] } } }),
        KittyLoan.count({ where: { status: 'PENDING_DEFAULT' } }),
        KittyLoan.count({
          where: {
            [Op.or]: [
              {
                status: { [Op.in]: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'] },
                currentDueDate: { [Op.lt]: new Date() },
              },
              {
                status: 'PENDING_DEFAULT',
              },
            ],
          },
        }),
      ]);

      logger.info('Summary stats calculated:', {
        totalLoansInPeriod,
        totalDisbursedAmount,
        totalRepaidAmount,
        completedLoans,
        defaultedLoans,
        activeLoans,
        pendingDefaultLoans,
        overdueLoansCount,
      });

      // Get overdue loans for all report types (including PENDING_DEFAULT)
      const overdueLoans = await KittyLoan.findAll({
        where: {
          [Op.or]: [
            {
              status: { [Op.in]: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'] },
              currentDueDate: { [Op.lt]: new Date() },
            },
            {
              status: 'PENDING_DEFAULT',
            },
          ],
        },
        include: [
          { model: User, as: 'borrower', attributes: ['id', 'firstName', 'lastName', 'email'] },
        ],
        order: [['currentDueDate', 'ASC']],
        limit: 50,
      });

      // Get recent payments for collections report  
      const recentPayments = await LoanRepayment.findAll({
        where: Object.keys(dateFilter).length > 0
          ? { paymentDate: dateFilter }
          : {
            paymentDate: {
              [Op.gte]: new Date(new Date().setDate(new Date().getDate() - 30)),
            },
          },
        include: [
          {
            model: KittyLoan,
            as: 'loan',
            include: [
              { model: User, as: 'borrower', attributes: ['firstName', 'lastName'] },
            ],
          },
        ],
        order: [['paymentDate', 'DESC']],
        limit: 100,
      });

      // Get monthly disbursement data with WORKING date filter
      const monthlyDisbursements = await KittyLoan.findAll({
        attributes: [
          [sequelize.fn('DATE_FORMAT', sequelize.col('disbursement_date'), '%Y-%m'), 'month'],
          [sequelize.fn('COUNT', sequelize.col('id')), 'loanCount'],
          [sequelize.fn('SUM', sequelize.col('principal_amount')), 'totalAmount'],
        ],
        where: whereClause,
        group: [sequelize.fn('DATE_FORMAT', sequelize.col('disbursement_date'), '%Y-%m')],
        order: [[sequelize.fn('DATE_FORMAT', sequelize.col('disbursement_date'), '%Y-%m'), 'ASC']],
        raw: true,
      });



      const detailedData = {
        overdueLoans: overdueLoans.map(loan => ({
          ...loan.toJSON(),
          daysOverdue: loan.getDaysOverdue ? loan.getDaysOverdue() : 
            Math.floor((new Date() - new Date(loan.currentDueDate)) / (1000 * 60 * 60 * 24)),
        })),
        recentPayments: recentPayments.map(payment => payment.toJSON()),
        monthlyDisbursements,
      };

      if (reportType === 'detailed') {
        // Get member-wise statistics
        const memberStats = await KittyLoan.findAll({
          where: whereClause,
          attributes: [
            'userId',
            [sequelize.fn('COUNT', sequelize.col('KittyLoan.id')), 'totalLoans'],
            [sequelize.fn('SUM', sequelize.col('principalAmount')), 'totalBorrowed'],
            [sequelize.fn('SUM', sequelize.col('totalPaid')), 'totalRepaid'],
            [sequelize.fn('AVG', sequelize.col('principalAmount')), 'avgLoanAmount'],
          ],
          include: [
            { model: User, as: 'borrower', attributes: ['firstName', 'lastName', 'email'] },
          ],
          group: ['userId', 'borrower.id'],
          raw: false,
        });

        detailedData.memberStats = memberStats;
      }

      res.json({
        success: true,
        data: {
          summary: {
            totalLoansInPeriod,
            totalDisbursedAmount: parseFloat(totalDisbursedAmount),
            totalRepaidAmount: parseFloat(totalRepaidAmount),
            totalInterestEarned: parseFloat(totalInterestEarned),
            completedLoans,
            defaultedLoans,
            activeLoans,
            pendingDefaultLoans,
            overdueLoans: overdueLoansCount,
            repaymentRate: totalDisbursedAmount > 0 
              ? ((totalRepaidAmount / totalDisbursedAmount) * 100).toFixed(2)
              : 0,
            defaultRate: totalLoansInPeriod > 0 
              ? ((defaultedLoans / totalLoansInPeriod) * 100).toFixed(2)
              : 0,
          },
          ...detailedData,
        },
        filters: {
          startDate: startDate || null,  
          endDate: endDate || null,
          reportType,
        },
      });
    } catch (error) {
      logger.error('Error generating kitty reports:', error);
      res.status(500).json({
        success: false,
        message: 'Error generating kitty reports',
        error: error.message,
      });
    }
  },

  /**
   * Get all active payment modes
   * GET /api/v1/kitty/payment-modes
   */
  getPaymentModes: async (req, res) => {
    try {
      const PaymentMode = (await import('../models/PaymentMode.js')).default;

      const paymentModes = await PaymentMode.findAll({
        where: {
          isActive: true,
        },
        order: [
          ['sortOrder', 'ASC'],
          ['name', 'ASC'],
        ],
        attributes: ['id', 'name', 'code', 'description', 'displayColor', 'iconClass'],
      });

      res.status(200).json({
        success: true,
        message: 'Payment modes retrieved successfully',
        data: paymentModes,
      });
    } catch (error) {
      logger.error('Error fetching payment modes:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching payment modes',
        error: error.message,
      });
    }
  },

  // ===== AUTO-DEFAULT MANAGEMENT =====

  /**
   * Manually trigger auto-default check (admin only)
   * POST /api/v1/kitty/auto-default/trigger
   */
  async triggerAutoDefault(req, res) {
    try {
      const loanScheduler = (await import('../services/loanScheduler.js')).default;
      
      logger.info(`Manual auto-default trigger by user ${req.user.id}`);
      
      // Run async without blocking response
      loanScheduler.triggerManualRun().catch(error => {
        logger.error('Error in manual auto-default trigger:', error);
      });

      res.json({
        success: true,
        message: 'Auto-default check triggered successfully',
        note: 'Process is running in the background',
      });
    } catch (error) {
      logger.error('Error triggering auto-default:', error);
      res.status(500).json({
        success: false,
        message: 'Error triggering auto-default check',
        error: error.message,
      });
    }
  },

  /**
   * Get auto-default scheduler stats
   * GET /api/v1/kitty/auto-default/stats
   */
  async getAutoDefaultStats(req, res) {
    try {
      const loanScheduler = (await import('../services/loanScheduler.js')).default;
      const stats = await loanScheduler.getStats(); // Now async

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      logger.error('Error fetching auto-default stats:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching auto-default statistics',
        error: error.message,
      });
    }
  },

  /**
   * Get loans pending manual review
   * GET /api/v1/kitty/auto-default/pending-review
   */
  async getPendingDefaultLoans(req, res) {
    try {
      const pendingLoans = await KittyLoan.findAll({
        where: { status: 'PENDING_DEFAULT' },
        include: [
          { model: User, as: 'borrower', attributes: ['id', 'firstName', 'lastName', 'email'] },
        ],
        order: [['currentDueDate', 'ASC']],
      });

      // Calculate additional interest for each loan
      const loansWithAdditionalInterest = pendingLoans.map(loan => {
        const additionalInterest = calculateAdditionalInterest(loan);
        
        return {
          ...loan.toJSON(),
          additionalInterest: parseFloat(additionalInterest.toFixed(2)),
          calculatedTotalOutstanding: parseFloat((
            parseFloat(loan.outstandingPrincipal || 0) + 
            parseFloat(loan.interestAmount || 0) + 
            additionalInterest
          ).toFixed(2)),
        };
      });

      res.json({
        success: true,
        count: pendingLoans.length,
        data: loansWithAdditionalInterest,
      });
    } catch (error) {
      logger.error('Error fetching pending default loans:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching pending default loans',
        error: error.message,
      });
    }
  },

  /**
   * Approve pending default (admin confirms auto-default)
   * POST /api/v1/kitty/loans/:loanId/approve-default
   */
  async approvePendingDefault(req, res) {
    const transaction = await sequelize.transaction({
      isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED,
    });

    try {
      const { loanId } = req.params;
      const { notes } = req.body;

      const loan = await KittyLoan.findByPk(loanId, {
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });

      if (!loan) {
        await transaction.rollback();
        return res.status(404).json({
          success: false,
          message: 'Loan not found',
        });
      }

      if (loan.status !== 'PENDING_DEFAULT') {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: 'Loan is not in pending default status',
        });
      }

      const config = await KittyConfig.findOne({
        where: { isActive: true },
        transaction,
      });

      const blockUntilDate = new Date();
      blockUntilDate.setMonth(blockUntilDate.getMonth() + config.defaultBlockDurationMonths);

      // Calculate and apply additional interest before defaulting
      const additionalInterest = calculateAdditionalInterest(loan);
      const newInterestAmount = parseFloat(loan.interestAmount) + additionalInterest;

      // Update loan to DEFAULTED with accumulated interest
      await loan.update({
        status: 'DEFAULTED',
        defaultDate: new Date(),
        interestAmount: newInterestAmount,
        additionalInterest,
        totalAmountDue: parseFloat(loan.principalAmount) + newInterestAmount,
      }, { transaction });

      // Update member status
      const memberStatus = await MemberLoanStatus.findOne({
        where: { userId: loan.userId },
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });

      if (memberStatus) {
        await memberStatus.update({
          isEligible: false,
          blockedUntil: blockUntilDate,
          blockReason: 'DEFAULT',
          lastPaymentBehavior: 'DEFAULTED',
          totalDefaults: memberStatus.totalDefaults + 1,
          lastDefaultDate: new Date(),
          notes: `Admin approved auto-default. ${notes || ''}`,
          updatedBy: req.user.id,
        }, { transaction });
      }

      // Log history
      await LoanHistory.logDefault(loan.id, loan.getTotalOutstanding(), req.user.id, {
        reason: 'AUTO_DEFAULT_APPROVED',
        notes: notes || 'Admin approved pending default',
        blockUntilDate,
        outstandingPrincipal: loan.outstandingPrincipal,
        outstandingInterest: loan.outstandingInterest,
      }, transaction);

      await transaction.commit();

      res.json({
        success: true,
        message: 'Loan default approved',
        data: {
          loanId: loan.loanId,
          status: 'DEFAULTED',
          blockUntilDate,
        },
      });
    } catch (error) {
      await transaction.rollback();
      logger.error('Error approving pending default:', error);
      res.status(500).json({
        success: false,
        message: 'Error approving pending default',
        error: error.message,
      });
    }
  },

  /**
   * Reject pending default (grant extension or cancel)
   * POST /api/v1/kitty/loans/:loanId/reject-default
   */
  async rejectPendingDefault(req, res) {
    const transaction = await sequelize.transaction({
      isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED,
    });

    try {
      const { loanId } = req.params;
      const { reason, newDueDate, notes } = req.body;

      const loan = await KittyLoan.findByPk(loanId, {
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });

      if (!loan) {
        await transaction.rollback();
        return res.status(404).json({
          success: false,
          message: 'Loan not found',
        });
      }

      if (loan.status !== 'PENDING_DEFAULT') {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: 'Loan is not in pending default status',
        });
      }

      // Calculate and apply additional interest before granting extension
      const additionalInterest = calculateAdditionalInterest(loan);
      const newInterestAmount = parseFloat(loan.interestAmount) + additionalInterest;

      // Update loan back to previous status with accumulated interest
      const updateData = {
        status: loan.outstandingPrincipal > 0 && loan.totalPaid > 0 ? 'PARTIALLY_PAID' : 'ACTIVE',
        interestAmount: newInterestAmount,
        additionalInterest,
        totalAmountDue: parseFloat(loan.principalAmount) + newInterestAmount,
      };

      // If new due date provided, update it
      if (newDueDate) {
        updateData.currentDueDate = new Date(newDueDate);
      }

      await loan.update(updateData, { transaction });

      // Log history - using ROLLED_OVER as closest valid ENUM value for extension
      await LoanHistory.create({
        loanId: loan.id,
        action: 'ROLLED_OVER',
        description: `Admin granted extension (rejected auto-default): ${reason || 'No reason provided'}`,
        amountInvolved: 0,
        performedBy: req.user.id,
        metadata: {
          reason,
          newDueDate: newDueDate || null,
          notes,
          previousStatus: 'PENDING_DEFAULT',
          newStatus: updateData.status,
          extensionGranted: true,
        },
      }, { transaction });

      await transaction.commit();

      res.json({
        success: true,
        message: 'Pending default rejected',
        data: {
          loanId: loan.loanId,
          status: updateData.status,
          newDueDate: updateData.currentDueDate || loan.currentDueDate,
        },
      });
    } catch (error) {
      await transaction.rollback();
      logger.error('Error rejecting pending default:', error);
      res.status(500).json({
        success: false,
        message: 'Error rejecting pending default',
        error: error.message,
      });
    }
  },

  /**
   * Toggle exemption from auto-default for a member
   * PUT /api/v1/kitty/members/:userId/auto-default-exemption
   */
  async toggleMemberAutoDefaultExemption(req, res) {
    try {
      const { userId } = req.params;
      const { exempt, reason } = req.body;

      let memberStatus = await MemberLoanStatus.findOne({
        where: { userId },
      });

      if (!memberStatus) {
        memberStatus = await MemberLoanStatus.create({
          userId,
          exemptFromAutoDefault: exempt,
          notes: `Auto-default exemption: ${reason || 'No reason provided'}`,
          updatedBy: req.user.id,
        });
      } else {
        await memberStatus.update({
          exemptFromAutoDefault: exempt,
          notes: `${memberStatus.notes || ''}\nAuto-default exemption ${exempt ? 'enabled' : 'disabled'}: ${reason || 'No reason provided'}`,
          updatedBy: req.user.id,
        });
      }

      res.json({
        success: true,
        message: `Member ${exempt ? 'exempted from' : 'included in'} auto-default process`,
        data: {
          userId,
          exemptFromAutoDefault: memberStatus.exemptFromAutoDefault,
        },
      });
    } catch (error) {
      logger.error('Error toggling auto-default exemption:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating auto-default exemption',
        error: error.message,
      });
    }
  },

  /**
   * Toggle exemption from auto-default for a specific loan
   * PUT /api/v1/kitty/loans/:loanId/auto-default-exemption
   */
  async toggleLoanAutoDefaultExemption(req, res) {
    try {
      const { loanId } = req.params;
      const { exempt, reason } = req.body;

      const loan = await KittyLoan.findByPk(loanId);

      if (!loan) {
        return res.status(404).json({
          success: false,
          message: 'Loan not found',
        });
      }

      const oldNotes = loan.notes || '';
      await loan.update({
        exemptFromAutoDefault: exempt,
        notes: `${oldNotes}\nAuto-default exemption ${exempt ? 'enabled' : 'disabled'}: ${reason || 'No reason provided'}`,
      });

      // Log in history - using ROLLED_OVER as closest valid ENUM value for status change
      await LoanHistory.create({
        loanId: loan.id,
        action: 'ROLLED_OVER',
        description: `Auto-default exemption ${exempt ? 'enabled' : 'disabled'}: ${reason || 'No reason provided'}`,
        amountInvolved: 0,
        performedBy: req.user.id,
        metadata: {
          exempt,
          reason,
          exemptionUpdate: true,
        },
      });

      res.json({
        success: true,
        message: `Loan ${exempt ? 'exempted from' : 'included in'} auto-default process`,
        data: {
          loanId: loan.loanId,
          exemptFromAutoDefault: loan.exemptFromAutoDefault,
        },
      });
    } catch (error) {
      logger.error('Error toggling loan auto-default exemption:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating loan auto-default exemption',
        error: error.message,
      });
    }
  },

  /**
   * Get auto-default analytics report
   * GET /api/v1/kitty/reports/auto-default
   */
  async getAutoDefaultReports(req, res) {
    try {
      const { startDate, endDate } = req.query;

      // Set default date range if not provided
      const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), 0, 1);
      const end = endDate ? new Date(endDate) : new Date();

      // Get auto-default metrics
      const autoDefaultedLoans = await KittyLoan.findAll({
        where: {
          status: 'DEFAULTED',
          defaultDate: {
            [Op.between]: [start, end],
          },
        },
        include: [
          { model: User, as: 'borrower', attributes: ['id', 'firstName', 'lastName'] },
        ],
      });

      // Get manually reviewed loans (extensions/rollovers granted instead of defaulting)
      // These are loans that were rolled over in the date range
      const manualReviewLoans = await KittyLoan.count({
        where: {
          rolloverCount: {
            [Op.gt]: 0,
          },
          updatedAt: {
            [Op.between]: [start, end],
          },
        },
      });

      // Get extension grants (loans that were PENDING_DEFAULT but got rollover)
      const extensionLoans = await KittyLoan.findAll({
        where: {
          rolloverCount: {
            [Op.gt]: 0,
          },
          updatedAt: {
            [Op.between]: [start, end],
          },
        },
      });

      // Get currently pending defaults
      const pendingDefaults = await KittyLoan.findAll({
        where: { status: 'PENDING_DEFAULT' },
        include: [
          { model: User, as: 'borrower', attributes: ['id', 'firstName', 'lastName'] },
        ],
        order: [['currentDueDate', 'ASC']],
      });

      // Calculate metrics
      const totalAutoDefaulted = autoDefaultedLoans.length;
      const totalAutoDefaultAmount = autoDefaultedLoans.reduce((sum, loan) => sum + parseFloat(loan.totalAmountDue || 0), 0);

      const totalExtensions = extensionLoans.length;
      const totalExtensionAmount = extensionLoans.reduce((sum, loan) => sum + parseFloat(loan.totalAmountDue || 0), 0);

      // Calculate average days overdue for defaulted loans
      const avgDaysOverdue = autoDefaultedLoans.length > 0
        ? autoDefaultedLoans.reduce((sum, loan) => {
          const dueDate = new Date(loan.currentDueDate);
          const defaultDate = new Date(loan.defaultDate);
          const daysOverdue = Math.floor((defaultDate - dueDate) / (1000 * 60 * 60 * 24));
          return sum + daysOverdue;
        }, 0) / autoDefaultedLoans.length
        : 0;

      // Get recovery rate (loans that were defaulted but later paid)
      const recoveredLoans = await KittyLoan.count({
        where: {
          status: 'COMPLETED',
          defaultDate: {
            [Op.not]: null,
          },
        },
      });
      const recoveryRate = totalAutoDefaulted > 0 ? (recoveredLoans / totalAutoDefaulted) * 100 : 0;

      // Get exempted members count
      const exemptedMembers = await MemberLoanStatus.count({
        where: { exemptFromAutoDefault: true },
      });

      const exemptedLoans = await KittyLoan.count({
        where: { exemptFromAutoDefault: true },
      });

      // Pending review summary
      const pendingReviewSummary = {
        count: pendingDefaults.length,
        totalOutstanding: pendingDefaults.reduce((sum, loan) => sum + parseFloat(loan.totalAmountDue || 0), 0),
        oldestPending: pendingDefaults.length > 0
          ? Math.floor((new Date() - new Date(pendingDefaults[0].currentDueDate)) / (1000 * 60 * 60 * 24))
          : 0,
        approachingDeadline: pendingDefaults.filter(loan => {
          const dueDate = new Date(loan.currentDueDate);
          const now = new Date();
          const daysOverdue = Math.floor((now - dueDate) / (1000 * 60 * 60 * 24));
          const gracePeriod = 3; // TODO: Get from config
          return daysOverdue >= gracePeriod - 1;
        }).length,
      };

      // Timeline data (monthly breakdown)
      const timeline = [];
      const currentDate = new Date(start);
      while (currentDate <= end) {
        const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

        const monthAutoDefaulted = await KittyLoan.count({
          where: {
            status: 'DEFAULTED',
            defaultDate: {
              [Op.between]: [monthStart, monthEnd],
            },
          },
        });

        timeline.push({
          month: `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`,
          autoDefaulted: monthAutoDefaulted,
          manualReview: 0, // Placeholder - would need more complex tracking
        });

        currentDate.setMonth(currentDate.getMonth() + 1);
      }

      res.json({
        success: true,
        data: {
          metrics: {
            totalAutoDefaulted,
            totalAutoDefaultAmount,
            totalManualReview: manualReviewLoans,
            totalManualReviewAmount: 0, // Placeholder
            totalExtensions,
            totalExtensionAmount,
            avgDaysOverdue: Math.round(avgDaysOverdue * 10) / 10,
            recoveryRate: Math.round(recoveryRate * 10) / 10,
            exemptedMembers,
            exemptedLoans,
          },
          pendingReview: pendingReviewSummary,
          timeline,
          recentDefaults: autoDefaultedLoans.slice(0, 10),
        },
      });
    } catch (error) {
      logger.error('Error fetching auto-default reports:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching auto-default reports',
        error: error.message,
      });
    }
  },

  // Get detailed eligibility information for a member (member-facing)
  async getMemberEligibilityDetailed(req, res) {
    try {
      const userId = req.user.id; // Members can only view their own eligibility
      
      logger.info(`Fetching detailed eligibility for user ${userId}`);

      // Get member loan status
      const memberStatus = await MemberLoanStatus.findOne({
        where: { userId },
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'firstName', 'lastName', 'email'],
          },
        ],
      });

      if (!memberStatus) {
        return res.status(404).json({
          success: false,
          message: 'Member eligibility status not found',
        });
      }

      // Get kitty configuration
      const config = await KittyConfig.findOne({
        where: { 
          isActive: true,
        },
        order: [['createdAt', 'DESC']],
      });

      if (!config) {
        return res.status(404).json({
          success: false,
          message: 'Active kitty configuration not found',
        });
      }

      const isCurrentlyBlocked = memberStatus.isCurrentlyBlocked();
      const daysUntilUnblocked = memberStatus.getDaysUntilUnblocked();

      // Get active loans (including PENDING_DEFAULT to block eligibility)
      const activeLoans = await KittyLoan.findAll({
        where: {
          userId,
          status: {
            [Op.in]: ['PENDING', 'APPROVED', 'DISBURSED', 'ACTIVE', 'PENDING_DEFAULT'],
          },
        },
      });

      // Get overdue loans (status='OVERDUE'/'PENDING_DEFAULT' OR due date passed for active loans)
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const overdueLoans = await KittyLoan.findAll({
        where: {
          userId,
          [Op.or]: [
            { status: 'OVERDUE' },
            { status: 'PENDING_DEFAULT' },
            {
              status: {
                [Op.in]: ['ACTIVE', 'APPROVED', 'DISBURSED'],
              },
              dueDate: {
                [Op.lt]: today,
              },
            },
          ],
        },
      });

      // Calculate eligibility score with loan data
      const eligibilityResult = memberStatus.calculateEligibilityScore({
        activeLoansCount: activeLoans.length,
        overdueLoansCount: overdueLoans.length,
      });
      const eligibilityScore = eligibilityResult.score;
      const eligibilityLevel = eligibilityResult.level;

      // Get defaulted loans
      const defaultedLoans = await KittyLoan.findAll({
        where: {
          userId,
          status: 'DEFAULTED',
        },
      });

      // Get all completed loans for history count
      const completedLoans = await KittyLoan.findAll({
        where: {
          userId,
          status: 'COMPLETED',
        },
      });

      // Calculate total borrowed and total repaid
      const allLoans = await KittyLoan.findAll({
        where: { userId },
        include: [
          {
            model: LoanRepayment,
            as: 'repayments',
            attributes: ['amount', 'paymentDate', 'paymentMethod'],
          },
        ],
      });

      let totalBorrowed = 0;
      let totalRepaid = 0;
      let totalOutstanding = 0;

      allLoans.forEach(loan => {
        const loanPrincipal = parseFloat(loan.principalAmount) || 0;
        const loanTotalDue = parseFloat(loan.totalAmountDue) || loanPrincipal; // Include interest
        
        totalBorrowed += loanPrincipal;
        const loanRepaid = loan.repayments?.reduce(
          (sum, rep) => sum + (parseFloat(rep.amount) || 0),
          0,
        ) || 0;
        totalRepaid += loanRepaid;
        
        if (loan.status !== 'COMPLETED' && loan.status !== 'REJECTED' && loan.status !== 'CANCELLED') {
          totalOutstanding += loanTotalDue - loanRepaid; // Use totalAmountDue to include interest
        }
      });

      // Calculate repayment rate
      const repaymentRate = totalBorrowed > 0 ? (totalRepaid / totalBorrowed) * 100 : 0;

      // Calculate actual eligibility
      const hasActiveLoan = activeLoans.length > 0;
      const hasOverdueLoan = overdueLoans.length > 0;
      const hasDefaultedLoan = defaultedLoans.length > 0;
      const isEligible = !isCurrentlyBlocked && !hasActiveLoan && eligibilityScore >= 20;

      // Build eligibility reasons - DECLARE FIRST
      const eligibilityReasons = [];

      // Data integrity check: If repaid > 0 but borrowed = 0, there's an issue
      if (totalRepaid > 0 && totalBorrowed === 0) {
        logger.warn(`Data inconsistency for user ${userId}: totalRepaid=${totalRepaid} but totalBorrowed=0. Possible data corruption.`);
        
        // Add this as an eligibility reason
        eligibilityReasons.push({
          type: 'DATA_INTEGRITY',
          severity: 'CRITICAL',
          message: 'Data inconsistency detected - contact administrator',
          impact: -100,
        });
      }
      
      if (isCurrentlyBlocked) {
        eligibilityReasons.push({
          type: 'BLOCKING',
          severity: 'CRITICAL',
          message: `Account blocked: ${memberStatus.blockReason}`,
          impact: -50,
        });
      }

      if (hasActiveLoan) {
        eligibilityReasons.push({
          type: 'ACTIVE_LOAN',
          severity: 'HIGH',
          message: `You have ${activeLoans.length} active loan(s)`,
          impact: activeLoans.length > 1 ? -25 : -10,
        });
      }

      if (hasOverdueLoan) {
        eligibilityReasons.push({
          type: 'OVERDUE',
          severity: 'CRITICAL',
          message: `${overdueLoans.length} overdue loan(s) requiring immediate attention`,
          impact: -40 * overdueLoans.length,
        });
      }

      if (hasDefaultedLoan) {
        eligibilityReasons.push({
          type: 'DEFAULTED',
          severity: 'CRITICAL',
          message: `${defaultedLoans.length} defaulted loan(s) affecting eligibility`,
          impact: -100,
        });
      }

      if (memberStatus.lastPaymentBehavior === 'POOR' || memberStatus.lastPaymentBehavior === 'DEFAULTED') {
        eligibilityReasons.push({
          type: 'PAYMENT_BEHAVIOR',
          severity: 'HIGH',
          message: `Poor payment history (${memberStatus.lastPaymentBehavior})`,
          impact: memberStatus.lastPaymentBehavior === 'DEFAULTED' ? -100 : -30,
        });
      }

      if (completedLoans.length === 0 && activeLoans.length === 0) {
        eligibilityReasons.push({
          type: 'NEW_BORROWER',
          severity: 'LOW',
          message: 'New borrower - no loan history',
          impact: -10,
        });
      }

      // Catch-all: If score is 0 but no reasons provided, add system check message
      if (eligibilityScore === 0 && eligibilityReasons.length === 0) {
        eligibilityReasons.push({
          type: 'SYSTEM_CHECK',
          severity: 'CRITICAL',
          message: 'Account requires administrator review',
          impact: -100,
        });
      }

      // Add low score reason if ineligible but no specific issues identified
      if (!isEligible && eligibilityScore > 0 && eligibilityScore < 20 && eligibilityReasons.length === 0) {
        eligibilityReasons.push({
          type: 'LOW_SCORE',
          severity: 'MEDIUM',
          message: `Eligibility score (${eligibilityScore}) is below minimum threshold`,
          impact: eligibilityScore - 100,
        });
      }

      // Build improvement suggestions
      const improvementSuggestions = [];

      if (isCurrentlyBlocked && daysUntilUnblocked > 0) {
        improvementSuggestions.push({
          priority: 'HIGH',
          action: 'Wait for block period to end',
          description: `Your account will be unblocked in ${daysUntilUnblocked} day(s)`,
          estimatedImpact: '+50 points',
        });
      }

      if (hasOverdueLoan) {
        improvementSuggestions.push({
          priority: 'CRITICAL',
          action: 'Clear all overdue loans',
          description: 'Pay off or regularize all overdue loans immediately',
          estimatedImpact: `+${40 * overdueLoans.length} points`,
        });
      }

      if (repaymentRate < 80 && totalBorrowed > 0) {
        improvementSuggestions.push({
          priority: 'HIGH',
          action: 'Improve repayment rate',
          description: `Current rate: ${repaymentRate.toFixed(1)}%. Pay off existing loans to improve your score`,
          estimatedImpact: '+15 to +30 points',
        });
      }

      if (completedLoans.length === 0 && !hasActiveLoan && isEligible) {
        improvementSuggestions.push({
          priority: 'MEDIUM',
          action: 'Build loan history',
          description: 'Apply for a small loan and repay on time to build your credit profile',
          estimatedImpact: '+10 to +15 points',
        });
      }

      if (eligibilityScore < 40 && !hasOverdueLoan && !isCurrentlyBlocked) {
        improvementSuggestions.push({
          priority: 'MEDIUM',
          action: 'Maintain consistent payments',
          description: 'Continue making on-time payments to gradually improve your score',
          estimatedImpact: '+5 to +20 points over time',
        });
      }

      // Calculate available funds in kitty (including PENDING_DEFAULT as money is still lent out)
      const totalOutstandingAllMembers = await KittyLoan.sum('outstandingPrincipal', {
        where: {
          status: {
            [Op.in]: ['APPROVED', 'DISBURSED', 'ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER', 'OVERDUE', 'PENDING_DEFAULT'],
          },
        },
      }) || 0;

      const totalCap = parseFloat(config.totalCap) || 0;
      const availableFunds = totalCap - totalOutstandingAllMembers;

      // Calculate maximum loan amount based on eligibility
      let maxLoanAmount = 0;
      let isNewBorrowerLimitApplied = false;
      if (isEligible) {
        const baseMaxAmount = parseFloat(config.maxLoanAmount) || 0;
        
        // Adjust based on eligibility level
        if (eligibilityLevel === 'EXCELLENT') {
          maxLoanAmount = baseMaxAmount;
        } else if (eligibilityLevel === 'GOOD') {
          maxLoanAmount = baseMaxAmount * 0.8;
        } else if (eligibilityLevel === 'AVERAGE') {
          maxLoanAmount = baseMaxAmount * 0.6;
        } else if (eligibilityLevel === 'POOR') {
          maxLoanAmount = baseMaxAmount * 0.4;
        }

        // New borrowers get lower limit
        if (completedLoans.length === 0) {
          const originalMaxAmount = maxLoanAmount;
          maxLoanAmount = Math.min(maxLoanAmount, baseMaxAmount * 0.5);
          isNewBorrowerLimitApplied = maxLoanAmount < originalMaxAmount;
        }

        // CRITICAL: Cap at available funds in kitty
        maxLoanAmount = Math.min(maxLoanAmount, availableFunds);
      }

      // Get last activity
      const lastLoan = await KittyLoan.findOne({
        where: { userId },
        order: [['createdAt', 'DESC']],
      });

      const lastRepayment = await LoanRepayment.findOne({
        where: { userId },
        order: [['paymentDate', 'DESC']],
      });

      let lastActivityDate = null;
      let lastActivityType = 'NONE';

      if (lastLoan && lastRepayment) {
        if (new Date(lastLoan.createdAt) > new Date(lastRepayment.paymentDate)) {
          lastActivityDate = lastLoan.createdAt;
          lastActivityType = 'LOAN_CREATED';
        } else {
          lastActivityDate = lastRepayment.paymentDate;
          lastActivityType = 'PAYMENT_MADE';
        }
      } else if (lastLoan) {
        lastActivityDate = lastLoan.createdAt;
        lastActivityType = 'LOAN_CREATED';
      } else if (lastRepayment) {
        lastActivityDate = lastRepayment.paymentDate;
        lastActivityType = 'PAYMENT_MADE';
      }

      res.json({
        success: true,
        data: {
          // Basic info
          userId,
          memberInfo: memberStatus.user,
          
          // Eligibility metrics
          eligibilityScore: Math.max(0, Math.min(100, eligibilityScore)),
          eligibilityLevel,
          isEligible,
          isCurrentlyBlocked,
          blockedUntil: memberStatus.blockedUntil,
          blockReason: memberStatus.blockReason,
          daysUntilUnblocked,
          
          // Loan statistics
          activeLoansCount: activeLoans.length,
          overdueLoansCount: overdueLoans.length,
          defaultedLoansCount: defaultedLoans.length,
          completedLoansCount: completedLoans.length,
          totalLoansCount: allLoans.length,
          
          // Financial metrics
          totalBorrowed: parseFloat(totalBorrowed.toFixed(2)),
          totalRepaid: parseFloat(totalRepaid.toFixed(2)),
          totalOutstanding: parseFloat(totalOutstanding.toFixed(2)),
          repaymentRate: parseFloat(repaymentRate.toFixed(2)),
          maxLoanAmount: parseFloat(maxLoanAmount.toFixed(2)),
          isNewBorrowerLimitApplied,
          
          // Behavior tracking
          lastPaymentBehavior: memberStatus.lastPaymentBehavior,
          lastActivityDate,
          lastActivityType,
          
          // Eligibility details
          eligibilityReasons,
          improvementSuggestions,
          
          // Configuration reference
          minLoanAmount: parseFloat(config.minLoanAmount),
          maxLoanAmountConfig: parseFloat(config.maxLoanAmount),
          availableFunds: parseFloat(availableFunds.toFixed(2)),
          totalKittyCap: totalCap,
          interestRate: parseFloat(config.interestRate),
          maxLoanDuration: config.maxLoanDuration,
        },
      });
    } catch (error) {
      logger.error('Error fetching detailed member eligibility:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching eligibility details',
        error: error.message,
      });
    }
  },

  // Get member loan history with pagination and filters
  async getMemberLoanHistory(req, res) {
    try {
      const userId = req.user.id; // Members can only view their own history
      const {
        page = 1,
        limit = 10,
        status,
        startDate,
        endDate,
        sortBy = 'createdAt',
        sortOrder = 'DESC',
      } = req.query;

      logger.info(`Fetching loan history for user ${userId}`);

      // Build where clause
      const whereClause = { userId };

      if (status) {
        if (Array.isArray(status)) {
          whereClause.status = { [Op.in]: status };
        } else {
          whereClause.status = status;
        }
      }

      if (startDate || endDate) {
        whereClause.createdAt = {};
        if (startDate) whereClause.createdAt[Op.gte] = new Date(startDate);
        if (endDate) whereClause.createdAt[Op.lte] = new Date(endDate);
      }

      // Calculate pagination
      const offset = (parseInt(page) - 1) * parseInt(limit);

      // Fetch loans with repayments
      const { count, rows: loans } = await KittyLoan.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: LoanRepayment,
            as: 'repayments',
            attributes: ['id', 'amount', 'paymentDate', 'paymentMethod', 'referenceNumber'],
            order: [['paymentDate', 'DESC']],
          },
          {
            model: User,
            as: 'approver',
            attributes: ['id', 'firstName', 'lastName'],
          },
        ],
        order: [[sortBy, sortOrder]],
        limit: parseInt(limit),
        offset,
      });

      // Format loan data
      const formattedLoans = loans.map(loan => {
        const loanAmount = parseFloat(loan.principalAmount) || 0;
        const totalAmountDue = parseFloat(loan.totalAmountDue) || 0;
        const totalRepaid = loan.repayments?.reduce(
          (sum, rep) => sum + (parseFloat(rep.amount) || 0),
          0,
        ) || 0;
        // Balance should be calculated from total amount due (including interest), not just principal
        const balance = totalAmountDue - totalRepaid;
        // Progress should also be based on total amount due
        const repaymentProgress = totalAmountDue > 0 ? (totalRepaid / totalAmountDue) * 100 : 0;

        // Calculate days overdue if applicable
        let daysOverdue = 0;
        if (loan.status === 'OVERDUE' && loan.dueDate) {
          const today = new Date();
          const due = new Date(loan.dueDate);
          daysOverdue = Math.floor((today - due) / (1000 * 60 * 60 * 24));
        }

        // Calculate duration (months between disbursement and due date)
        let duration = null;
        const durationUnit = 'months';
        if (loan.disbursementDate && loan.dueDate) {
          const disbursement = new Date(loan.disbursementDate);
          const due = new Date(loan.dueDate);
          const months = (due.getFullYear() - disbursement.getFullYear()) * 12 + 
                        (due.getMonth() - disbursement.getMonth());
          duration = months > 0 ? months : 1; // At least 1 month
        }

        return {
          id: loan.id,
          loanId: loan.loanId,
          loanAmount: parseFloat(loanAmount.toFixed(2)),
          interestRate: parseFloat(loan.interestRate),
          interestAmount: parseFloat(loan.interestAmount),
          totalAmountDue: parseFloat(loan.totalAmountDue),
          duration,
          durationUnit,
          purpose: loan.purpose,
          status: loan.status,
          totalRepaid: parseFloat(totalRepaid.toFixed(2)),
          balance: parseFloat(balance.toFixed(2)),
          repaymentProgress: parseFloat(repaymentProgress.toFixed(2)),
          applicationDate: loan.createdAt,
          approvalDate: loan.approvalDate,
          disbursementDate: loan.disbursementDate,
          dueDate: loan.dueDate,
          completionDate: loan.completionDate,
          daysOverdue,
          approvedBy: loan.approver ? {
            id: loan.approver.id,
            name: `${loan.approver.firstName} ${loan.approver.lastName}`,
          } : null,
          repaymentCount: loan.repayments?.length || 0,
          lastRepaymentDate: loan.repayments?.[0]?.paymentDate || null,
          lastRepaymentAmount: loan.repayments?.[0]?.amount || null,
          repayments: loan.repayments || [],
        };
      });

      // Calculate summary statistics
      const allLoans = await KittyLoan.findAll({
        where: { userId },
        include: [
          {
            model: LoanRepayment,
            as: 'repayments',
            attributes: ['amount'],
          },
        ],
      });

      const summary = {
        totalLoans: allLoans.length,
        totalBorrowed: 0,
        totalRepaid: 0,
        totalOutstanding: 0,
        activeLoans: 0,
        completedLoans: 0,
        overdueLoans: 0,
        defaultedLoans: 0,
      };

      allLoans.forEach(loan => {
        const loanAmount = parseFloat(loan.principalAmount) || 0;
        const repaid = loan.repayments?.reduce(
          (sum, rep) => sum + (parseFloat(rep.amount) || 0),
          0,
        ) || 0;

        summary.totalBorrowed += loanAmount;
        summary.totalRepaid += repaid;

        if (loan.status === 'COMPLETED') {
          summary.completedLoans++;
        } else if (loan.status === 'OVERDUE') {
          summary.overdueLoans++;
          summary.totalOutstanding += loanAmount - repaid;
        } else if (loan.status === 'DEFAULTED') {
          summary.defaultedLoans++;
          summary.totalOutstanding += loanAmount - repaid;
        } else if (['APPROVED', 'DISBURSED', 'ACTIVE'].includes(loan.status)) {
          summary.activeLoans++;
          summary.totalOutstanding += loanAmount - repaid;
        }
      });

      summary.totalBorrowed = parseFloat(summary.totalBorrowed.toFixed(2));
      summary.totalRepaid = parseFloat(summary.totalRepaid.toFixed(2));
      summary.totalOutstanding = parseFloat(summary.totalOutstanding.toFixed(2));

      res.json({
        success: true,
        data: {
          loans: formattedLoans,
          summary,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(count / parseInt(limit)),
            totalItems: count,
            itemsPerPage: parseInt(limit),
            hasNextPage: offset + loans.length < count,
            hasPreviousPage: parseInt(page) > 1,
          },
        },
      });
    } catch (error) {
      logger.error('Error fetching member loan history:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching loan history',
        error: error.message,
      });
    }
  },

  // Calculate loan details (for loan calculator)
  async calculateLoanDetails(req, res) {
    try {
      const { loanAmount, duration, durationUnit = 'MONTHS' } = req.body;
      const userId = req.user.id;

      logger.info(`Calculating loan details for user ${userId}: ${loanAmount} for ${duration} ${durationUnit}`);

      // Validate inputs
      if (!loanAmount || !duration) {
        return res.status(400).json({
          success: false,
          message: 'Loan amount and duration are required',
        });
      }

      const amount = parseFloat(loanAmount);
      if (isNaN(amount) || amount <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid loan amount',
        });
      }

      // Get active kitty configuration
      const config = await KittyConfig.findOne({
        where: { 
          isActive: true,
        },
        order: [['createdAt', 'DESC']],
      });

      if (!config) {
        return res.status(404).json({
          success: false,
          message: 'Active kitty configuration not found',
        });
      }

      // Validate amount against configuration
      const minAmount = parseFloat(config.minLoanAmount) || 0;
      const maxAmount = parseFloat(config.maxLoanAmount) || 0;

      if (amount < minAmount) {
        return res.status(400).json({
          success: false,
          message: `Loan amount must be at least ${minAmount}`,
        });
      }

      if (amount > maxAmount) {
        return res.status(400).json({
          success: false,
          message: `Loan amount cannot exceed ${maxAmount}`,
        });
      }

      // Validate duration against configured loan duration
      // All loans must be for exactly the configured default duration (typically 30 days = 1 month)
      // Users cannot choose custom durations; rollover is used for extensions
      const configuredDurationDays = config.defaultLoanDurationDays || 30;
      const configuredDurationMonths = Math.ceil(configuredDurationDays / 30); // 30 days = 1 month
      const configuredDurationWeeks = Math.ceil(configuredDurationDays / 7); // 30 days ≈ 4 weeks
      
      const expectedDuration = durationUnit === 'MONTHS' ? configuredDurationMonths : configuredDurationWeeks;
      
      if (duration !== expectedDuration) {
        return res.status(400).json({
          success: false,
          message: `Loan duration must be exactly ${expectedDuration} ${durationUnit} (${configuredDurationDays} days). For longer terms, use loan rollover after interest payment.`,
        });
      }

      // Calculate interest and total repayment
      // currentInterestRate is stored as decimal (e.g., 0.025 = 2.5%)
      const interestRate = parseFloat(config.currentInterestRate) * 100 || 2.5; // Convert to percentage
      const interest = (amount * interestRate) / 100;
      const totalRepayment = amount + interest;

      // Calculate monthly/weekly installment
      let numberOfInstallments = duration;
      if (durationUnit === 'MONTHS') {
        numberOfInstallments = duration; // Assuming monthly installments
      } else if (durationUnit === 'WEEKS') {
        numberOfInstallments = duration / 4; // Convert to months
      }

      const installmentAmount = numberOfInstallments > 0 
        ? totalRepayment / numberOfInstallments 
        : totalRepayment;

      // Get member's eligibility to check if they can afford this loan
      const memberStatus = await MemberLoanStatus.findOne({
        where: { userId },
      });

      // Check for active loans (including PENDING_DEFAULT)
      const activeLoan = await KittyLoan.findOne({
        where: {
          userId,
          status: {
            [Op.in]: ['PENDING', 'APPROVED', 'DISBURSED', 'ACTIVE', 'PENDING_DEFAULT'],
          },
        },
      });

      // Check for overdue loans
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const overdueLoan = await KittyLoan.findOne({
        where: {
          userId,
          [Op.or]: [
            { status: 'OVERDUE' },
            { status: 'PENDING_DEFAULT' },
            {
              status: {
                [Op.in]: ['ACTIVE', 'APPROVED', 'DISBURSED'],
              },
              dueDate: {
                [Op.lt]: today,
              },
            },
          ],
        },
      });

      const eligibilityScore = memberStatus?.calculateEligibilityScore({
        activeLoansCount: activeLoan ? 1 : 0,
        overdueLoansCount: overdueLoan ? 1 : 0,
      }).score || 0;
      const isCurrentlyBlocked = memberStatus?.isCurrentlyBlocked() || false;

      const canApply = !isCurrentlyBlocked && !activeLoan && eligibilityScore >= 20;

      res.json({
        success: true,
        data: {
          loanAmount: parseFloat(amount.toFixed(2)),
          duration,
          durationUnit,
          interestRate,
          interestAmount: parseFloat(interest.toFixed(2)),
          totalRepayment: parseFloat(totalRepayment.toFixed(2)),
          installmentAmount: parseFloat(installmentAmount.toFixed(2)),
          numberOfInstallments,
          canApply,
          eligibilityScore: Math.max(0, Math.min(100, eligibilityScore)),
          warnings: canApply ? [] : [
            !canApply && isCurrentlyBlocked ? 'Your account is currently blocked' : null,
            !canApply && activeLoan ? 'You have an active loan' : null,
            !canApply && eligibilityScore < 20 ? 'Your eligibility score is too low' : null,
          ].filter(Boolean),
        },
      });
    } catch (error) {
      logger.error('Error calculating loan details:', error);
      res.status(500).json({
        success: false,
        message: 'Error calculating loan details',
        error: error.message,
      });
    }
  },

  // Apply for a loan (member-initiated)
  async applyForLoanMember(req, res) {
    try {
      const userId = req.user.id;
      const { loanAmount, duration, durationUnit = 'MONTHS', purpose } = req.body;

      logger.info(`Member ${userId} applying for loan: ${loanAmount} for ${duration} ${durationUnit}`);

      // Validate required fields
      if (!loanAmount || !duration || !purpose) {
        return res.status(400).json({
          success: false,
          message: 'Loan amount, duration, and purpose are required',
        });
      }

      const amount = parseFloat(loanAmount);
      if (isNaN(amount) || amount <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid loan amount',
        });
      }

      // Check member eligibility
      const memberStatus = await MemberLoanStatus.findOne({
        where: { userId },
      });

      if (!memberStatus) {
        return res.status(404).json({
          success: false,
          message: 'Member status not found. Please contact administration.',
        });
      }

      const isCurrentlyBlocked = memberStatus.isCurrentlyBlocked();
      if (isCurrentlyBlocked) {
        const daysUntilUnblocked = memberStatus.getDaysUntilUnblocked();
        return res.status(403).json({
          success: false,
          message: `Your account is blocked: ${memberStatus.blockReason}`,
          daysUntilUnblocked,
        });
      }

      // Check for active loans (including PENDING_DEFAULT)
      const activeLoan = await KittyLoan.findOne({
        where: {
          userId,
          status: {
            [Op.in]: ['PENDING', 'APPROVED', 'DISBURSED', 'ACTIVE', 'PENDING_DEFAULT'],
          },
        },
      });

      if (activeLoan) {
        return res.status(403).json({
          success: false,
          message: 'You already have an active loan. Please complete it before applying for a new one.',
          activeLoanId: activeLoan.id,
        });
      }

      // Check for overdue loans
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const overdueLoan = await KittyLoan.findOne({
        where: {
          userId,
          [Op.or]: [
            { status: 'OVERDUE' },
            { status: 'PENDING_DEFAULT' },
            {
              status: {
                [Op.in]: ['ACTIVE', 'APPROVED', 'DISBURSED'],
              },
              dueDate: {
                [Op.lt]: today,
              },
            },
          ],
        },
      });

      // Get active configuration
      const config = await KittyConfig.findOne({
        where: { 
          isActive: true,
        },
        order: [['createdAt', 'DESC']],
      });

      if (!config) {
        return res.status(404).json({
          success: false,
          message: 'Active kitty configuration not found. Please contact administration.',
        });
      }

      // Validate against configuration
      const minAmount = parseFloat(config.minLoanAmount) || 0;
      const maxAmount = parseFloat(config.maxLoanAmount) || 0;
      
      // Validate duration against configured loan duration
      // All loans must be for exactly the configured default duration (typically 30 days = 1 month)
      const configuredDurationDays = config.defaultLoanDurationDays || 30;
      const configuredDurationMonths = Math.ceil(configuredDurationDays / 30);
      const configuredDurationWeeks = Math.ceil(configuredDurationDays / 7);
      
      const expectedDuration = durationUnit === 'MONTHS' ? configuredDurationMonths : configuredDurationWeeks;
      
      if (duration !== expectedDuration) {
        return res.status(400).json({
          success: false,
          message: `Loan duration must be exactly ${expectedDuration} ${durationUnit} (${configuredDurationDays} days). For longer terms, use loan rollover after interest payment.`,
        });
      }

      if (amount < minAmount) {
        return res.status(400).json({
          success: false,
          message: `Loan amount must be at least ${minAmount}`,
        });
      }

      if (amount > maxAmount) {
        return res.status(400).json({
          success: false,
          message: `Loan amount cannot exceed ${maxAmount}`,
        });
      }

      // Check eligibility score
      const eligibilityResult = memberStatus.calculateEligibilityScore({
        activeLoansCount: activeLoan ? 1 : 0,
        overdueLoansCount: overdueLoan ? 1 : 0,
      });
      if (eligibilityResult.score < 20) {
        return res.status(403).json({
          success: false,
          message: 'Your eligibility score is too low to apply for a loan. Please improve your standing.',
          eligibilityScore: Math.max(0, Math.min(100, eligibilityResult.score)),
        });
      }

      // Create loan application
      // currentInterestRate is stored as decimal (e.g., 0.025 = 2.5%)
      const interestRate = parseFloat(config.currentInterestRate) * 100 || 2.5; // Convert to percentage
      const interest = (amount * interestRate) / 100;
      const totalRepayment = amount + interest;

      const loan = await KittyLoan.create({
        userId,
        loanAmount: amount,
        interestRate,
        duration,
        durationUnit,
        purpose,
        status: 'PENDING',
        applicationDate: new Date(),
        configurationId: config.id,
      });

      // Emit real-time notification
      if (req.io) {
        req.io.emit('loan-application-submitted', {
          type: 'loan-application',
          loanId: loan.id,
          userId,
          amount,
          timestamp: new Date().toISOString(),
        });
      }

      res.status(201).json({
        success: true,
        message: 'Loan application submitted successfully. Awaiting approval.',
        data: {
          loanId: loan.id,
          loanAmount: parseFloat(amount.toFixed(2)),
          interestAmount: parseFloat(interest.toFixed(2)),
          totalRepayment: parseFloat(totalRepayment.toFixed(2)),
          duration,
          durationUnit,
          purpose,
          status: loan.status,
          applicationDate: loan.applicationDate,
        },
      });
    } catch (error) {
      logger.error('Error applying for loan:', error);
      res.status(500).json({
        success: false,
        message: 'Error submitting loan application',
        error: error.message,
      });
    }
  },
};

export default kittyController;