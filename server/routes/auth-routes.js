// routes/authRoutes.js
import express from 'express';
import { startLogin, logoutUser, handleCallback, getMe, checkAuthStatus, unifiedLogin } from '../controllers/auth-controllers/auth-controller.js';
import { verifyAuth } from '../middleware/verify-auth.js';

const router = express.Router();

// make sure cors only allow specific sites to access the routes, specially those without middleware

router.get('/login', startLogin); // redirect to EdITH login 
router.get('/callback', handleCallback); //callback after successful login; pass the token and email

// router.get('/login', unifiedLogin);
router.get('/status', checkAuthStatus); // check authentication status without middleware
router.get('/me', verifyAuth, getMe);
router.post('/logout', verifyAuth, logoutUser);

export default router;
