import express from 'express';
import { handleChatStream } from '../controllers/chat-controllers/chat-stream-controller.js';
// import { handleChatHistory } from '../controllers/chat/handleChatHistory.js';
import { verifyAuth } from '../middleware/verify-auth.js';
const router = express.Router();

// POST /chat-stream
router.post('/chat-stream',verifyAuth, handleChatStream);
// router.get('/chat/history', handleChatHistory);

export default router; 