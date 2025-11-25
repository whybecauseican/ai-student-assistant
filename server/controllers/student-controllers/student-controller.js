// controllers/student-controllers/student-controller.js
import { 
  getStudentCurriculum, 
  getStudentInfo, 
  getStudentSchedule,
  getStudentCgpa,
  getStudentFinalGrades,
  getStudentTermGpa,
  getStudentOcrsGrades,
  getStudentAttendance,
} from '../../services/external-api-service.js';
import { normalizeSchoolYearDigits, normalizeTermNumber, normalizeOcrsGrades, normalizeAttendance } from '../../services/student-data-helpers.js';

/**
 * GET /api/students/curriculum
 * Get student curriculum with grades
 */
export const getCurriculum = async (req, res) => {
  const startTime = Date.now();
  const userId = req.user._id;
  const userEmail = req.user.email;
  const id_number = req.user.id_number;

  // console.log(`\n📚 [CURRICULUM] Request started - User: ${userEmail} (${id_number || 'no id_number'})`);

  try {
    // Check if user has id_number
    if (!id_number) {
      // console.log(`❌ [CURRICULUM] User ${userEmail} does not have an id_number`);
      return res.status(400).json({
        success: false,
        message: 'Student ID number not found. Please contact administrator.',
        error: 'Missing id_number'
      });
    }

    // Fetch curriculum from external API
    const curriculumData = await getStudentCurriculum(id_number);

    const duration = Date.now() - startTime;
    // console.log(`✅ [CURRICULUM] Request completed in ${duration}ms - User: ${userEmail}`);

    res.status(200).json({
      success: true,
      message: 'Curriculum data retrieved successfully',
      data: curriculumData,
      id_number: id_number
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ [CURRICULUM] Error after ${duration}ms:`, error.message);
    
    // Determine error type and provide appropriate message
    let statusCode = 500;
    let errorMessage = 'Failed to retrieve curriculum data';

    if (error.message.includes('status 404')) {
      statusCode = 404;
      errorMessage = 'Curriculum data not found for this student';
    } else if (error.message.includes('status 401') || error.message.includes('status 403')) {
      statusCode = 503;
      errorMessage = 'External API authentication failed. Please contact administrator.';
    } else if (error.message.includes('fetch')) {
      statusCode = 503;
      errorMessage = 'Unable to connect to external API. Please try again later.';
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: error.message,
      id_number: id_number
    });
  }
};

/**
 * GET /api/students/info
 * Get student information
 */
export const getInfo = async (req, res) => {
  const startTime = Date.now();
  const userId = req.user._id;
  const userEmail = req.user.email;
  const id_number = req.user.id_number;

  // console.log(`\n👤 [STUDENT INFO] Request started - User: ${userEmail} (${id_number || 'no id_number'})`);

  try {
    // Check if user has id_number
    if (!id_number) {
      // console.log(`❌ [STUDENT INFO] User ${userEmail} does not have an id_number`);
      return res.status(400).json({
        success: false,
        message: 'Student ID number not found. Please contact administrator.',
        error: 'Missing id_number'
      });
    }

    // Fetch student info from external API
    const studentInfo = await getStudentInfo(id_number);

    const duration = Date.now() - startTime;
    // console.log(`✅ [STUDENT INFO] Request completed in ${duration}ms - User: ${userEmail}`);

    res.status(200).json({
      success: true,
      message: 'Student information retrieved successfully',
      data: studentInfo,
      id_number: id_number
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ [STUDENT INFO] Error after ${duration}ms:`, error.message);
    
    // Determine error type and provide appropriate message
    let statusCode = 500;
    let errorMessage = 'Failed to retrieve student information';

    if (error.message.includes('status 404')) {
      statusCode = 404;
      errorMessage = 'Student information not found';
    } else if (error.message.includes('status 401') || error.message.includes('status 403')) {
      statusCode = 503;
      errorMessage = 'External API authentication failed. Please contact administrator.';
    } else if (error.message.includes('fetch')) {
      statusCode = 503;
      errorMessage = 'Unable to connect to external API. Please try again later.';
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: error.message,
      id_number: id_number
    });
  }
};

/**
 * GET /api/students/schedule
 * Get student schedule
 */
