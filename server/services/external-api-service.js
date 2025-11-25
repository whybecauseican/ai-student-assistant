// services/external-api-service.js
// Service to interact with external student API

const EXTERNAL_API_BASE_URL = process.env.EXTERNAL_API_BASE_URL || '';
const EXTERNAL_API_USERNAME = process.env.EXTERNAL_API_USERNAME;
const EXTERNAL_API_PASSWORD = process.env.EXTERNAL_API_PASSWORD;

if (!EXTERNAL_API_BASE_URL) {
  throw new Error('External API base URL is not configured. Set EXTERNAL_API_BASE_URL in the environment.');
}

if (!EXTERNAL_API_USERNAME || !EXTERNAL_API_PASSWORD) {
  throw new Error('External API credentials are not configured. Set EXTERNAL_API_USERNAME and EXTERNAL_API_PASSWORD in the environment.');
}

/**
 * Makes a request to the external student API
 * @param {string} endpoint - The endpoint to call (e.g., 'students_curriculum_with_grades_ai')
 * @param {string} id_number - The student ID number
 * @returns {Promise<Object>} - The API response
 */
export const callExternalStudentAPI = async (endpoint, id_number, extraParams = {}) => {
  try {
    const searchParams = new URLSearchParams();
    if (id_number) {
      searchParams.append('id_number', id_number);
    }
    Object.entries(extraParams || {}).forEach(([key, value]) => {
      if (value === undefined || value === null) return;
      searchParams.append(key, value);
    });
    const url = `${EXTERNAL_API_BASE_URL}/${endpoint}?${searchParams.toString()}`;
    
    console.log(`📡 SIS → ${endpoint} (params: ${searchParams.toString()})`);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'username': EXTERNAL_API_USERNAME,
        'password': EXTERNAL_API_PASSWORD,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ External API error (${response.status}):`, errorText);
      throw new Error(`External API returned status ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    console.log(
      `✅ SIS ← ${endpoint} returned ${
        Array.isArray(data) ? data.length : typeof data === 'object' && data ? Object.keys(data).length : 1
      } record(s)`
    );
    
    return data;
  } catch (error) {
    console.error(`❌ Error calling external API ${endpoint}:`, error.message);
    throw error;
  }
};

/**
 * Get student curriculum with grades
 */
export const getStudentCurriculum = async (id_number) => {
  return await callExternalStudentAPI('students_curriculum_with_grades_ai', id_number);
};

/**
 * Get student information
 */
export const getStudentInfo = async (id_number) => {
  return await callExternalStudentAPI('stud_info_ai', id_number);
};

/**
 * Get student schedule
 */
export const getStudentSchedule = async (id_number) => {
  return await callExternalStudentAPI('schedule_ai', id_number);
};

/**
 * Get student CGPA
 */
export const getStudentCgpa = async (id_number) => {
  return await callExternalStudentAPI('get_cgpa_ai', id_number);
};

/**
 * Get student final grades (TOR)
 */
export const getStudentFinalGrades = async (id_number) => {
  return await callExternalStudentAPI('get_grades_ai', id_number);
};

/**
 * Get student Term GPA (TGPA) records
 */
export const getStudentTermGpa = async (id_number) => {
  return await callExternalStudentAPI('get_tgpa_ai', id_number);
};

/**
 * Get OCRS grades (activities/quizzes/etc.) for a specific term and school year
 * @param {string} id_number
 * @param {{ sy: string, term: number|string }} options
 */
export const getStudentOcrsGrades = async (id_number, { sy, term }) => {
  if (!sy || term === undefined || term === null) {
    throw new Error('sy and term are required to fetch OCRS grades');
  }
  return await callExternalStudentAPI('get_ocrs_grades_ai', id_number, {
    sy,
    term,
  });
};

/**
 * Get student attendance (late and absent records) for a specific term and school year
 * @param {string} id_number
 * @param {{ sy: string, term: number|string }} options
 */
export const getStudentAttendance = async (id_number, { sy, term }) => {
  if (!sy || term === undefined || term === null) {
    throw new Error('sy and term are required to fetch attendance records');
  }
  return await callExternalStudentAPI('get_absent_late_ai', id_number, {
    sy,
    term,
  });
};

