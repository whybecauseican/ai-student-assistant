import express from 'express';
import { handleChatStream } from '../controllers/chat-controllers/chatStreamController.js';
// import { handleChatHistory } from '../controllers/chat/handleChatHistory.js';

const router = express.Router();

// POST /chat-stream
router.post('/chat-stream', handleChatStream);
// router.get('/chat/history', handleChatHistory);

export default router; 