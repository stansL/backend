import { PaymentMode, TransactionType, MemberTransaction, User } from '../models/index.js';
import { Op } from 'sequelize';
import logger from '../config/logger.js';

const transactionController = {
  // Get all payment modes
  async getPaymentModes(req, res) {
    try {
      const paymentModes = await PaymentMode.findAll({
        where: { is_active: true },
        order: [['sort_order', 'ASC']],
        attributes: ['id', 'name', 'code', 'description', 'display_color', 'icon_class', 'sort_order'],
      });

      res.json({
        success: true,
        data: paymentModes,
      });
    } catch (error) {
      logger.error('Error fetching payment modes:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch payment modes',
        error: error.message,
      });
    }
  },

  // Get all transaction types
  async getTransactionTypes(req, res) {
    try {
      const { category } = req.query;
      const where = { is_active: true };
      
      if (category) {
        where.category = category;
      }

      const transactionTypes = await TransactionType.findAll({
        where,
        order: [['sort_order', 'ASC']],
        attributes: [
          'id', 'name', 'code', 'description', 'category', 
          'affects_balance', 'display_color', 'icon_class', 'sort_order',
        ],
      });

      res.json({
        success: true,
        data: transactionTypes,
      });
    } catch (error) {
      logger.error('Error fetching transaction types:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch transaction types',
        error: error.message,
      });
    }
  },

  // Get all transactions with filtering and pagination
  async getTransactions(req, res) {
    try {
      const {
        page = 1,
        limit = 10,
        user_id,
        transaction_type_id,
        payment_mode_id,
        status,
        start_date,
        end_date,
        search,
      } = req.query;

      const offset = (page - 1) * limit;
      const where = {};

      // Apply filters
      if (user_id) where.user_id = user_id;
      if (transaction_type_id) where.transaction_type_id = transaction_type_id;
      if (payment_mode_id) where.payment_mode_id = payment_mode_id;
      if (status) where.status = status;

      // Date range filter
      if (start_date || end_date) {
        where.transaction_date = {};
        if (start_date) where.transaction_date[Op.gte] = new Date(start_date);
        if (end_date) where.transaction_date[Op.lte] = new Date(end_date);
      }

      // Search filter
      if (search) {
        where[Op.or] = [
          { transaction_id: { [Op.like]: `%${search}%` } },
          { reference_number: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } },
        ];
      }

      const { count, rows } = await MemberTransaction.findAndCountAll({
        where,
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'firstName', 'lastName', 'email'],
          },
          {
            model: TransactionType,
            as: 'transactionType',
            attributes: ['id', 'name', 'code', 'category', 'display_color', 'icon_class'],
          },
          {
            model: PaymentMode,
            as: 'paymentMode',
            attributes: ['id', 'name', 'code', 'display_color', 'icon_class'],
          },
          {
            model: User,
            as: 'processor',
            attributes: ['id', 'firstName', 'lastName'],
            required: false,
          },
        ],
        order: [['transaction_date', 'DESC'], ['created_at', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset),
      });

      res.json({
        success: true,
        data: {
          transactions: rows,
          pagination: {
            total: count,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: Math.ceil(count / limit),
          },
        },
      });
    } catch (error) {
      logger.error('Error fetching transactions:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch transactions',
        error: error.message,
      });
    }
  },

  // Get single transaction by ID
  async getTransaction(req, res) {
    try {
      const { id } = req.params;

      const transaction = await MemberTransaction.findByPk(id, {
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'firstName', 'lastName', 'email', 'phoneNumber'],
          },
          {
            model: TransactionType,
            as: 'transactionType',
            attributes: ['id', 'name', 'code', 'category', 'display_color', 'icon_class'],
          },
          {
            model: PaymentMode,
            as: 'paymentMode',
            attributes: ['id', 'name', 'code', 'display_color', 'icon_class'],
          },
          {
            model: User,
            as: 'processor',
            attributes: ['id', 'firstName', 'lastName'],
            required: false,
          },
        ],
      });

      if (!transaction) {
        return res.status(404).json({
          success: false,
          message: 'Transaction not found',
        });
      }

      res.json({
        success: true,
        data: transaction,
      });
    } catch (error) {
      logger.error('Error fetching transaction:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch transaction',
        error: error.message,
      });
    }
  },

  // Create new transaction
  async createTransaction(req, res) {
    try {
      const {
        user_id,
        transaction_type_id,
        payment_mode_id,
        amount,
        reference_number,
        description,
        transaction_date,
        notes,
        metadata,
      } = req.body;

      // Generate unique transaction ID
      const transactionId = `TXN${Date.now()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

      const transaction = await MemberTransaction.create({
        transactionId,
        userId: user_id,
        transactionTypeId: transaction_type_id,
        paymentModeId: payment_mode_id,
        amount,
        referenceNumber: reference_number,
        description,
        transactionDate: transaction_date || new Date(),
        notes,
        metadata,
        processedBy: req.user.id,
        processedAt: new Date(),
        status: 'COMPLETED',
      });

      // Fetch the created transaction with associations
      const createdTransaction = await MemberTransaction.findByPk(transaction.id, {
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'firstName', 'lastName', 'email'],
          },
          {
            model: TransactionType,
            as: 'transactionType',
            attributes: ['id', 'name', 'code', 'category', 'display_color', 'icon_class'],
          },
          {
            model: PaymentMode,
            as: 'paymentMode',
            attributes: ['id', 'name', 'code', 'display_color', 'icon_class'],
          },
        ],
      });

      logger.info(`Transaction created: ${transactionId} by user ${req.user.id}`);

      // Emit real-time transaction created event
      if (req.io) {
        req.io.emit('transaction-created', {
          type: 'transaction',
          transactionId,
          userId: req.body.userId,
          amount: parseFloat(req.body.amount),
          category: createdTransaction.transactionType.category,
          timestamp: new Date().toISOString(),
          createdBy: req.user.firstName + ' ' + req.user.lastName,
        });
      }

      res.status(201).json({
        success: true,
        message: 'Transaction created successfully',
        data: createdTransaction,
      });
    } catch (error) {
      logger.error('Error creating transaction:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create transaction',
        error: error.message,
      });
    }
  },

  // Update transaction
  async updateTransaction(req, res) {
    try {
      const { id } = req.params;
      const {
        transaction_type_id,
        payment_mode_id,
        amount,
        reference_number,
        description,
        transaction_date,
        status,
        notes,
        metadata,
      } = req.body;

      const transaction = await MemberTransaction.findByPk(id);

      if (!transaction) {
        return res.status(404).json({
          success: false,
          message: 'Transaction not found',
        });
      }

      // Update transaction
      await transaction.update({
        transaction_type_id,
        payment_mode_id,
        amount,
        reference_number,
        description,
        transaction_date,
        status,
        notes,
        metadata,
        processed_by: req.user.id,
        processed_at: new Date(),
      });

      // Fetch updated transaction with associations
      const updatedTransaction = await MemberTransaction.findByPk(id, {
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'firstName', 'lastName', 'email'],
          },
          {
            model: TransactionType,
            as: 'transactionType',
            attributes: ['id', 'name', 'code', 'category', 'display_color', 'icon_class'],
          },
          {
            model: PaymentMode,
            as: 'paymentMode',
            attributes: ['id', 'name', 'code', 'display_color', 'icon_class'],
          },
        ],
      });

      logger.info(`Transaction updated: ${transaction.transaction_id} by user ${req.user.id}`);

      res.json({
        success: true,
        message: 'Transaction updated successfully',
        data: updatedTransaction,
      });
    } catch (error) {
      logger.error('Error updating transaction:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update transaction',
        error: error.message,
      });
    }
  },

  // Delete transaction (soft delete)
  async deleteTransaction(req, res) {
    try {
      const { id } = req.params;

      const transaction = await MemberTransaction.findByPk(id, {
        paranoid: false, // Include soft-deleted records
      });

      if (!transaction) {
        return res.status(404).json({
          success: false,
          message: 'Transaction not found',
        });
      }

      await transaction.destroy();

      logger.info(`Transaction deleted: ${transaction.transaction_id} by user ${req.user.id}`);

      res.json({
        success: true,
        message: 'Transaction deleted successfully',
      });
    } catch (error) {
      logger.error('Error deleting transaction:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete transaction',
        error: error.message,
      });
    }
  },

  // Get transaction statistics
  async getTransactionStats(req, res) {
    try {
      const { user_id, start_date, end_date } = req.query;
      const where = {};

      if (user_id) where.user_id = user_id;
      if (start_date || end_date) {
        where.transaction_date = {};
        if (start_date) where.transaction_date[Op.gte] = new Date(start_date);
        if (end_date) where.transaction_date[Op.lte] = new Date(end_date);
      }

      const stats = await MemberTransaction.findAll({
        where,
        include: [
          {
            model: TransactionType,
            as: 'transactionType',
            attributes: ['category'],
          },
        ],
        attributes: ['amount'],
      });

      const summary = {
        total_transactions: stats.length,
        total_income: 0,
        total_expense: 0,
        net_amount: 0,
      };

      stats.forEach(transaction => {
        const amount = parseFloat(transaction.amount);
        if (transaction.transactionType.category === 'INCOME') {
          summary.total_income += amount;
        } else if (transaction.transactionType.category === 'EXPENSE') {
          summary.total_expense += amount;
        }
      });

      summary.net_amount = summary.total_income - summary.total_expense;

      res.json({
        success: true,
        data: summary,
      });
    } catch (error) {
      logger.error('Error fetching transaction stats:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch transaction statistics',
        error: error.message,
      });
    }
  },
};

export default transactionController;