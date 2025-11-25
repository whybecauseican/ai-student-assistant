import express from 'express';
import { handleChatStream, getChatHistoryByConvoId, getAllChatHistoryByUser, deleteChatHistoryByConvoId, handleChat } from '../controllers/chat-controllers/chat-stream-controller.js';
import { getPersonalizedGreeting } from '../controllers/chat-controllers/greeting-controller.js';
import { getAcademicCalendarIntro } from '../controllers/chat-controllers/academic-calendar-controller.js';
// import { handleChatHistory } from '../controllers/chat/handleChatHistory.js';
import { verifyAuth } from '../middleware/verify-auth.js';
const router = express.Router();

// GET /chat/greeting - Get personalized greeting
router.get('/greeting', verifyAuth, getPersonalizedGreeting);
router.get('/academic-calendar-intro', verifyAuth, getAcademicCalendarIntro);

// POST /chat-stream
router.post('/chat-stream', verifyAuth, handleChatStream);

//for widget
router.post('/chat-widget', handleChat);


router.get('/chat-history/:convoId', verifyAuth, getChatHistoryByConvoId)
router.get('/chat-history', verifyAuth, getAllChatHistoryByUser);
router.patch('/chat-history/:convoId/delete', verifyAuth, deleteChatHistoryByConvoId)


export default router; 