import express from 'express';
import { verifyAuth } from '../middleware/verify-auth.js';
import { requireAdmin } from '../middleware/require-admin.js';
import {
  refreshStudentCacheByUser,
  clearAllStudentCache,
} from '../controllers/admin-controllers/cache-controller.js';

const router = express.Router();

router.post('/cache/students/:userId/refresh', verifyAuth, requireAdmin, refreshStudentCacheByUser);
router.post('/cache/students/clear', verifyAuth, requireAdmin, clearAllStudentCache);

export default router;

