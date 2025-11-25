// routes/student-routes.js
import express from 'express';
import { getCurriculum, getInfo, getSchedule, getCgpa, getFinalGrades, getTermGpa, getOcrsGrades, getAttendance } from '../controllers/student-controllers/student-controller.js';
import { verifyAuth } from '../middleware/verify-auth.js';

const router = express.Router();

// All student routes require authentication
// GET /api/students/curriculum - Get student curriculum with grades
router.get('/curriculum', verifyAuth, getCurriculum);

// GET /api/students/info - Get student information
router.get('/info', verifyAuth, getInfo);

// GET /api/students/schedule - Get student schedule
router.get('/schedule', verifyAuth, getSchedule);

// GET /api/students/cgpa - Get student CGPA
router.get('/cgpa', verifyAuth, getCgpa);

// GET /api/students/final-grades - Get student TOR / final grades
router.get('/final-grades', verifyAuth, getFinalGrades);

// GET /api/students/tgpa - Get student term GWA/TGPA records
router.get('/tgpa', verifyAuth, getTermGpa);

// GET /api/students/ocrs-grades - Get OCRS grades for a given term and school year
router.get('/ocrs-grades', verifyAuth, getOcrsGrades);

// GET /api/students/attendance - Get attendance records (late and absent) for a given term and school year
router.get('/attendance', verifyAuth, getAttendance);

export default router;

