import { Router } from 'express';
import { AskSchema, FeedbackSchema, askAssistant, getMyAssistantChat, resetAssistantChat, submitFeedback } from '../controllers/aiController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { chatSendLimiter } from '../middlewares/rateLimiter.js';
import { validateBody } from '../middlewares/validateRequest.js';

const router = Router();

router.use(requireAuth);
router.get('/chat', getMyAssistantChat);
router.delete('/chat', resetAssistantChat);
router.post('/ask', chatSendLimiter, validateBody(AskSchema), askAssistant);
router.post('/feedback', validateBody(FeedbackSchema), submitFeedback);

export default router;
