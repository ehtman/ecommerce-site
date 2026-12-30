import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware.js';
import { contactLimiter } from '../../middleware/rateLimit.middleware.js';
import * as c from './contact.controller.js';
import { contactRules } from './contact.validation.js';

const router = Router();

router.post('/', contactLimiter, validate(contactRules), c.submit);

export default router;
