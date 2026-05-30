import express from 'express';
import { submitResponse, autoSubmitResponse, getResponses } from '../controllers/response.controller.js';
import { protect, optionalAuth } from '../middleware/auth.middleware.js';
import { checkPollExpiry } from '../middleware/expiry.middleware.js';
import { submitResponseValidator } from '../validators/response.validator.js';
import validate from '../middleware/validation.middleware.js';

const router = express.Router();

router.post('/:pollId', optionalAuth, checkPollExpiry, submitResponseValidator, validate, submitResponse);
router.post('/:pollId/auto', optionalAuth, autoSubmitResponse);
router.get('/:pollId', protect, getResponses);

export default router;
