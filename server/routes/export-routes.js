// routes/export-routes.js
import express from 'express';
import { exportCurriculumToExcel } from '../controllers/export-controllers/export-controller.js';
import { verifyAuth } from '../middleware/verify-auth.js';

const router = express.Router();

// All export routes require authentication
// GET /api/export/excel - Export student curriculum to Excel
router.get('/excel', verifyAuth, exportCurriculumToExcel);

export default router;

