import {
  DashboardStat,
  SupportTicket,
  TodoTask,
  TimelineEvent,
  ChartData,
  User,
} from '../models/index.js';
import logger from '../config/logger.js';

// @desc    Get dashboard overview
// @route   GET /api/v1/dashboard
// @access  Private
export const getDashboardOverview = async (req, res) => {
  try {
    // Get dashboard statistics
    const stats = await DashboardStat.findAll({
      where: { isActive: true },
      order: [['createdAt', 'ASC']],
    });

    // Get recent support tickets
    const supportTickets = await SupportTicket.findAll({
      limit: 10,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'firstName', 'lastName', 'email'],
        },
      ],
    });

    // Get chart data
    const chartData = await ChartData.findAll({
      where: { isActive: true },
      order: [['chartType', 'ASC'], ['chartKey', 'ASC']],
    });

    // Get recent timeline events
    const timelineEvents = await TimelineEvent.findAll({
      limit: 20,
      where: { isPublic: true },
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'firstName', 'lastName', 'avatar'],
        },
      ],
    });

    res.json({
      success: true,
      data: {
        stats,
        supportTickets,
        chartData,
        timelineEvents,
        lastUpdated: new Date(),
      },
    });
  } catch (error) {
    logger.error('Dashboard overview error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard data',
    });
  }
};

// @desc    Get dashboard statistics
// @route   GET /api/v1/dashboard/stats
// @access  Private
export const getDashboardStats = async (req, res) => {
  try {
    const stats = await DashboardStat.findAll({
      where: { isActive: true },
      order: [['category', 'ASC'], ['createdAt', 'ASC']],
    });

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    logger.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard statistics',
    });
  }
};

// @desc    Update dashboard statistic
// @route   PUT /api/v1/dashboard/stats/:id
// @access  Private (Admin)
export const updateDashboardStat = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      value, change, changeType,
    } = req.body;

    const stat = await DashboardStat.findByPk(id);

    if (!stat) {
      return res.status(404).json({
        success: false,
        message: 'Dashboard statistic not found',
      });
    }

    // Update stat
    await stat.update({
      previousValue: stat.value, // Move current value to previous
      value,
      change,
      changeType,
    });

    // Emit real-time update via Socket.IO
    const io = req.app.get('socketio');
    io.emit('stat-updated', { stat });

    logger.info(`Dashboard stat updated: ${stat.key} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Dashboard statistic updated successfully',
      data: stat,
    });
  } catch (error) {
    logger.error('Update dashboard stat error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating dashboard statistic',
    });
  }
};

// @desc    Get chart data
// @route   GET /api/v1/dashboard/charts
// @access  Private
export const getChartData = async (req, res) => {
  try {
    const { type, key } = req.query;

    const whereClause = { isActive: true };

    if (type) {
      whereClause.chartType = type;
    }

    if (key) {
      whereClause.chartKey = key;
    }

    const chartData = await ChartData.findAll({
      where: whereClause,
      order: [['chartType', 'ASC'], ['chartKey', 'ASC']],
    });

    res.json({
      success: true,
      data: chartData,
    });
  } catch (error) {
    logger.error('Chart data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching chart data',
    });
  }
};

// @desc    Update chart data
// @route   PUT /api/v1/dashboard/charts/:id
// @access  Private (Admin)
export const updateChartData = async (req, res) => {
  try {
    const { id } = req.params;
    const { data, options } = req.body;

    const chartData = await ChartData.findByPk(id);

    if (!chartData) {
      return res.status(404).json({
        success: false,
        message: 'Chart data not found',
      });
    }

    await chartData.update({ data, options });

    // Emit real-time update via Socket.IO
    const io = req.app.get('socketio');
    io.emit('chart-updated', { chartData });

    logger.info(`Chart data updated: ${chartData.chartKey} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Chart data updated successfully',
      data: chartData,
    });
  } catch (error) {
    logger.error('Update chart data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating chart data',
    });
  }
};

// @desc    Get user-specific dashboard data
// @route   GET /api/v1/dashboard/user
// @access  Private
export const getUserDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user's todos
    const todos = await TodoTask.findAll({
      where: { userId },
      order: [['completed', 'ASC'], ['createdAt', 'DESC']],
      limit: 10,
    });

    // Get user's tickets
    const tickets = await SupportTicket.findAll({
      where: { userId },
      order: [['createdAt', 'DESC']],
      limit: 5,
    });

    // Get user's timeline events
    const timelineEvents = await TimelineEvent.findAll({
      where: { userId },
      order: [['createdAt', 'DESC']],
      limit: 10,
    });

    res.json({
      success: true,
      data: {
        todos,
        tickets,
        timelineEvents,
      },
    });
  } catch (error) {
    logger.error('User dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user dashboard data',
    });
  }
};

// @desc    Refresh dashboard data
// @route   POST /api/v1/dashboard/refresh
// @access  Private
export const refreshDashboard = async (req, res) => {
  try {
    // Simulate data refresh - in real app, this might fetch from external APIs
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Get updated data
    const stats = await DashboardStat.findAll({
      where: { isActive: true },
      order: [['createdAt', 'ASC']],
    });

    const chartData = await ChartData.findAll({
      where: { isActive: true },
      order: [['chartType', 'ASC'], ['chartKey', 'ASC']],
    });

    // Emit real-time update via Socket.IO
    const io = req.app.get('socketio');
    io.emit('dashboard-refreshed', {
      stats,
      chartData,
      timestamp: new Date(),
    });

    logger.info(`Dashboard refreshed by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Dashboard data refreshed successfully',
      data: {
        stats,
        chartData,
        lastUpdated: new Date(),
      },
    });
  } catch (error) {
    logger.error('Refresh dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Error refreshing dashboard data',
    });
  }
};
