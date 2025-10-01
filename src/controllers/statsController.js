import { Op, fn, col } from 'sequelize';
import {
  SupportTicket,
  TodoTask,
  TimelineEvent,
  User,
} from '../models/index.js';
import logger from '../config/logger.js';

// @desc    Get application statistics
// @route   GET /api/v1/stats
// @access  Private (Admin)
export const getAppStats = async (req, res) => {
  try {
    // Get user statistics
    const totalUsers = await User.count({ where: { isActive: true } });
    const newUsersThisMonth = await User.count({
      where: {
        isActive: true,
        createdAt: {
          [Op.gte]: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        },
      },
    });

    // Get todo statistics
    const totalTodos = await TodoTask.count();
    const completedTodos = await TodoTask.count({ where: { completed: true } });
    const pendingTodos = totalTodos - completedTodos;

    // Get support ticket statistics
    const totalTickets = await SupportTicket.count();
    const openTickets = await SupportTicket.count({ where: { status: 'open' } });
    const resolvedTickets = await SupportTicket.count({ where: { status: 'resolved' } });

    // Get timeline events count
    const totalEvents = await TimelineEvent.count();

    // Calculate completion rate
    const todoCompletionRate = totalTodos > 0 ? ((completedTodos / totalTodos) * 100).toFixed(1) : 0;
    const ticketResolutionRate = totalTickets > 0 ? ((resolvedTickets / totalTickets) * 100).toFixed(1) : 0;

    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          newThisMonth: newUsersThisMonth,
          change: newUsersThisMonth > 0 ? `+${newUsersThisMonth}` : '0',
        },
        todos: {
          total: totalTodos,
          completed: completedTodos,
          pending: pendingTodos,
          completionRate: todoCompletionRate,
        },
        tickets: {
          total: totalTickets,
          open: openTickets,
          resolved: resolvedTickets,
          resolutionRate: ticketResolutionRate,
        },
        events: {
          total: totalEvents,
        },
        generatedAt: new Date(),
      },
    });
  } catch (error) {
    logger.error('Get app stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching application statistics',
    });
  }
};

// @desc    Get user activity statistics
// @route   GET /api/v1/stats/activity
// @access  Private (Admin)
export const getUserActivity = async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days, 10));

    // Get daily user registrations
    const userRegistrations = await User.findAll({
      attributes: [
        [fn('DATE', col('created_at')), 'date'],
        [fn('COUNT', col('id')), 'count'],
      ],
      where: {
        createdAt: {
          [Op.gte]: startDate,
        },
      },
      group: [fn('DATE', col('created_at'))],
      order: [[fn('DATE', col('created_at')), 'ASC']],
    });

    // Get daily todo completions
    const todoCompletions = await TodoTask.findAll({
      attributes: [
        [fn('DATE', col('completed_at')), 'date'],
        [fn('COUNT', col('id')), 'count'],
      ],
      where: {
        completed: true,
        completedAt: {
          [Op.gte]: startDate,
        },
      },
      group: [fn('DATE', col('completed_at'))],
      order: [[fn('DATE', col('completed_at')), 'ASC']],
    });

    // Get daily ticket creations
    const ticketCreations = await SupportTicket.findAll({
      attributes: [
        [fn('DATE', col('created_at')), 'date'],
        [fn('COUNT', col('id')), 'count'],
      ],
      where: {
        createdAt: {
          [Op.gte]: startDate,
        },
      },
      group: [fn('DATE', col('created_at'))],
      order: [[fn('DATE', col('created_at')), 'ASC']],
    });

    res.json({
      success: true,
      data: {
        userRegistrations,
        todoCompletions,
        ticketCreations,
        dateRange: {
          start: startDate,
          end: new Date(),
          days: parseInt(days, 10),
        },
      },
    });
  } catch (error) {
    logger.error('Get user activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user activity statistics',
    });
  }
};

// @desc    Get performance metrics
// @route   GET /api/v1/stats/performance
// @access  Private (Admin)
export const getPerformanceMetrics = async (req, res) => {
  try {
    // Calculate average response times (simulated)
    const avgResponseTime = Math.floor(Math.random() * 100) + 50; // 50-150ms
    const uptime = process.uptime();

    // Memory usage
    const memoryUsage = process.memoryUsage();

    // Active connections (simulated)
    const activeConnections = Math.floor(Math.random() * 50) + 10;

    res.json({
      success: true,
      data: {
        responseTime: {
          average: avgResponseTime,
          unit: 'ms',
        },
        uptime: {
          seconds: Math.floor(uptime),
          human: formatUptime(uptime),
        },
        memory: {
          used: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
          total: Math.round(memoryUsage.heapTotal / 1024 / 1024), // MB
          external: Math.round(memoryUsage.external / 1024 / 1024), // MB
          unit: 'MB',
        },
        connections: {
          active: activeConnections,
        },
        environment: process.env.NODE_ENV,
        timestamp: new Date(),
      },
    });
  } catch (error) {
    logger.error('Get performance metrics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching performance metrics',
    });
  }
};

// Helper function to format uptime
function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  return `${days}d ${hours}h ${minutes}m ${secs}s`;
}