export const getSchedule = async (req, res) => {
  const startTime = Date.now();
  const userId = req.user._id;
  const userEmail = req.user.email;
  const id_number = req.user.id_number;

  // console.log(`\n📅 [SCHEDULE] Request started - User: ${userEmail} (${id_number || 'no id_number'})`);

  try {
    // Check if user has id_number
    if (!id_number) {
      // console.log(`❌ [SCHEDULE] User ${userEmail} does not have an id_number`);
      return res.status(400).json({
        success: false,
        message: 'Student ID number not found. Please contact administrator.',
        error: 'Missing id_number'
      });
    }

    // Fetch schedule from external API
    const scheduleData = await getStudentSchedule(id_number);

    const duration = Date.now() - startTime;
    // console.log(`✅ [SCHEDULE] Request completed in ${duration}ms - User: ${userEmail}`);

    res.status(200).json({
      success: true,
      message: 'Schedule data retrieved successfully',
      data: scheduleData,
      id_number: id_number
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ [SCHEDULE] Error after ${duration}ms:`, error.message);
    
    // Determine error type and provide appropriate message
    let statusCode = 500;
    let errorMessage = 'Failed to retrieve schedule data';

    if (error.message.includes('status 404')) {
      statusCode = 404;
      errorMessage = 'Schedule data not found for this student';
    } else if (error.message.includes('status 401') || error.message.includes('status 403')) {
      statusCode = 503;
      errorMessage = 'External API authentication failed. Please contact administrator.';
    } else if (error.message.includes('fetch')) {
      statusCode = 503;
      errorMessage = 'Unable to connect to external API. Please try again later.';
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: error.message,
      id_number: id_number
    });
  }
};

/**
 * GET /api/students/cgpa
 * Get student CGPA
 */
export const getCgpa = async (req, res) => {
  const startTime = Date.now();
  const userId = req.user._id;
  const userEmail = req.user.email;
  const id_number = req.user.id_number;

  try {
    if (!id_number) {
      return res.status(400).json({
        success: false,
        message: 'Student ID number not found. Please contact administrator.',
        error: 'Missing id_number'
      });
    }

    const cgpaData = await getStudentCgpa(id_number);

    const duration = Date.now() - startTime;

    res.status(200).json({
      success: true,
      message: 'CGPA data retrieved successfully',
      data: cgpaData,
      id_number: id_number
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ [CGPA] Error after ${duration}ms:`, error.message);
    
    let statusCode = 500;
    let errorMessage = 'Failed to retrieve CGPA data';

    if (error.message.includes('status 404')) {
      statusCode = 404;
      errorMessage = 'CGPA data not found for this student';
    } else if (error.message.includes('status 401') || error.message.includes('status 403')) {
      statusCode = 503;
      errorMessage = 'External API authentication failed. Please contact administrator.';
    } else if (error.message.includes('fetch')) {
      statusCode = 503;
      errorMessage = 'Unable to connect to external API. Please try again later.';
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: error.message,
      id_number: id_number
    });
  }
};

/**
 * GET /api/students/final-grades
 * Get student final grades (TOR)
 */
export const getFinalGrades = async (req, res) => {
  const startTime = Date.now();
  const userId = req.user._id;
  const userEmail = req.user.email;
  const id_number = req.user.id_number;

  try {
    if (!id_number) {
      return res.status(400).json({
        success: false,
        message: 'Student ID number not found. Please contact administrator.',
        error: 'Missing id_number'
      });
    }

    const finalGradesData = await getStudentFinalGrades(id_number);
    const duration = Date.now() - startTime;

    res.status(200).json({
      success: true,
      message: 'Final grades retrieved successfully',
      data: finalGradesData,
      id_number: id_number,
      duration,
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ [FINAL GRADES] Error after ${duration}ms:`, error.message);

    let statusCode = 500;
    let errorMessage = 'Failed to retrieve final grades data';

    if (error.message.includes('status 404')) {
      statusCode = 404;
      errorMessage = 'Final grades not found for this student';
    } else if (error.message.includes('status 401') || error.message.includes('status 403')) {
      statusCode = 503;
      errorMessage = 'External API authentication failed. Please contact administrator.';
    } else if (error.message.includes('fetch')) {
      statusCode = 503;
      errorMessage = 'Unable to connect to external API. Please try again later.';
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: error.message,
      id_number: id_number
    });
  }
};

/**
 * GET /api/students/tgpa
 * Get student term GPA records (TGPA)
 */
export const getTermGpa = async (req, res) => {
  const startTime = Date.now();
  const id_number = req.user.id_number;

  try {
    if (!id_number) {
      return res.status(400).json({
        success: false,
        message: 'Student ID number not found. Please contact administrator.',
        error: 'Missing id_number'
      });
    }

    const termGpaData = await getStudentTermGpa(id_number);
    const duration = Date.now() - startTime;

    res.status(200).json({
      success: true,
      message: 'Term GPA data retrieved successfully',
      data: termGpaData,
      id_number,
      duration,
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ [TGPA] Error after ${duration}ms:`, error.message);

    let statusCode = 500;
    let errorMessage = 'Failed to retrieve term GPA data';

    if (error.message.includes('status 404')) {
      statusCode = 404;
      errorMessage = 'Term GPA data not found for this student';
    } else if (error.message.includes('status 401') || error.message.includes('status 403')) {
      statusCode = 503;
      errorMessage = 'External API authentication failed. Please contact administrator.';
    } else if (error.message.includes('fetch')) {
      statusCode = 503;
      errorMessage = 'Unable to connect to external API. Please try again later.';
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: error.message,
      id_number,
    });
  }
};

