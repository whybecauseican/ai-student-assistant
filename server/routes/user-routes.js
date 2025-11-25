// routes/user-routes.js
import express from 'express';
import { getAllUsers, getUserById, updateUser } from '../controllers/user-controllers/user-controller.js';
import { verifyAuth } from '../middleware/verify-auth.js';

const router = express.Router();

// GET /api/users - Get all users (requires authentication)
router.get('/', verifyAuth, getAllUsers);

// GET /api/users/:id - Get user by ID (requires authentication)
router.get('/:id', verifyAuth, getUserById);

// PUT /api/users/:id - Update user by ID (requires authentication)
router.put('/:id', verifyAuth, updateUser);

export default router;

