import {
  body, param, query, validationResult,
} from 'express-validator';

export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation errors',
      errors: errors.array(),
    });
  }
  next();
};

// Auth validation rules
export const registerValidation = [
  body('firstName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters'),
  body('lastName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number')
    .matches(/(?=.*[@$&^!%*?])/)
    .withMessage('Password must contain at least one special character (@, $, &, ^, !, %, *, ?)'),
  body('role')
    .optional()
    .isIn(['admin', 'user', 'manager'])
    .withMessage('Role must be admin, user, or manager'),
  body('nationalId')
    .optional()
    .isLength({ min: 6, max: 20 })
    .withMessage('National ID must be between 6 and 20 digits')
    .isNumeric()
    .withMessage('National ID must contain only numbers'),
  body('phoneNumber')
    .optional()
    .matches(/^\+254\d{9}$/)
    .withMessage('Phone number must be in format +254XXXXXXXXX (Kenyan format)'),
  body('department')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Department name must be between 2 and 100 characters'),
];

export const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];

export const updateUserValidation = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters'),
  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('role')
    .optional()
    .isIn(['admin', 'user', 'manager'])
    .withMessage('Role must be admin, user, or manager'),
  body('nationalId')
    .optional()
    .isLength({ min: 6, max: 20 })
    .withMessage('National ID must be between 6 and 20 digits')
    .isNumeric()
    .withMessage('National ID must contain only numbers'),
  body('phoneNumber')
    .optional()
    .matches(/^\+254\d{9}$/)
    .withMessage('Phone number must be in format +254XXXXXXXXX (Kenyan format)'),
  body('department')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Department name must be between 2 and 100 characters'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean value'),
];

export const updateProfileValidation = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters'),
  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters'),
  body('avatar')
    .optional()
    // .isURL() - for valid url only
    .custom((value) => {
      // Allow full URLs or relative paths starting with /
      if (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('/')) {
        return true;
      }
      throw new Error('Avatar must be a valid URL or path');
    })
    .withMessage('Avatar must be a valid URL or path'),
  body('nationalId')
    .optional()
    .isLength({ min: 6, max: 20 })
    .withMessage('National ID must be between 6 and 20 digits')
    .isNumeric()
    .withMessage('National ID must contain only numbers'),
  body('phoneNumber')
    .optional()
    .matches(/^\+254\d{9}$/)
    .withMessage('Phone number must be in format +254XXXXXXXXX (Kenyan format)'),
  body('department')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Department name must be between 2 and 100 characters'),
];

// Beneficiary validation rules
export const beneficiaryValidation = [
  body('fullName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
  body('email')
    .optional({ checkFalsy: true })
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('dateOfBirth')
    .optional({ checkFalsy: true })
    .isDate()
    .withMessage('Please provide a valid date of birth')
    .custom((value) => {
      if (value && new Date(value) > new Date()) {
        throw new Error('Date of birth cannot be in the future');
      }
      return true;
    }),
  body('relationship')
    .custom((value) => {
      const validRelationships = ['spouse', 'child', 'parent', 'sibling', 'other'];
      if (!validRelationships.includes(value.toLowerCase())) {
        throw new Error('Relationship must be one of: spouse, child, parent, sibling, other');
      }
      return true;
    })
    .customSanitizer((value) => value.toLowerCase()),
  body('percentage')
    .isFloat({ min: 0.01, max: 100.00 })
    .withMessage('Percentage must be between 0.01 and 100.00'),
];

export const updateBeneficiaryValidation = [
  body('fullName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
  body('email')
    .optional({ checkFalsy: true })
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('dateOfBirth')
    .optional({ checkFalsy: true })
    .isDate()
    .withMessage('Please provide a valid date of birth')
    .custom((value) => {
      if (value && new Date(value) > new Date()) {
        throw new Error('Date of birth cannot be in the future');
      }
      return true;
    }),
  body('relationship')
    .optional()
    .isIn(['spouse', 'child', 'parent', 'sibling', 'other'])
    .withMessage('Relationship must be one of: spouse, child, parent, sibling, other'),
  body('percentage')
    .optional()
    .isFloat({ min: 0.01, max: 100.00 })
    .withMessage('Percentage must be between 0.01 and 100.00'),
];

// Parameter validations for beneficiary routes
export const userIdValidation = [
  param('userId')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer'),
];

export const beneficiaryIdValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Beneficiary ID must be a positive integer'),
];

// Todo validation rules
export const todoValidation = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be low, medium, or high'),
  body('dueDate')
    .optional()
    .isISO8601()
    .withMessage('Due date must be a valid date'),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Category must not exceed 50 characters'),
];

// Support ticket validation rules
export const ticketValidation = [
  body('title')
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 5000 })
    .withMessage('Description must be between 10 and 5000 characters'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'urgent'])
    .withMessage('Priority must be low, medium, high, or urgent'),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Category must not exceed 50 characters'),
];

// Timeline event validation rules
export const timelineEventValidation = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  body('type')
    .optional()
    .isIn(['info', 'success', 'warning', 'error', 'update'])
    .withMessage('Type must be info, success, warning, error, or update'),
];

// Parameter validation
export const idValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID must be a positive integer'),
];

// Query validation
export const paginationValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
];
