import { body } from 'express-validator';

export const contactRules = [
  body('name')
    .isString()
    .withMessage('Name must be 2–50 characters')
    .bail()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be 2–50 characters'),
  body('email')
    .isString()
    .withMessage('Email is required')
    .bail()
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Email is invalid'),
  body('subject')
    .isString()
    .withMessage('Subject must be 3–100 characters')
    .bail()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Subject must be 3–100 characters'),
  body('message')
    .isString()
    .withMessage('Message must be 10–2000 characters')
    .bail()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Message must be 10–2000 characters'),
];