/**
 * GET /api/students/ocrs-grades
 * Get OCRS grades (activities/quizzes/etc.) for a specific SY + term
 */
export const getOcrsGrades = async (req, res) => {
  const startTime = Date.now();
  const id_number = req.user.id_number;
  const { sy, term } = req.query;

  try {
    if (!id_number) {
      return res.status(400).json({
        success: false,
        message: 'Student ID number not found. Please contact administrator.',
        error: 'Missing id_number',
      });
    }

    const normalizedSyInput = normalizeSchoolYearDigits(sy);
    const normalizedTerm = normalizeTermNumber(term);

    if (!normalizedSyInput || normalizedTerm === null) {
      return res.status(400).json({
        success: false,
        message: 'Both school year (sy) and term are required. Example: sy=20242025&term=1',
        error: 'Invalid sy or term',
      });
    }

    const resolvedSy =
      normalizedSyInput.length === 4
        ? `${normalizedSyInput}${Number.parseInt(normalizedSyInput, 10) + 1}`
        : normalizedSyInput;

    const ocrsData = await getStudentOcrsGrades(id_number, {
      sy: resolvedSy,
      term: normalizedTerm,
    });

    const normalizedGrades = normalizeOcrsGrades(ocrsData);
    const duration = Date.now() - startTime;

    res.status(200).json({
      success: true,
      message: 'OCRS grades retrieved successfully',
      data: normalizedGrades,
      sy: resolvedSy,
      term: normalizedTerm,
      rawData: ocrsData,
      duration,
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ [OCRS GRADES] Error after ${duration}ms:`, error.message);

    let statusCode = 500;
    let errorMessage = 'Failed to retrieve OCRS grades';

    if (error.message.includes('status 404')) {
      statusCode = 404;
      errorMessage = 'OCRS grades not found for the requested term/school year';
    } else if (error.message.includes('status 401') || error.message.includes('status 403')) {
      statusCode = 503;
      errorMessage = 'External API authentication failed. Please contact administrator.';
    } else if (error.message.includes('fetch')) {
      statusCode = 503;
      errorMessage = 'Unable to connect to external API. Please try again later.';
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: error.message,
      sy,
      term,
    });
  }
};

/**
 * GET /api/students/attendance
 * Get student attendance (late and absent records) for a specific term and school year
 */
export const getAttendance = async (req, res) => {
  const startTime = Date.now();
  const id_number = req.user.id_number;
  const { sy, term } = req.query;

  try {
    if (!id_number) {
      return res.status(400).json({
        success: false,
        message: 'Student ID number not found. Please contact administrator.',
        error: 'Missing id_number',
      });
    }

    if (!sy || !term) {
      return res.status(400).json({
        success: false,
        message: 'School year and term are required.',
        error: 'Missing sy or term',
      });
    }

    // Ensure we have an 8-digit school year format
    let resolvedSy = sy;
    if (resolvedSy && resolvedSy.length === 4) {
      const startYear = Number.parseInt(resolvedSy, 10);
      const endYear = startYear + 1;
      resolvedSy = `${startYear}${endYear}`;
    }

    const resolvedTerm = Number.parseInt(term, 10);
    if (!resolvedSy || resolvedSy.length !== 8 || isNaN(resolvedTerm) || resolvedTerm < 1 || resolvedTerm > 3) {
      return res.status(400).json({
        success: false,
        message: 'Invalid school year or term format. Please use YYYY-YYYY or YYYYYYYY for SY and 1/2/3 for term.',
        error: 'Invalid sy or term',
      });
    }

    const attendanceData = await getStudentAttendance(id_number, {
      sy: resolvedSy,
      term: resolvedTerm,
    });

    // Pass context (sy and term) since API response doesn't include them
    const normalizedAttendance = normalizeAttendance(attendanceData, {
      sy: resolvedSy,
      term: resolvedTerm,
    });
    const duration = Date.now() - startTime;

    res.status(200).json({
      success: true,
      message: 'Attendance records retrieved successfully',
      data: normalizedAttendance,
      id_number,
      sy: resolvedSy,
      term: resolvedTerm,
      duration,
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ [ATTENDANCE] Error after ${duration}ms:`, error.message);

    let statusCode = 500;
    let errorMessage = 'Failed to retrieve attendance records';

    if (error.message.includes('status 404')) {
      statusCode = 404;
      errorMessage = 'Attendance records not found for the requested term/school year';
    } else if (error.message.includes('status 401') || error.message.includes('status 403')) {
      statusCode = 503;
      errorMessage = 'External API authentication failed. Please contact administrator.';
    } else if (error.message.includes('fetch')) {
      statusCode = 503;
      errorMessage = 'Unable to connect to external API. Please try again later.';
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: error.message,
      sy,
      term,
    });
  }
};

