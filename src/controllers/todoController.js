import { TodoTask } from '../models/index.js';
import logger from '../config/logger.js';

// @desc    Get user's todos
// @route   GET /api/v1/todos
// @access  Private
export const getTodos = async (req, res) => {
  try {
    const {
      page = 1, limit = 10, completed, priority, category,
    } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = { userId: req.user.id };

    if (completed !== undefined) {
      whereClause.completed = completed === 'true';
    }

    if (priority) {
      whereClause.priority = priority;
    }

    if (category) {
      whereClause.category = category;
    }

    const { count, rows: todos } = await TodoTask.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['completed', 'ASC'], ['createdAt', 'DESC']],
    });

    res.json({
      success: true,
      data: {
        todos,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count,
          pages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    logger.error('Get todos error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching todos',
    });
  }
};

// @desc    Create new todo
// @route   POST /api/v1/todos
// @access  Private
export const createTodo = async (req, res) => {
  try {
    const {
      title, description, priority, dueDate, category, tags,
    } = req.body;

    const todo = await TodoTask.create({
      title,
      description,
      priority,
      dueDate,
      category,
      tags,
      userId: req.user.id,
    });

    logger.info(`Todo created: ${todo.title} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      message: 'Todo created successfully',
      data: todo,
    });
  } catch (error) {
    logger.error('Create todo error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating todo',
    });
  }
};

// @desc    Update todo
// @route   PUT /api/v1/todos/:id
// @access  Private
export const updateTodo = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title, description, priority, dueDate, category, tags, completed,
    } = req.body;

    const todo = await TodoTask.findOne({
      where: { id, userId: req.user.id },
    });

    if (!todo) {
      return res.status(404).json({
        success: false,
        message: 'Todo not found',
      });
    }

    const updateData = {
      title: title || todo.title,
      description: description || todo.description,
      priority: priority || todo.priority,
      dueDate: dueDate || todo.dueDate,
      category: category || todo.category,
      tags: tags || todo.tags,
    };

    if (completed !== undefined) {
      updateData.completed = completed;
      updateData.completedAt = completed ? new Date() : null;
    }

    await todo.update(updateData);

    logger.info(`Todo updated: ${todo.title} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Todo updated successfully',
      data: todo,
    });
  } catch (error) {
    logger.error('Update todo error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating todo',
    });
  }
};

// @desc    Delete todo
// @route   DELETE /api/v1/todos/:id
// @access  Private
export const deleteTodo = async (req, res) => {
  try {
    const { id } = req.params;

    const todo = await TodoTask.findOne({
      where: { id, userId: req.user.id },
    });

    if (!todo) {
      return res.status(404).json({
        success: false,
        message: 'Todo not found',
      });
    }

    await todo.destroy();

    logger.info(`Todo deleted: ${todo.title} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Todo deleted successfully',
    });
  } catch (error) {
    logger.error('Delete todo error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting todo',
    });
  }
};

// @desc    Toggle todo completion
// @route   PATCH /api/v1/todos/:id/toggle
// @access  Private
export const toggleTodo = async (req, res) => {
  try {
    const { id } = req.params;

    const todo = await TodoTask.findOne({
      where: { id, userId: req.user.id },
    });

    if (!todo) {
      return res.status(404).json({
        success: false,
        message: 'Todo not found',
      });
    }

    const completed = !todo.completed;
    await todo.update({
      completed,
      completedAt: completed ? new Date() : null,
    });

    logger.info(`Todo toggled: ${todo.title} - ${completed ? 'completed' : 'uncompleted'} by ${req.user.email}`);

    res.json({
      success: true,
      message: `Todo ${completed ? 'completed' : 'uncompleted'} successfully`,
      data: todo,
    });
  } catch (error) {
    logger.error('Toggle todo error:', error);
    res.status(500).json({
      success: false,
      message: 'Error toggling todo',
    });
  }
};
