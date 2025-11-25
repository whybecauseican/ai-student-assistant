const getPreviousTermContext = (currentSy, currentTerm, stepsBack = 1) => {
  if (!currentSy || currentTerm === null || currentTerm === undefined) {
    return null;
  }

  let termNumber = parseInt(currentTerm, 10);
  let syDigits = currentSy;

  for (let i = 0; i < stepsBack; i += 1) {
    termNumber -= 1;
    if (termNumber < 1) {
      termNumber = 3;
      const startYear = parseInt(syDigits.slice(0, 4), 10) - 1;
      const endYear = startYear + 1;
      syDigits = `${startYear}${endYear}`;
    }
  }

  return {
    schoolYear: syDigits,
    term: String(termNumber),
  };
};
import Conversation from '../../models/conversation.js';
import User from '../../models/user.js';
import {
  getCachedStudentData,
  setCachedStudentData,
} from '../../services/student-data-cache.js';
import { basicModel, basicModelNoTools } from '../../services/llm.js';
import { sanitizeStudentFacingText } from '../../utils/text-utils.js';
import { buildConversationTranscript } from '../../services/conversation-memory.js';
import { fetchGeneralKnowledgeContext } from '../../services/rag-service.js';
import {
  getCurrentActiveSubjects,
  getCurrentScheduleEntries,
  getSubjectsWithGrade,
  getFailedSubjectsNeedingRetake,
  getFutureSubjectsNextTerm,
  getTermSubjectsByStatus,
  getTermSubjectsWithGrades,
  getScheduleForTerm,
  getTermGwaFromTgpa,
  getCumulativeGwaSummary,
  getFinalGradesForContext,
  getTermGpaRecordsForContext,
  getTermGradeExtremes,
  getOverallTermGpaExtremes,
  normalizeOcrsGrades,
  normalizeAttendance,
  normalizeTermNumber as helperNormalizeTermNumber,
  normalizeSchoolYearDigits as helperNormalizeSchoolYearDigits,
} from '../../services/student-data-helpers.js';
import { getStudentOcrsGrades, getStudentAttendance } from '../../services/external-api-service.js';
import { calculateCost, calculateTokenLimit } from '../../utils/cost-utils.js';
import { getStudentDashboardOrchestrator } from '../../services/student-dashboard-orchestrator.js';
import { callLlmWithDashboard } from '../../services/llm-student-orchestrated.js';

const MODEL_INFO = {
  basicWithTools: {
    id: 'basic_with_tools',
    label: 'GPT-4o-mini',
  },
  basicNoTools: {
    id: 'basic_no_tools',
    label: 'GPT-4o-mini',
  },
  ruleBased: {
    id: 'rule_based',
    label: 'Precomposed Response',
  },
};

const ENABLE_MCP_DEBUG_LOGS = process.env.ENABLE_MCP_DEBUG_LOGS === 'true';
const ENABLE_LEGACY_PRECOMPOSED_RESPONSES = false;

const describeSettledResult = (result) => {
  if (!result) return null;
  if (result.status === 'fulfilled') {
    const value = result.value;
    const count = Array.isArray(value) ? value.length : (value ? 1 : 0);
    return { status: 'fulfilled', count };
  }
  return {
    status: 'rejected',
    error: result.reason?.message || String(result.reason),
  };
};

const sanitizeForDebug = (value) => {
  try {
    return JSON.parse(JSON.stringify(value ?? null));
  } catch (error) {
    return { error: 'Unable to serialize debug payload', message: error.message };
  }
};

const PROMPT_LIMITS = {
  schedule: 40,
  curriculum: 120,
  gradesFlat: 150,
  finalGrades: 120,
  termGpaRecords: 12,
};

const SCHEDULE_PLACEHOLDER = '[[SCHEDULE_TABLE]]';

const mapScheduleEntryForPrompt = (entry) => ({
  day: entry.day || entry.day_of_week || entry.dayOfWeek || null,
  timeStart: entry.time_start || entry.start_time || null,
  timeEnd: entry.time_end || entry.end_time || null,
  courseCode:
    entry.course_code ||
    entry.code ||
    entry.subject_code ||
    entry.courseCode ||
    entry.subjectCode ||
    '',
  courseName: entry.course_title || entry.course_name || entry.name || '',
  section: entry.section || null,
  room: entry.room || entry.classroom || null,
  term: entry.term || entry.term_number || entry.term_name || null,
  sy: entry.sy || entry.school_year || entry.schoolYear || null,
});

const mapCurriculumEntryForPrompt = (entry) => ({
  courseCode: entry.course_code || entry.code || entry.subject_code || '',
  courseName: entry.course_title || entry.course_name || entry.name || '',
  grade: entry.grade ?? entry.final_grade ?? entry.gwa ?? null,
  units: entry.course_units ?? entry.units ?? entry.credit ?? null,
  term: entry.term ?? entry.term_number ?? entry.term_name ?? null,
  sy: entry.sy || entry.school_year || null,
  status: entry.grade_status || entry.gradeStatus || entry.status || null,
});

const mapGradeEntryForPrompt = (entry) => ({
  courseCode: entry.courseCode || entry.course_code || entry.code || '',
  courseName: entry.courseName || entry.course_name || entry.name || '',
  grade: entry.grade ?? entry.finalGrade ?? entry.gwa ?? null,
  units: entry.units ?? null,
  term: entry.term ?? null,
  sy: entry.sy || null,
  status: entry.gradeStatus || entry.status || null,
});

const mapFinalGradeForPrompt = (entry) => ({
  courseCode: entry.course_code || entry.code || '',
  section: entry.section || null,
  grade: entry.grade ?? null,
  term: entry.term ?? null,
  sy: entry.sy || null,
});

const buildDashboardPromptPayload = (dashboardData, { queryResult } = {}) => {
  if (!dashboardData) return null;

  const trimmed = {
    meta: dashboardData.meta
      ? {
          currentSy: dashboardData.meta.currentSy || null,
          currentTerm: dashboardData.meta.currentTerm || null,
        }
      : null,
    studentInfo: dashboardData.studentInfo || null,
    metricsSummary: dashboardData.metricsSummary || null,
    gwaOverall: dashboardData.gwaOverall ?? null,
    gwaByTermDetails: Array.isArray(dashboardData.gwaByTermDetails)
      ? dashboardData.gwaByTermDetails.slice(-6)
      : [],
    cgpa: dashboardData.cgpa || null,
    retakes: dashboardData.retakes || [],
  };

  const scheduleEntries = Array.isArray(dashboardData.schedule) ? dashboardData.schedule : [];
  const trimmedSchedule = scheduleEntries.slice(-PROMPT_LIMITS.schedule).map(mapScheduleEntryForPrompt);
  if (trimmedSchedule.length > 0) {
    trimmed.schedule = trimmedSchedule;
  }

  const curriculumEntries = Array.isArray(dashboardData.curriculum) ? dashboardData.curriculum : [];
  if (curriculumEntries.length > 0) {
    trimmed.curriculum = curriculumEntries
      .slice(-PROMPT_LIMITS.curriculum)
      .map(mapCurriculumEntryForPrompt);
  }

  const gradesFlatEntries = Array.isArray(dashboardData.gradesFlat) ? dashboardData.gradesFlat : [];
  if (gradesFlatEntries.length > 0) {
    trimmed.gradesFlat = gradesFlatEntries.slice(-PROMPT_LIMITS.gradesFlat).map(mapGradeEntryForPrompt);
  }

  const finalGradeEntries = Array.isArray(dashboardData.finalGrades) ? dashboardData.finalGrades : [];
  if (finalGradeEntries.length > 0) {
    trimmed.finalGrades = finalGradeEntries
      .slice(-PROMPT_LIMITS.finalGrades)
      .map(mapFinalGradeForPrompt);
  }

  const termGpaEntries = Array.isArray(dashboardData.termGpaRecords)
    ? dashboardData.termGpaRecords
    : [];
  if (termGpaEntries.length > 0) {
    trimmed.termGpaRecords = termGpaEntries.slice(-PROMPT_LIMITS.termGpaRecords);
  }

  if (dashboardData.gradesByTerm) {
    trimmed.gradesByTerm = dashboardData.gradesByTerm;
  }

  return trimmed;
};

const toShortTimeDisplay = (value) => {
  if (!value) return null;
  const str = value.toString().trim();
  if (str.length >= 5) {
    return str.slice(0, 5);
  }
  return str;
};

const formatScheduleTimeRange = (entry = {}) => {
  const start =
    entry.timeStart || entry.time_start || entry.start_time || entry.time || entry.timeDisplay;
  const end = entry.timeEnd || entry.time_end || entry.end_time;
  const shortStart = toShortTimeDisplay(start);
  const shortEnd = toShortTimeDisplay(end);
  if (shortStart && shortEnd) {
    return `${shortStart} - ${shortEnd}`;
  }
  if (entry.timeDisplay) return entry.timeDisplay;
  if (entry.time) return entry.time;
  return '—';
};

const buildScheduleMarkdownTable = (rows = []) => {
  if (!rows || rows.length === 0) return null;
  const headers = ['DAY', 'COURSE CODE', 'COURSE NAME', 'SECTION', 'TIME', 'ROOM'];
  const headerLine = `| ${headers.join(' | ')} |`;
  const separator = `| ${headers.map(() => '---').join(' | ')} |`;
  const body = rows
    .map((row) => {
      const day = row.day || row.day_of_week || row.dayOfWeek || '—';
      const code =
        row.courseCode ||
        row.course_code ||
        row.code ||
        row.subject_code ||
        row.courseCode ||
        '—';
      const name = row.courseName || row.course_title || row.course_name || row.name || '—';
      const section = row.section || '—';
      const time = formatScheduleTimeRange(row);
      const room = row.room || row.classroom || '—';
      return `| ${day} | ${code} | ${name} | ${section} | ${time} | ${room} |`;
    })
    .join('\n');
  return `${headerLine}\n${separator}\n${body}`;
};

const applyTablePlaceholders = (text, queryResult) => {
  if (!queryResult || !queryResult.renderTableType) return text;
  let tableMarkdown = null;
  if (queryResult.renderTableType === 'schedule') {
    tableMarkdown = buildScheduleMarkdownTable(queryResult.rows || []);
  }
  if (!tableMarkdown) return text;
  const placeholder = queryResult.renderTablePlaceholder || SCHEDULE_PLACEHOLDER;
  if (text.includes(placeholder)) {
    return text.replace(placeholder, tableMarkdown);
  }
  return `${text}\n\n${tableMarkdown}`;
};
const emitMcpDebugEvent = (res, payload) => {
  if (!ENABLE_MCP_DEBUG_LOGS || !res) return;
  try {
    const sanitizedPayload = sanitizeForDebug(payload);
    console.log('[MCP DEBUG]', sanitizedPayload);
    res.write(`data: ${JSON.stringify({ type: 'debug', debug: sanitizedPayload })}\n\n`);
  } catch (error) {
    console.warn('⚠️ Failed to emit MCP debug payload:', error.message);
  }
};


const INTENT_EXTRACTION_SYSTEM_PROMPT = `You are an intent extractor for a university chatbot. Given a student's message, respond with a valid JSON object describing the intent.

Return JSON with keys: "intent" (string), "term" (1, 2, 3 or null), "schoolYear" (YYYYYYYY or null). If you are unsure about a value, set it to null. Do not include any additional keys or text outside the JSON.

Possible intents include: "curriculum_by_term", "curriculum_finished", "curriculum_planned", "curriculum_active", "schedule_by_term", "schedule_today", "general_question", or others you deem relevant. If the user asks about upcoming/planned/future courses or subjects for a given school year, set intent to "curriculum_planned" and populate schoolYear with the digits you detect (e.g., "20252026"). If the user asks about what they are currently taking/enrolled in/attending this semester, set intent to "curriculum_active" and capture the relevant term and schoolYear if provided.`;

const getCurrentDateTimePrompt = () => {
  try {
    const formatter = new Intl.DateTimeFormat('en-PH', {
      timeZone: 'Asia/Manila',
      dateStyle: 'full',
      timeStyle: 'long',
    });
    return formatter.format(new Date());
  } catch (error) {
    return new Date().toUTCString();
  }
};

const parseJSONFromModel = (content) => {
  if (!content) return null;
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;
  try {
    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    return null;
  }
};

const normalizeTermValue = (value) => {
  if (!value) return null;
  const str = String(value).toLowerCase().trim();
  // Match patterns like "term 1", "term1", "1st term", "first term", "trimester 1"
  if (/(?:first|1st|term\s*1|trimester\s*1|^1$|^1\b)/.test(str)) return '1';
  if (/(?:second|2nd|term\s*2|trimester\s*2|^2$|^2\b)/.test(str)) return '2';
  if (/(?:third|3rd|term\s*3|trimester\s*3|^3$|^3\b)/.test(str)) return '3';
  // Try to extract just the number
  const numMatch = str.match(/\b([123])\b/);
  if (numMatch) return numMatch[1];
  return null;
};

const extractSchoolYearFromText = (text) => {
  if (!text) return null;
  // First try to match explicit SY patterns like "SY 2023-2024", "2023-2024", "2023/2024", "2023 2024"
  const explicitMatch = text.match(/(?:sy\s*)?(20\d{2})\s*[-–/]\s*(20\d{2})/i);
  if (explicitMatch && explicitMatch[1] && explicitMatch[2]) {
    return `${explicitMatch[1]}${explicitMatch[2]}`;
  }
  // Try to find two consecutive 4-digit years separated by any non-digit
  const match = text.match(/(20\d{2})\D+(20\d{2})/);
  if (match && match[1] && match[2]) {
    return `${match[1]}${match[2]}`;
  }
  // Try to find 8 consecutive digits (might be in the middle of other text)
  const eightDigitMatch = text.match(/(20\d{6})/);
  if (eightDigitMatch) {
    return eightDigitMatch[1];
  }
  // Last resort: if we have exactly 8 digits total, use them
  const cleaned = text.replace(/[^0-9]/g, '');
  if (cleaned.length === 8) return cleaned;
  return null;
};

const groupCoursesBySchoolYear = (courses) => {
  return courses.reduce((acc, course) => {
    const year = (course.sy || course.school_year || '').replace(/[^0-9]/g, '') || 'unknown';
    if (!acc[year]) acc[year] = [];
    acc[year].push(course);
    return acc;
  }, {});
};

const pickLatestSchoolYear = (groups) => {
  const years = Object.keys(groups).filter((year) => year !== 'unknown');
  if (years.length === 0) return 'unknown';
  return years.sort().reverse()[0];
};

const DAY_KEYWORD_MAP = new Map([
  ['monday', 'M'],
  ['mon', 'M'],
  ['lunes', 'M'],
  ['tuesday', 'T'],
  ['tue', 'T'],
  ['martes', 'T'],
  ['wednesday', 'W'],
  ['wed', 'W'],
  ['miyerkules', 'W'],
  ['thursday', 'TH'],
  ['thu', 'TH'],
  ['thurs', 'TH'],
  ['huwebes', 'TH'],
  ['friday', 'F'],
  ['fri', 'F'],
  ['biyernes', 'F'],
  ['saturday', 'S'],
  ['sat', 'S'],
  ['sabado', 'S'],
  ['sunday', 'SU'],
  ['sun', 'SU'],
  ['linggo', 'SU'],
]);

const detectDayFromMessage = (text = '') => {
  const lowered = text.toLowerCase();
  for (const [keyword, code] of DAY_KEYWORD_MAP.entries()) {
    if (lowered.includes(keyword)) {
      return code;
    }
  }
  return null;
};

const normalizeSchoolYearDigits = (value) => {
  if (!value) return null;
  const digits = String(value).replace(/[^0-9]/g, '');
  if (digits.length === 4) {
    // Sometimes only a single year is present (e.g., 2023). Duplicate to make 8 digits? Not reliable.
    return digits;
  }
  return digits.length === 8 ? digits : null;
};

const shouldExcludeUnits = (value) => {
  if (value === null || value === undefined) return false;
  const str = String(value).trim();
  if (!str) return false;
  return /^\(.*\)$/.test(str);
};

const compareTermAndSchoolYear = (a, b) => {
  if (a.schoolYear !== b.schoolYear) {
    return (a.schoolYear || '').localeCompare(b.schoolYear || '');
  }
  return (parseInt(a.term, 10) || 0) - (parseInt(b.term, 10) || 0);
};

const extractTermSchoolYearPairs = (text) => {
  if (!text) return [];
  const pairs = [];
  const normalized = text.replace(/\bsy\b/gi, 'sy');
  const termPatterns = [
    /(?:(1st|2nd|3rd|first|second|third)\s+term)\s*(?:,|\s)*\s*(?:sy\s*)?((?:20\d{2})\s*[-–]\s*(?:20\d{2}))/gi,
    /(term\s*(\d))\s*(?:,|\s)*\s*(?:sy\s*)?((?:20\d{2})\s*[-–]\s*(?:20\d{2}))/gi,
    /(?:(1st|2nd|3rd|first|second|third)\s+term)\s*(?:,|\s)*\s*(?:sy\s*)?(20\d{6,})/gi,
    /(term\s*(\d))\s*(?:,|\s)*\s*(?:sy\s*)?(20\d{6,})/gi,
  ];

  termPatterns.forEach((pattern) => {
    let match;
    while ((match = pattern.exec(normalized)) !== null) {
      const termToken = match[1] || match[2] || '';
      const term = normalizeTermValue(termToken);
      const syDigits = normalizeSchoolYearDigits(match[3] || '');
      if (term && syDigits) {
        pairs.push({ term, schoolYear: syDigits });
      }
    }
  });

  return pairs;
};

const buildTermRangeFromPairs = (pairs = []) => {
  if (!pairs.length) return null;
  const sorted = [...pairs].sort(compareTermAndSchoolYear);
  const start = sorted[0];
  const end = sorted[sorted.length - 1];
  return {
    startTerm: start.term,
    startSchoolYear: start.schoolYear,
    endTerm: end.term,
    endSchoolYear: end.schoolYear,
  };
};

const isCourseWithinRange = (course, range) => {
  if (!range) return true;
  const term = normalizeTermValue(course.term || course.term_number || course.term_name);
  const schoolYear = normalizeSchoolYearDigits(course.sy || course.school_year);
  if (!term || !schoolYear) return false;
  const compareCourse = { term, schoolYear };
  const startCompare = { term: range.startTerm, schoolYear: range.startSchoolYear };
  const endCompare = { term: range.endTerm, schoolYear: range.endSchoolYear };
  return compareTermAndSchoolYear(startCompare, compareCourse) <= 0
    && compareTermAndSchoolYear(compareCourse, endCompare) <= 0;
};

const parseNumericValue = (value) => {
  if (value === null || value === undefined) return null;
  const normalized = String(value).replace(/[^0-9.\-]/g, '');
  if (!normalized) return null;
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : null;
};

const deduplicateCurriculumCourses = (courses = []) => {
  const seenKeys = new Set();
  return courses.filter((course) => {
    const code = (course.course_code || course.code || '').toLowerCase().trim();
    const section = (course.section || '').toLowerCase().trim();
    const term = normalizeTermValue(course.term || course.term_number || course.term_name) || '';
    const schoolYear = (course.sy || course.school_year || '').replace(/[^0-9]/g, '');
    const grade = (course.grade || course.final_grade || '').toString().trim();
    const key = `${code}|${section}|${term}|${schoolYear}|${grade}`;

    if (!code && !section && !grade) {
      return true;
    }

    if (seenKeys.has(key)) {
      return false;
    }
    seenKeys.add(key);
    return true;
  });
};

const deduplicateScheduleEntries = (entries = []) => {
  const seenKeys = new Set();
  return entries.filter((entry) => {
    const code = (entry.course_code || entry.code || '').toLowerCase().trim();
    const section = (entry.section || '').toLowerCase().trim();
    const term = normalizeTermValue(entry.term || entry.term_number || entry.term_name) || '';
    const schoolYear = (entry.sy || entry.school_year || '').replace(/[^0-9]/g, '');
    const day = (entry.day || entry.day_of_week || '').toLowerCase().trim();
    const timeStart = (entry.time_start || entry.start_time || '').toString().trim();
    const timeEnd = (entry.time_end || entry.end_time || '').toString().trim();
    const room = (entry.room || entry.classroom || '').toLowerCase().trim();
    const key = `${code}|${section}|${term}|${schoolYear}|${day}|${timeStart}|${timeEnd}|${room}`;

    if (!code && !section && !day && !timeStart && !timeEnd) {
      return true;
    }

    if (seenKeys.has(key)) {
      return false;
    }
    seenKeys.add(key);
    return true;
  });
};

const formatNumber = (value, fractionDigits = 1) => {
  if (!Number.isFinite(value)) return '0';
  const formatted = value.toFixed(fractionDigits);
  return formatted.endsWith('.0') ? formatted.slice(0, -2) : formatted;
};

const UNFINISHED_GRADE_TOKENS = ['not yet taken', 'in progress', 'ongoing', 'planned', 'currently enrolled'];

const getMostRecentTermCourses = (courses = []) => {
  const actualCourses = deduplicateCurriculumCourses(courses || []).filter((course) => course && (course.course_code || course.code));
  if (actualCourses.length === 0) return null;
  const groups = {};
  actualCourses.forEach((course) => {
    const term = normalizeTermValue(course.term || course.term_number || course.term_name) || 'N/A';
    const sy = (course.sy || course.school_year || '').replace(/[^0-9]/g, '') || 'N/A';
    const key = `${sy}|${term}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(course);
  });
  const sortedKeys = Object.keys(groups).sort((a, b) => {
    const [syA, termA] = a.split('|');
    const [syB, termB] = b.split('|');
    if (syA !== syB) return (syB || '').localeCompare(syA || '');
    return (parseInt(termB, 10) || 0) - (parseInt(termA, 10) || 0);
  });
  if (sortedKeys.length === 0) return null;
  const [sy, term] = sortedKeys[0].split('|');
  return {
    schoolYear: sy || 'N/A',
    term: term || 'N/A',
    courses: groups[sortedKeys[0]] || [],
  };
};

const isFinishedCourse = (course) => {
  if (!course) return false;
  const gradeRaw = course.grade ?? course.final_grade ?? course.final ?? course.grade_final ?? '';
  if (gradeRaw === null || gradeRaw === undefined) return false;
  const gradeText = String(gradeRaw).trim().toLowerCase();
  if (!gradeText) return false;
  if (UNFINISHED_GRADE_TOKENS.some((token) => gradeText.includes(token))) {
    return false;
  }
  const gradeNum = parseNumericValue(gradeRaw);
  if (gradeNum !== null) {
    return true;
  }
  return true;
};

const isActiveCourse = (course) => {
  if (!course) return false;
  const gradeRaw = course.grade ?? course.final_grade ?? course.final ?? course.grade_final ?? '';
  const gradeText = gradeRaw ? String(gradeRaw).trim().toLowerCase() : '';
  const statusText = String(course.status || course.remarks || course.remark || '').toLowerCase();
  const isCompletedNumeric = gradeText && gradeText !== 'not yet taken' && parseNumericValue(gradeRaw) !== null;
  const isNotYetTaken = gradeText === '' || gradeText === 'not yet taken' || UNFINISHED_GRADE_TOKENS.some((token) => gradeText.includes(token));
  const isDropped = statusText.includes('withdrawn') || statusText.includes('dropped');
  return !isDropped && (!isCompletedNumeric || isNotYetTaken);
};

const formatCurrentCoursesMarkdown = (courses = [], metrics = {}) => {
  const mostRecent = getMostRecentTermCourses(courses);
  if (!mostRecent) return '';
  const activeCourses = mostRecent.courses.filter(isActiveCourse);
  if (activeCourses.length === 0) {
    return '';
  }
  const yearLabel = metrics?.currentYear || mostRecent.schoolYear;
  const termLabel = metrics?.currentTerm || mostRecent.term;
  let markdown = `Here are the courses you're currently taking for Term ${termLabel}, SY ${yearLabel} (based on ongoing subjects with no final grade yet):\n`;
  markdown += '\n| COURSE CODE | COURSE NAME | SECTION | UNITS | STATUS |\n| --- | --- | --- | --- | --- |\n';
  activeCourses.forEach((course) => {
    const courseCode = course.course_code || course.code || 'N/A';
    const courseName = course.course_title || course.course_name || course.name || 'N/A';
    const section = course.section || 'N/A';
    const unitsRaw = course.course_units ?? course.units ?? course.credit ?? '';
    const unitsDisplay = Number.isFinite(parseNumericValue(unitsRaw))
      ? formatNumber(parseNumericValue(unitsRaw))
      : String(unitsRaw || '—');
    const statusText = String(course.status || course.remarks || course.remark || '').trim();
    const gradeRaw = course.grade ?? course.final_grade ?? '';
    const gradeDisplay = gradeRaw !== null && gradeRaw !== undefined && String(gradeRaw).trim() !== ''
      ? String(gradeRaw).trim()
      : (statusText || 'In progress');
    markdown += `| ${courseCode} | ${courseName} | ${section} | ${unitsDisplay} | ${gradeDisplay} |\n`;
  });
  return markdown;
};

const formatFinishedCoursesMarkdown = (courses = []) => {
  const finished = deduplicateCurriculumCourses(courses || []).filter(isFinishedCourse);
  if (finished.length === 0) {
    return '';
  }

  const groupedByTerm = finished.reduce((acc, course) => {
    const term = normalizeTermValue(course.term || course.term_number || course.term_name) || 'N/A';
    const schoolYear = (course.sy || course.school_year || '').replace(/[^0-9]/g, '') || 'N/A';
    const key = `${schoolYear}|${term}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(course);
    return acc;
  }, {});

  const sortedKeys = Object.keys(groupedByTerm).sort().reverse();

  let markdown = 'Here are the courses you have already completed:\n';
  sortedKeys.forEach((key) => {
    const [sy, term] = key.split('|');
    const coursesInGroup = groupedByTerm[key];
    markdown += `\nTerm ${term}, SY ${sy} (${coursesInGroup.length} course${coursesInGroup.length === 1 ? '' : 's'}):\n`;
    markdown += '| COURSE CODE | COURSE NAME | SECTION | UNITS | GRADE |\n| --- | --- | --- | --- | --- |\n';
    coursesInGroup.forEach((course) => {
      const courseCode = course.course_code || course.code || 'N/A';
      const courseName = course.course_title || course.course_name || course.name || 'N/A';
      const section = course.section || 'N/A';
      const unitsRaw = course.course_units ?? course.units ?? course.credit ?? '';
      const unitsDisplay = Number.isFinite(parseNumericValue(unitsRaw))
        ? formatNumber(parseNumericValue(unitsRaw))
        : String(unitsRaw || '—');
      const gradeRaw = course.grade ?? course.final_grade ?? '';
      const gradeDisplay = gradeRaw !== null && gradeRaw !== undefined && String(gradeRaw).trim() !== ''
        ? String(gradeRaw).trim()
        : 'N/A';
      markdown += `| ${courseCode} | ${courseName} | ${section} | ${unitsDisplay} | ${gradeDisplay} |\n`;
    });
  });

  return markdown;
};

const isPlannedCourse = (course) => {
  if (!course) return false;
  const gradeRaw = course.grade ?? course.final_grade ?? course.final ?? course.grade_final ?? '';
  if (gradeRaw === null || gradeRaw === undefined) return true;
  const gradeText = String(gradeRaw).trim().toLowerCase();
  if (!gradeText) return true;
  return UNFINISHED_GRADE_TOKENS.some((token) => gradeText.includes(token));
};

const formatPlannedCoursesMarkdown = (courses = [], targetSchoolYear = null) => {
  const normalizedTargetSY = targetSchoolYear ? targetSchoolYear.replace(/[^0-9]/g, '') : null;
  const planned = deduplicateCurriculumCourses(courses || []).filter((course) => {
    if (!isPlannedCourse(course)) return false;
    if (!normalizedTargetSY) return true;
    const sy = (course.sy || course.school_year || '').replace(/[^0-9]/g, '');
    return sy === normalizedTargetSY;
  });

  if (planned.length === 0) {
    return '';
  }

  const groupedByTerm = planned.reduce((acc, course) => {
    const term = normalizeTermValue(course.term || course.term_number || course.term_name) || 'N/A';
    const schoolYear = (course.sy || course.school_year || '').replace(/[^0-9]/g, '') || 'N/A';
    const key = `${schoolYear}|${term}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(course);
    return acc;
  }, {});

  const sortedKeys = Object.keys(groupedByTerm).sort().reverse();

  let markdown = normalizedTargetSY
    ? `Here are the planned courses for SY ${normalizedTargetSY}:\n`
    : 'Here are the courses you are scheduled to take in upcoming terms:\n';

  sortedKeys.forEach((key) => {
    const [sy, term] = key.split('|');
    const coursesInGroup = groupedByTerm[key];
    markdown += `\nTerm ${term}, SY ${sy} (${coursesInGroup.length} course${coursesInGroup.length === 1 ? '' : 's'}):\n`;
    markdown += '| COURSE CODE | COURSE NAME | SECTION | UNITS | STATUS |\n| --- | --- | --- | --- | --- |\n';
    coursesInGroup.forEach((course) => {
      const courseCode = course.course_code || course.code || 'N/A';
      const courseName = course.course_title || course.course_name || course.name || 'N/A';
      const section = course.section || 'N/A';
      const unitsRaw = course.course_units ?? course.units ?? course.credit ?? '';
      const unitsDisplay = Number.isFinite(parseNumericValue(unitsRaw))
        ? formatNumber(parseNumericValue(unitsRaw))
        : String(unitsRaw || '—');
      const gradeRaw = course.grade ?? course.final_grade ?? '';
      const statusText = gradeRaw !== null && gradeRaw !== undefined && String(gradeRaw).trim() !== ''
        ? String(gradeRaw).trim()
        : 'Not yet taken';
      markdown += `| ${courseCode} | ${courseName} | ${section} | ${unitsDisplay} | ${statusText} |\n`;
    });
  });

  return markdown;
};

const formatCurriculumMarkdown = (courses, term, schoolYear) => {
  const header = `Here's your Term ${term}${schoolYear ? `, SY ${schoolYear}` : ''} curriculum:`;

  let totalUnits = 0;
  let totalGradePoints = 0;
  let gradedCourseCount = 0;
  const rows = courses.map((course) => {
    const code = course.course_code || course.code || 'N/A';
    const name = course.course_title || course.course_name || course.name || 'N/A';
    const section = course.section || 'N/A';
    const unitsRaw = course.course_units ?? course.units ?? course.credit ?? '';
    const gradeRaw = course.grade ?? course.final_grade ?? '';

    const unitsNum = parseNumericValue(unitsRaw);
    const gradeNum = parseNumericValue(gradeRaw);

    if (Number.isFinite(unitsNum)) {
      totalUnits += unitsNum;
    }

    if (Number.isFinite(unitsNum) && Number.isFinite(gradeNum)) {
      totalGradePoints += unitsNum * gradeNum;
      gradedCourseCount += 1;
    }

    const unitsDisplay = Number.isFinite(unitsNum) ? formatNumber(unitsNum) : String(unitsRaw || '—');
    const gradeDisplay = Number.isFinite(gradeNum) ? formatNumber(gradeNum, 1) : (gradeRaw ? String(gradeRaw) : '—');

    return `| ${code} | ${name} | ${section} | ${unitsDisplay} | ${gradeDisplay} |`;
  });

  const table = `| COURSE CODE | COURSE NAME | SECTION | UNITS | GRADE |\n| --- | --- | --- | --- | --- |\n${rows.join('\n')}`;

  const gwa = totalUnits > 0 && gradedCourseCount > 0
    ? totalGradePoints / totalUnits
    : null;

  const gwaSection = gwa !== null
    ? `**GWA Summary**\n- Total Units Considered: ${formatNumber(totalUnits)}\n- Total Grade Points: ${formatNumber(totalGradePoints, 2)}\n- GWA = Total Grade Points ÷ Total Units = ${formatNumber(gwa, 2)}`
    : `**GWA Summary**\n- Not enough numeric grades to compute GWA.`;

  return `${header}\n\n${table}\n\n${gwaSection}`;
};

const formatFullCurriculumMarkdown = (courses = []) => {
  const actualCourses = deduplicateCurriculumCourses(courses || []);
  if (actualCourses.length === 0) {
    return '';
  }
  const grouped = actualCourses.reduce((acc, course) => {
    const term = normalizeTermValue(course.term || course.term_number || course.term_name) || 'N/A';
    const sy = (course.sy || course.school_year || '').replace(/[^0-9]/g, '') || 'N/A';
    const key = `${sy}|${term}`;
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(course);
    return acc;
  }, {});
  const sortedKeys = Object.keys(grouped).sort((a, b) => {
    const [syA, termA] = a.split('|');
    const [syB, termB] = b.split('|');
    if (syA !== syB) return (syB || '').localeCompare(syA || '');
    return (parseInt(termB, 10) || 0) - (parseInt(termA, 10) || 0);
  });
  let markdown = 'Here is your full curriculum overview:\n';
  sortedKeys.forEach((key) => {
    const [sy, term] = key.split('|');
    const coursesInGroup = grouped[key];
    markdown += `\nTerm ${term}, SY ${sy} (${coursesInGroup.length} course${coursesInGroup.length === 1 ? '' : 's'}):\n`;
    markdown += '| COURSE CODE | COURSE NAME | SECTION | UNITS | GRADE |\n| --- | --- | --- | --- | --- |\n';
    coursesInGroup.forEach((course) => {
      const courseCode = course.course_code || course.code || 'N/A';
      const courseName = course.course_title || course.course_name || course.name || 'N/A';
      const section = course.section || 'N/A';
      const unitsRaw = course.course_units ?? course.units ?? course.credit ?? '';
      const unitsDisplay = Number.isFinite(parseNumericValue(unitsRaw))
        ? formatNumber(parseNumericValue(unitsRaw))
        : String(unitsRaw || '—');
      const gradeRaw = course.grade ?? course.final_grade ?? '';
      const gradeDisplay = gradeRaw !== null && gradeRaw !== undefined && String(gradeRaw).trim() !== ''
        ? String(gradeRaw).trim()
        : 'Not yet taken';
      markdown += `| ${courseCode} | ${courseName} | ${section} | ${unitsDisplay} | ${gradeDisplay} |\n`;
    });
  });
  return markdown;
};

const formatGwaPerTermMarkdown = (courses = []) => {
  const actualCourses = deduplicateCurriculumCourses(courses || []);
  if (actualCourses.length === 0) return '';
  const grouped = actualCourses.reduce((acc, course) => {
    const term = normalizeTermValue(course.term || course.term_number || course.term_name) || 'N/A';
    const sy = (course.sy || course.school_year || '').replace(/[^0-9]/g, '') || 'N/A';
    const key = `${sy}|${term}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(course);
    return acc;
  }, {});
  const sortedKeys = Object.keys(grouped).sort((a, b) => {
    const [syA, termA] = a.split('|');
    const [syB, termB] = b.split('|');
    if (syA !== syB) return (syB || '').localeCompare(syA || '');
    return (parseInt(termB, 10) || 0) - (parseInt(termA, 10) || 0);
  });
  let markdown = 'Here is your General Weighted Average (GWA) per term (only courses with numeric grades are included):\n';
  let hasResults = false;
  sortedKeys.forEach((key) => {
    const [sy, term] = key.split('|');
    const coursesInGroup = grouped[key];
    let totalUnits = 0;
    let weightedSum = 0;
    let gradedCourses = [];
    coursesInGroup.forEach((course) => {
      const grade = parseNumericValue(course.grade ?? course.final_grade ?? '');
      const units = parseNumericValue(course.course_units ?? course.units ?? course.credit ?? '');
      if (Number.isFinite(grade) && Number.isFinite(units) && units > 0) {
        weightedSum += grade * units;
        totalUnits += units;
        gradedCourses.push({
          code: course.course_code || course.code || 'N/A',
          name: course.course_title || course.course_name || course.name || 'N/A',
          units,
          grade,
        });
      }
    });
    if (totalUnits > 0) {
      const gwa = weightedSum / totalUnits;
      hasResults = true;
      markdown += `\nTerm ${term}, SY ${sy}\n`;
      markdown += `• GWA: **${formatNumber(gwa, 2)}** (Total Units Counted: ${formatNumber(totalUnits)})\n`;
      markdown += '• Courses Included:\n';
      gradedCourses.forEach((course) => {
        markdown += `   - ${course.code}: ${course.name} | Units: ${formatNumber(course.units)} | Grade: ${formatNumber(course.grade, 2)}\n`;
      });
    }
  });
  return hasResults ? markdown : '';
};

const formatCumulativeGwaMarkdown = (courses = [], options = {}) => {
  const actualCourses = deduplicateCurriculumCourses(courses || []);
  if (actualCourses.length === 0) return '';

  const termPairs = Array.isArray(options.termPairs) ? options.termPairs : [];
  const rangeInput = options.termRange || null;

  const coursesWithContext = actualCourses.map((course) => {
    const term = normalizeTermValue(course.term || course.term_number || course.term_name);
    const schoolYear = normalizeSchoolYearDigits(course.sy || course.school_year || '');
    return { course, term, schoolYear };
  }).filter((entry) => entry.term && entry.schoolYear);

  const uniqueTermEntries = [];
  const termKeySet = new Set();
  coursesWithContext.forEach((entry) => {
    const key = `${entry.schoolYear}|${entry.term}`;
    if (!termKeySet.has(key)) {
      termKeySet.add(key);
      uniqueTermEntries.push({ term: entry.term, schoolYear: entry.schoolYear });
    }
  });
  uniqueTermEntries.sort((a, b) => compareTermAndSchoolYear(a, b));

  let filteredCourses = actualCourses;
  let effectiveRange = null;

  if (uniqueTermEntries.length > 0) {
    const normalizedRange = rangeInput
      ? {
          startTerm: rangeInput.startTerm ? (normalizeTermValue(rangeInput.startTerm) || rangeInput.startTerm) : null,
          startSchoolYear: rangeInput.startSchoolYear ? normalizeSchoolYearDigits(rangeInput.startSchoolYear) : null,
          endTerm: rangeInput.endTerm ? (normalizeTermValue(rangeInput.endTerm) || rangeInput.endTerm) : (rangeInput.startTerm ? (normalizeTermValue(rangeInput.startTerm) || rangeInput.startTerm) : null),
          endSchoolYear: rangeInput.endSchoolYear ? normalizeSchoolYearDigits(rangeInput.endSchoolYear) : (rangeInput.startSchoolYear ? normalizeSchoolYearDigits(rangeInput.startSchoolYear) : null),
        }
      : null;

    const hasExplicitRange =
      termPairs.length >= 2 ||
      (
        normalizedRange &&
        normalizedRange.startTerm &&
        normalizedRange.startSchoolYear &&
        normalizedRange.endTerm &&
        normalizedRange.endSchoolYear &&
        (
          normalizedRange.startTerm !== normalizedRange.endTerm ||
          normalizedRange.startSchoolYear !== normalizedRange.endSchoolYear
        )
      );

    const termKeyToIndex = new Map();
    uniqueTermEntries.forEach((entry, index) => {
      termKeyToIndex.set(`${entry.schoolYear}|${entry.term}`, index);
    });

    const findFirstIndexAtOrAfter = (target) => {
      for (let idx = 0; idx < uniqueTermEntries.length; idx += 1) {
        if (compareTermAndSchoolYear(uniqueTermEntries[idx], target) >= 0) {
          return idx;
        }
      }
      return uniqueTermEntries.length - 1;
    };

    const findLastIndexAtOrBefore = (target) => {
      const normalizedTarget = {
        term: normalizeTermValue(target.term),
        schoolYear: normalizeSchoolYearDigits(target.schoolYear),
      };
      if (!normalizedTarget.term || !normalizedTarget.schoolYear) {
        return uniqueTermEntries.length - 1;
      }
      
      let exactMatch = -1;
      let candidate = -1;
      for (let idx = 0; idx < uniqueTermEntries.length; idx += 1) {
        const comparison = compareTermAndSchoolYear(uniqueTermEntries[idx], normalizedTarget);
        if (comparison === 0) {
          exactMatch = idx;
        }
        if (comparison <= 0) {
          candidate = idx;
        } else {
          break;
        }
      }
      if (exactMatch !== -1) {
        return exactMatch;
      }
      if (candidate === -1) {
        return 0;
      }
      return candidate;
    };

    let startIndex = 0;
    let endIndex = uniqueTermEntries.length - 1;

    const targetEndTerm = normalizedRange?.endTerm || normalizedRange?.startTerm || null;
    const targetEndSY = normalizedRange?.endSchoolYear || normalizedRange?.startSchoolYear || null;
    const targetStartTerm = normalizedRange?.startTerm || null;
    const targetStartSY = normalizedRange?.startSchoolYear || null;

    if (hasExplicitRange && targetStartTerm && targetStartSY) {
      const target = { term: targetStartTerm, schoolYear: targetStartSY };
      const foundStartIndex = findFirstIndexAtOrAfter(target);
      if (foundStartIndex < uniqueTermEntries.length) {
        startIndex = foundStartIndex;
      }
    } else {
      startIndex = 0;
    }

    if (targetEndTerm && targetEndSY) {
      const target = { term: targetEndTerm, schoolYear: targetEndSY };
      const foundEndIndex = findLastIndexAtOrBefore(target);
      if (foundEndIndex >= 0) {
        endIndex = foundEndIndex;
      }
    } else if (targetStartTerm && targetStartSY && !hasExplicitRange) {
      const target = { term: targetStartTerm, schoolYear: targetStartSY };
      const foundEndIndex = findLastIndexAtOrBefore(target);
      if (foundEndIndex >= 0) {
        endIndex = foundEndIndex;
      }
    }

    if (startIndex > endIndex) {
      startIndex = endIndex;
    }

    const startEntry = uniqueTermEntries[startIndex];
    const endEntry = uniqueTermEntries[endIndex];
    
    // Prioritize rangeInput (original request) over normalizedRange to preserve user's exact request
    let requestedEndTerm = null;
    let requestedEndSY = null;
    
    // First, try to get from rangeInput (original request)
    if (rangeInput?.endTerm) {
      requestedEndTerm = normalizeTermValue(rangeInput.endTerm) || rangeInput.endTerm;
    } else if (rangeInput?.startTerm) {
      requestedEndTerm = normalizeTermValue(rangeInput.startTerm) || rangeInput.startTerm;
    }
    
    if (rangeInput?.endSchoolYear) {
      requestedEndSY = normalizeSchoolYearDigits(rangeInput.endSchoolYear);
    } else if (rangeInput?.startSchoolYear) {
      requestedEndSY = normalizeSchoolYearDigits(rangeInput.startSchoolYear);
    }
    
    // Fallback to normalizedRange if rangeInput doesn't have it
    if (!requestedEndTerm) {
      requestedEndTerm = normalizedRange?.endTerm || normalizedRange?.startTerm || null;
    }
    if (!requestedEndSY) {
      requestedEndSY = normalizedRange?.endSchoolYear || normalizedRange?.startSchoolYear || null;
    }
    
    const requestedStartTerm = normalizedRange?.startTerm || (rangeInput?.startTerm ? normalizeTermValue(rangeInput.startTerm) || rangeInput.startTerm : null);
    const requestedStartSY = normalizedRange?.startSchoolYear || (rangeInput?.startSchoolYear ? normalizeSchoolYearDigits(rangeInput.startSchoolYear) : null);
    
    const actualEndTerm = endEntry.term;
    const actualEndSY = endEntry.schoolYear;
    const actualStartTerm = startEntry.term;
    const actualStartSY = startEntry.schoolYear;
    
    const requestedEndExists = requestedEndTerm && requestedEndSY && 
      requestedEndTerm === actualEndTerm && requestedEndSY === actualEndSY;
    const requestedStartExists = requestedStartTerm && requestedStartSY &&
      requestedStartTerm === actualStartTerm && requestedStartSY === actualStartSY;

    effectiveRange = {
      startTerm: actualStartTerm,
      startSchoolYear: actualStartSY,
      endTerm: actualEndTerm,
      endSchoolYear: actualEndSY,
      requestedEndTerm,
      requestedEndSY,
      requestedStartTerm,
      requestedStartSY,
      requestedEndExists,
      requestedStartExists,
    };

    filteredCourses = actualCourses.filter((course) => {
      const term = normalizeTermValue(course.term || course.term_number || course.term_name);
      const schoolYear = normalizeSchoolYearDigits(course.sy || course.school_year || '');
      if (!term || !schoolYear) return false;
      const key = `${schoolYear}|${term}`;
      const idx = termKeyToIndex.get(key);
      if (idx === undefined) return false;
      return idx >= startIndex && idx <= endIndex;
    });
  }

  if (filteredCourses.length === 0) {
    if (effectiveRange) {
      return `I checked your records but could not find any courses between Term ${effectiveRange.startTerm}, SY ${effectiveRange.startSchoolYear} and Term ${effectiveRange.endTerm}, SY ${effectiveRange.endSchoolYear}. Please verify if courses have been encoded for this term range.`;
    }
    return 'I checked your records but could not find any courses to compute your cumulative GWA.';
  }

  const courseMap = new Map();

  filteredCourses.forEach((course) => {
    const code = (course.course_code || course.code || '').toLowerCase().trim();
    const section = (course.section || '').toLowerCase().trim();
    const term = normalizeTermValue(course.term || course.term_number || course.term_name) || '';
    const schoolYear = normalizeSchoolYearDigits(course.sy || course.school_year || '');
    
    if (!code || !term || !schoolYear) {
      return;
    }

    const gradeRaw = course.grade ?? course.final_grade ?? course.final ?? course.grade_final ?? '';
    const gradeText = gradeRaw ? String(gradeRaw).trim().toLowerCase() : '';
    const grade = parseNumericValue(gradeRaw);
    const hasNumericGrade = Number.isFinite(grade);
    
    if (!hasNumericGrade) {
      const isNotYetTaken = !gradeText || gradeText === 'not yet taken' || 
        UNFINISHED_GRADE_TOKENS.some((token) => gradeText.includes(token));
      if (isNotYetTaken) {
        return;
      }
    }

    const courseKey = `${code}|${section}|${term}|${schoolYear}`;
    const unitsRaw = course.course_units ?? course.units ?? course.credit ?? '';
    if (shouldExcludeUnits(unitsRaw)) {
      return;
    }
    const units = parseNumericValue(unitsRaw);
    if (!Number.isFinite(units) || units <= 0) {
      return;
    }

    const existing = courseMap.get(courseKey);
    if (!existing) {
      if (hasNumericGrade) {
        courseMap.set(courseKey, {
          code: course.course_code || course.code || 'N/A',
          name: course.course_title || course.course_name || course.name || 'N/A',
          units,
          grade,
          hasGrade: true,
        });
      }
    } else {
      if (!existing.hasGrade && hasNumericGrade) {
        existing.units = units;
        existing.grade = grade;
        existing.hasGrade = true;
      }
    }
  });

  let totalUnitsForGwa = 0;
  let totalWeightedGrades = 0;
  let totalUnitsLoad = 0;
  const gwaCourses = [];

  courseMap.forEach((course) => {
    if (course.hasGrade) {
      totalUnitsLoad += course.units;
      totalUnitsForGwa += course.units;
      totalWeightedGrades += course.grade * course.units;
      gwaCourses.push({
        code: course.code,
        name: course.name,
        units: course.units,
        grade: course.grade,
      });
    }
  });

  if (totalUnitsLoad === 0) {
    if (effectiveRange) {
      return `I checked your records but could not find any courses with finalized grades (passed or failed) between Term ${effectiveRange.startTerm}, SY ${effectiveRange.startSchoolYear} and Term ${effectiveRange.endTerm}, SY ${effectiveRange.endSchoolYear}. Only courses with finalized numeric grades are included in cumulative calculations.`;
    }
    return 'I checked your records but there are no courses with finalized grades (passed or failed) available for cumulative calculations. Only courses with finalized numeric grades are included.';
  }

  const gwa = totalUnitsForGwa > 0 ? totalWeightedGrades / totalUnitsForGwa : null;
  let header = 'Here is your overall cumulative academic summary:';
  let rangeNote = '';
  
  if (effectiveRange) {
    let requestedEndTerm = effectiveRange.requestedEndTerm;
    let requestedEndSY = effectiveRange.requestedEndSY;
    const requestedEndExists = effectiveRange.requestedEndExists;
    
    // Fallback: if requested term is not set but we have a rangeInput, try to get it from there
    // This ensures we always capture the user's requested term
    if ((!requestedEndTerm || !requestedEndSY) && rangeInput) {
      if (!requestedEndTerm && rangeInput.endTerm) {
        requestedEndTerm = normalizeTermValue(rangeInput.endTerm) || rangeInput.endTerm;
      } else if (!requestedEndTerm && rangeInput.startTerm) {
        requestedEndTerm = normalizeTermValue(rangeInput.startTerm) || rangeInput.startTerm;
      }
      if (!requestedEndSY && rangeInput.endSchoolYear) {
        requestedEndSY = normalizeSchoolYearDigits(rangeInput.endSchoolYear);
      } else if (!requestedEndSY && rangeInput.startSchoolYear) {
        requestedEndSY = normalizeSchoolYearDigits(rangeInput.startSchoolYear);
      }
    }
    
    if (requestedEndTerm && requestedEndSY) {
      if (requestedEndExists) {
        const sameTerm = effectiveRange.startTerm === effectiveRange.endTerm &&
          effectiveRange.startSchoolYear === effectiveRange.endSchoolYear;
        header = sameTerm
          ? `Here is your cumulative academic summary for Term ${effectiveRange.endTerm}, SY ${effectiveRange.endSchoolYear}:`
          : `Here is your cumulative academic summary from Term ${effectiveRange.startTerm}, SY ${effectiveRange.startSchoolYear} to Term ${effectiveRange.endTerm}, SY ${effectiveRange.endSchoolYear}:`;
      } else {
        header = `Here is your cumulative academic summary up to Term ${requestedEndTerm}, SY ${requestedEndSY}:`;
        if (effectiveRange.endTerm !== effectiveRange.startTerm || effectiveRange.endSchoolYear !== effectiveRange.startSchoolYear) {
          rangeNote = `\n*Note: Data is currently available up to Term ${effectiveRange.endTerm}, SY ${effectiveRange.endSchoolYear}. Cumulative calculations reflect all available data through that term.*\n`;
        } else {
          rangeNote = `\n*Note: Term ${requestedEndTerm}, SY ${requestedEndSY} is not yet available. Showing cumulative summary for Term ${effectiveRange.endTerm}, SY ${effectiveRange.endSchoolYear}.*\n`;
        }
      }
    } else {
      const sameTerm = effectiveRange.startTerm === effectiveRange.endTerm &&
        effectiveRange.startSchoolYear === effectiveRange.endSchoolYear;
      header = sameTerm
        ? `Here is your cumulative academic summary for Term ${effectiveRange.endTerm}, SY ${effectiveRange.endSchoolYear}:`
        : `Here is your cumulative academic summary from Term ${effectiveRange.startTerm}, SY ${effectiveRange.startSchoolYear} to Term ${effectiveRange.endTerm}, SY ${effectiveRange.endSchoolYear}:`;
    }
  }

  let markdown = `${header}${rangeNote}\n`;
  markdown += '| Metric | Value |\n| --- | --- |\n';
  markdown += `| Cumulative Unit Load | ${formatNumber(totalUnitsLoad)} |\n`;
  if (gwa !== null) {
    markdown += `| Cumulative GWA | ${formatNumber(gwa, 2)} |\n`;
    markdown += `\nΣ (Grade × Units): ${formatNumber(totalWeightedGrades, 2)}\n`;
    markdown += `Σ Units (for GWA): ${formatNumber(totalUnitsForGwa)}\n`;
  } else {
    markdown += '| Cumulative GWA | Not available |\n\n';
    markdown += 'Cumulative GWA is not available yet because there are no finalized numeric grades.\n';
  }

  if (gwaCourses.length > 0) {
    markdown += '\nCourses counted in the cumulative calculation (only passed and failed subjects with finalized grades):\n';
    gwaCourses.forEach((course) => {
      markdown += `   - ${course.code}: ${course.name} | Units: ${formatNumber(course.units)} | Grade: ${formatNumber(course.grade, 2)}\n`;
    });
  }

  return markdown;
};

const formatScheduleSummary = (entries, term, schoolYear) => {
  const header = `Term ${term}${schoolYear ? `, SY ${schoolYear}` : ''} Schedule (${entries.length} class${entries.length === 1 ? '' : 'es'}):`;
  const lines = entries.map((entry, index) => {
    const code = entry.course_code || entry.code || 'N/A';
    const name = entry.course_title || entry.course_name || entry.name || '';
    const section = entry.section || 'N/A';
    const day = entry.day || entry.day_of_week || 'N/A';
    const timeStart = entry.time_start || entry.start_time || '';
    const timeEnd = entry.time_end || entry.end_time || '';
    const time = timeStart && timeEnd ? `${timeStart.substring(0, 5)} - ${timeEnd.substring(0, 5)}` : (entry.time || 'N/A');
    const room = entry.room || entry.classroom || 'N/A';
    const instructor = entry.instructor || entry.professor || entry.faculty || '';
    return `${index + 1}. ${code}${name ? `: ${name}` : ''} (Section: ${section}) | ${day} | ${time}${room ? ` | Room: ${room}` : ''}${instructor ? ` | Instructor: ${instructor}` : ''}`;
  });
  return `${header}\n${lines.join('\n')}`;
};

const extractIntentFallback = (message) => {
  if (!message) return { intent: null, term: null, schoolYear: null };
  const lower = message.toLowerCase();
  const term = normalizeTermValue(message);
  const schoolYear = extractSchoolYearFromText(message);
  if (/(schedule|class|timetable|oras ng klase|sked)/i.test(lower)) {
    return {
      intent: 'schedule_by_term',
      term,
      schoolYear,
    };
  }
  if (/(planned|upcoming|future|next term|next trimester|next semester|next school year)/i.test(lower)) {
    return {
      intent: 'curriculum_planned',
      term,
      schoolYear,
    };
  }
  if (/(current subjects|currently taking|taking right now|taking this term|taking this semester|enrolled in|attending now|currently enrolled)/i.test(lower)) {
    return {
      intent: 'curriculum_active',
      term,
      schoolYear,
    };
  }
  return { intent: term ? 'curriculum_by_term' : null, term, schoolYear };
};

const extractStudentIntent = async (message) => {
  if (!message || typeof message !== 'string') {
    return { intent: null, term: null, schoolYear: null };
  }
  try {
    const response = await basicModelNoTools.invoke([
      { role: 'system', content: INTENT_EXTRACTION_SYSTEM_PROMPT },
      { role: 'user', content: message }
    ]);
    const rawContent = typeof response.content === 'string'
      ? response.content
      : (Array.isArray(response.content)
          ? response.content.filter((item) => item?.type === 'text').map((item) => item.text).join('\n')
          : '');
    const parsed = parseJSONFromModel(rawContent);
    if (!parsed) {
      return extractIntentFallback(message);
    }
    return {
      intent: parsed.intent || null,
      term: normalizeTermValue(parsed.term),
      schoolYear: parsed.schoolYear ? parsed.schoolYear.replace(/[^0-9]/g, '') : extractSchoolYearFromText(message),
    };
  } catch (error) {
    return extractIntentFallback(message);
  }
};

export const handleChatStream = async (req, res) => {
  const { message, conversationId, fileContent } = req.body;
  const userId = req.user._id;//from middleware

  // Set timeout to 2 minutes for long responses
  req.setTimeout(120000); // 2 minutes
  res.setTimeout(120000); // 2 minutes

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    res.write(`data: ${JSON.stringify({ error: 'Invalid message format' })}\n\n`);
    res.end();
    return;
  }

  // Declare heartbeat interval at function scope so it can be cleared in catch/finally
  let heartbeatInterval = null;

  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key is not configured');
    }

    // Get user info including id_number
    const user = await User.findById(userId);
    if (!user) {
      console.error(`❌ User not found for userId: ${userId}`);
      res.write(`data: ${JSON.stringify({ error: 'User not found' })}\n\n`);
      res.end();
      return;
    }
    
    // Check spending limit before processing request
    const spendingLimit = user.spending_limit !== undefined ? user.spending_limit : 5.0;
    const totalSpent = user.total_spent !== undefined ? user.total_spent : 0.0;
    
    if (totalSpent >= spendingLimit) {
      console.log(`🚫 User ${user.email} has reached spending limit: $${totalSpent.toFixed(5)} / $${spendingLimit.toFixed(2)}`);
      res.write(`data: ${JSON.stringify({ 
        error: 'Spending limit exceeded',
        message: 'You have reached your spending limit of $5.00. Please contact support to increase your limit.'
      })}\n\n`);
      res.end();
      return;
    }
    
    // console.log(`👤 User: ${user.email}, id_number: ${user.id_number || 'NOT SET'}, has id_number: ${!!user.id_number}`);
    const isNewConversation = !conversationId;
    const apiIdNumber = user?.id_number || null;
    const displayIdNumber = user?.display_id_number || apiIdNumber || null;
    
    let dashboardData = null;
    let studentInfo = null;
    let curriculumData = null;
    let scheduleData = null;
    let usedCachedData = false;
    let mcpDebugPayload = null;

    // Always fetch all student data for authenticated users with id_number
    if (apiIdNumber) {
      try {
        const cachedDashboard = getCachedStudentData(userId);
        if (cachedDashboard) {
          dashboardData = cachedDashboard;
          usedCachedData = true;
          setCachedStudentData(userId, cachedDashboard);
        } else {
          dashboardData = await getStudentDashboardOrchestrator(apiIdNumber);
          if (dashboardData) {
            setCachedStudentData(userId, dashboardData);
          }
        }
      } catch (error) {
        console.error('❌ Error fetching student dashboard:', error.message);
      }
    }

    if (dashboardData) {
      studentInfo = dashboardData.studentInfo || null;
      curriculumData = dashboardData.curriculum || [];
      scheduleData = dashboardData.schedule || [];
      if (displayIdNumber && studentInfo) {
        studentInfo.id_number = displayIdNumber;
      }
      const activeSubjects = getCurrentActiveSubjects(dashboardData);
      const curriculumSample = (curriculumData || []).slice(0, 5).map((row) => ({
        course_code: row.course_code,
        course_title: row.course_title,
        section: row.section,
        units: row.course_units ?? row.units ?? row.credit ?? null,
        term: row.term,
        sy: row.sy,
        grade_status: row.grade_status,
        gradeStatus: row.gradeStatus,
        status: row.status,
        course_status: row.course_status,
      }));

      console.dir(
        {
          meta: dashboardData.meta,
          studentInfo,
          activeSubjects,
          curriculumSample,
          curriculumCount: Array.isArray(curriculumData) ? curriculumData.length : 0,
          scheduleCount: Array.isArray(scheduleData) ? scheduleData.length : 0,
          gwaOverall: dashboardData.gwaOverall,
          gwaByTerm: dashboardData.gwaByTerm,
          cgpa: dashboardData.cgpa,
          finalGradesCount: Array.isArray(dashboardData.finalGrades)
            ? dashboardData.finalGrades.length
            : 0,
          termGpaCount: Array.isArray(dashboardData.termGpaRecords)
            ? dashboardData.termGpaRecords.length
            : 0,
        },
        { depth: null, colors: true }
      );
        mcpDebugPayload = {
          source: usedCachedData ? 'cache' : 'fresh',
          timestamp: new Date().toISOString(),
        status: dashboardData.meta?.fetchStatus || null,
          studentInfo,
          curriculumData,
          scheduleData,
          cgpa: dashboardData.cgpa,
          finalGrades: dashboardData.finalGrades,
          termGpaRecords: dashboardData.termGpaRecords,
        };
      }

      if (mcpDebugPayload) {
        emitMcpDebugEvent(res, mcpDebugPayload);
    }

    const hasDashboardData = !!dashboardData;

    // Extract SY and term from message early - needed for multiple checks
    const explicitTermFromText = normalizeTermValue(message);
    const explicitSchoolYearFromText = extractSchoolYearFromText(message);
    
    const intentDetails = await extractStudentIntent(message);
    const mentionsCurrentKeywords = /\b(currently|current|this\s+(term|semester)|right now|presently)\b/i.test(message);
    const mentionsFutureKeywords = /\b(planned|upcoming|future|next\s+(term|semester|trimester|school year)|following\s+(term|semester))\b/i.test(message);
    const termPairsFromText = extractTermSchoolYearPairs(message);
    let termRangeFromPairs = buildTermRangeFromPairs(termPairsFromText);
    const mentionsCumulative = /\b(cumulative|cummulative|overall|total)\b/i.test(message);
    const mentionsTermGpa = /\b(tgpa|t\.g\.p\.a|term\s+(gwa|gpa|grade\s*point\s*average)|gwa\s+for\s+term|gpa\s+for\s+term)\b/i.test(message);
    const mentionsGwa = /\b(gwa|gpa|cgpa|c\.g\.p\.a|grade weighted average|general weighted average|cumulative grade point average)\b/i.test(message);
    const mentionsCgpa = /\b(cgpa|c\.g\.p\.a|cumulative\s+grade\s*point\s*average)\b/i.test(message);
    const mentionsUnitLoad = /\b(unit\s*load|total\s*units|units\s*taken|unitload)\b/i.test(message);
    const hasExplicitTermAndYear = !!(explicitTermFromText && explicitSchoolYearFromText);
    const wantsCumulativeSummary =
      (mentionsCumulative || mentionsUnitLoad || mentionsCgpa) ||
      (mentionsGwa && !mentionsTermGpa && (termPairsFromText.length > 0 || hasExplicitTermAndYear));

    if (!intentDetails.term && explicitTermFromText) {
      intentDetails.term = explicitTermFromText;
    }

    if (!intentDetails.schoolYear && explicitSchoolYearFromText) {
      intentDetails.schoolYear = explicitSchoolYearFromText;
    }

    if (
      wantsCumulativeSummary &&
      !termRangeFromPairs &&
      explicitTermFromText &&
      explicitSchoolYearFromText
    ) {
      const normalizedSY = explicitSchoolYearFromText.replace(/[^0-9]/g, '');
      if (normalizedSY.length === 8) {
        termRangeFromPairs = {
          startTerm: null,
          startSchoolYear: null,
          endTerm: explicitTermFromText,
          endSchoolYear: normalizedSY,
        };
      }
    }

    if (!wantsCumulativeSummary && !intentDetails.schoolYear && termRangeFromPairs?.startSchoolYear) {
      intentDetails.schoolYear = termRangeFromPairs.startSchoolYear;
    }

    if (
      !wantsCumulativeSummary &&
      !intentDetails.term &&
      termRangeFromPairs?.startTerm &&
      termRangeFromPairs?.endTerm &&
      termRangeFromPairs.startTerm === termRangeFromPairs.endTerm
    ) {
      intentDetails.term = termRangeFromPairs.startTerm;
    }

    const hasExplicitTermOrSY = !wantsCumulativeSummary && !!(intentDetails.term || intentDetails.schoolYear || termRangeFromPairs);
    const shouldForceCurriculumByTerm =
      hasExplicitTermOrSY &&
      !mentionsCurrentKeywords &&
      !mentionsFutureKeywords &&
      intentDetails.intent !== 'schedule_by_term';

    if (shouldForceCurriculumByTerm) {
      if (!intentDetails.intent || intentDetails.intent === 'curriculum_active' || intentDetails.intent === 'curriculum_planned') {
        intentDetails.intent = 'curriculum_by_term';
      }
    }
    let precomposedAnswer = null;
    let contextHistory = '';
    let lastMessages = [];
    let conversation = null;
    let selectedModelInfo = MODEL_INFO.basicWithTools;
    let memoryTranscript = '';
 
    if (conversationId) {
      conversation = await Conversation.findOne({ _id: conversationId });
    } else {
      conversation = new Conversation({
        userId: userId,
        messages: [],
        isNewConversation: true,
        createdAt: new Date(),
      });
    }

    if (conversation?.messages?.length > 0) {
      let hasSanitizedChanges = false;
      conversation.messages.forEach((msg, index) => {
        if (msg?.text) {
          const sanitized = sanitizeStudentFacingText(msg.text);
          if (sanitized !== msg.text) {
            conversation.messages[index].text = sanitized;
            hasSanitizedChanges = true;
          }
        }
      });
      if (hasSanitizedChanges) {
        conversation.markModified('messages');
      }
    }
 
    memoryTranscript = buildConversationTranscript(conversation, { maxMessages: 8 });
    if (memoryTranscript) {
      contextHistory = memoryTranscript;
    }
 
    let fullResponse = '';
 
    const handleToken = (token) => {
      res.write(`data: ${JSON.stringify({ token })}\n\n`);
      fullResponse += token;
    };

    if (ENABLE_LEGACY_PRECOMPOSED_RESPONSES && precomposedAnswer) {
      selectedModelInfo = MODEL_INFO.ruleBased;
      res.write(`data: ${JSON.stringify({ type: 'model_info', ...selectedModelInfo })}\n\n`);
      const sanitizedPrecomposed = sanitizeStudentFacingText(precomposedAnswer);
      res.write(`data: ${JSON.stringify({ type: 'processing_complete' })}\n\n`);
      for (const char of sanitizedPrecomposed) {
        handleToken(char);
        await new Promise((resolve) => setTimeout(resolve, 5));
      }

      conversation.messages.push(
        {
          text: message,
          sender: "user",
          timestamp: new Date(),
        },
        {
          text: sanitizedPrecomposed,
          sender: "assistant",
          timestamp: new Date(),
          model: selectedModelInfo.label,
          modelId: selectedModelInfo.id,
          tokenUsage: null, // Rule-based responses have no token usage
          cost: 0, // Rule-based responses have no cost
        }
      );

      if (conversation.isNewConversation) {
        conversation.isNewConversation = false;
      }

      await conversation.save();

      res.write(`data: ${JSON.stringify({
        done: true,
        conversationId: conversation._id,
        isNewChat: conversation.isNewConversation,
        timestamp: conversation.createdAt
      })}\n\n`);

      res.end();
      return;
    }

    let queryResult = null;
    
    // OCRS detection - must be outside hasDashboardData block since it's a direct API call
    // Check OCRS FIRST before any other queries to ensure it always runs
    const normalizedMessage = message.toLowerCase();
    const mentionsAssessmentKeywords = /\b(quiz|quizzes|seatwork|seatworks|activity|activities|assignment|project|assessment|long\s+quiz|exam)\b/.test(normalizedMessage);
    const mentionsScoreKeywords = /\b(score|scores|graded|grade|points|items|ocrs)\b/.test(normalizedMessage);
    const wantsOcrsGrades = /\bocrs\b/.test(normalizedMessage) || (mentionsAssessmentKeywords && mentionsScoreKeywords);
    
    // Handle OCRS FIRST - it's a direct API call and should always run if requested
    if (wantsOcrsGrades) {
      // Extract SY and term directly from message as primary method
      // Try multiple extraction strategies for robustness
      const directSyFromMessage = extractSchoolYearFromText(message);
      const directTermFromMessage = normalizeTermValue(message);
      
      // Also try extracting from the full message context
      const termPatterns = [
        /\bterm\s*([123])\b/i,
        /\b([123])(?:st|nd|rd)?\s+term\b/i,
        /\btrimester\s*([123])\b/i,
        /\b(?:first|second|third)\s+term\b/i,
      ];
      let extractedTerm = null;
      for (const pattern of termPatterns) {
        const match = message.match(pattern);
        if (match) {
          if (match[1]) {
            extractedTerm = match[1];
          } else if (/\bfirst\b/i.test(match[0])) {
            extractedTerm = '1';
          } else if (/\bsecond\b/i.test(match[0])) {
            extractedTerm = '2';
          } else if (/\bthird\b/i.test(match[0])) {
            extractedTerm = '3';
          }
          if (extractedTerm) break;
        }
      }
      
      // Use the best available values (direct extraction > pattern match > intent > explicit fallback)
      const finalSy = helperNormalizeSchoolYearDigits(
        directSyFromMessage || 
        intentDetails.schoolYear || 
        explicitSchoolYearFromText
      );
      const finalTerm = helperNormalizeTermNumber(
        extractedTerm ||
        directTermFromMessage || 
        intentDetails.term || 
        explicitTermFromText
      );
      
      console.log('🔍 OCRS extraction debug (PRIORITY CHECK):', {
        message,
        directSyFromMessage,
        directTermFromMessage,
        extractedTerm,
        intentDetails: { sy: intentDetails.schoolYear, term: intentDetails.term },
        explicit: { sy: explicitSchoolYearFromText, term: explicitTermFromText },
        final: { sy: finalSy, term: finalTerm },
        apiIdNumber: apiIdNumber || 'MISSING',
      });
      
      if (!apiIdNumber) {
        queryResult = {
          type: 'ocrs_grades',
          rows: [],
          note: 'Your account is missing a student ID number. Please contact the administrator.',
        };
      } else if (!finalSy || finalTerm === null) {
        queryResult = {
          type: 'ocrs_grades',
          rows: [],
          note: 'Please specify both the school year (e.g., "2023-2024" or "20232024") and term (1, 2, or 3) so I can look up the OCRS grades.',
        };
      } else {
        try {
          // Ensure we have an 8-digit school year format
          let resolvedSy = finalSy;
          if (resolvedSy && resolvedSy.length === 4) {
            // Convert 4-digit year (e.g., "2023") to 8-digit format (e.g., "20232024")
            const startYear = Number.parseInt(resolvedSy, 10);
            const endYear = startYear + 1;
            resolvedSy = `${startYear}${endYear}`;
          }
          
          // Validate we have proper 8-digit SY and valid term
          if (!resolvedSy || resolvedSy.length !== 8) {
            queryResult = {
              type: 'ocrs_grades',
              rows: [],
              note: `I couldn't parse the school year correctly. Please specify it as "2023-2024" or "20232024".`,
            };
          } else if (finalTerm === null || finalTerm < 1 || finalTerm > 3) {
            queryResult = {
              type: 'ocrs_grades',
              rows: [],
              note: `Please specify a valid term (1, 2, or 3).`,
            };
          } else {
            console.log(`📡 Calling OCRS API (fresh call - PRIORITY): id=${apiIdNumber}, sy=${resolvedSy}, term=${finalTerm}`);
            const rawOcrs = await getStudentOcrsGrades(apiIdNumber, {
              sy: resolvedSy,
              term: finalTerm,
            });
            const normalizedOcrs = normalizeOcrsGrades(rawOcrs);
            console.log(
              '✅ OCRS lookup success (ALL DATA)',
              JSON.stringify({
                requestedSy: finalSy,
                resolvedSy,
                term: finalTerm,
                totalRows: normalizedOcrs.length,
                rawApiRows: Array.isArray(rawOcrs) ? rawOcrs.length : (rawOcrs ? 1 : 0),
                sample: normalizedOcrs.slice(0, 3),
              })
            );
            queryResult = {
              type: 'ocrs_grades',
              context: {
                schoolYear: resolvedSy,
                term: finalTerm,
              },
              rows: normalizedOcrs, // Return ALL rows, no limit
              note: normalizedOcrs.length > 0 
                ? `IMPORTANT: Present ALL ${normalizedOcrs.length} OCRS grade entries in your response. Do not omit any rows. Show complete data for all courses, categories, and assessments.`
                : `No OCRS grades were found for SY ${resolvedSy.slice(0, 4)}-${resolvedSy.slice(4)} Term ${finalTerm}. Please verify the school year and term.`,
            };
          }
        } catch (error) {
          console.error('❌ Error fetching OCRS grades:', error.message, error.stack);
          queryResult = {
            type: 'ocrs_grades',
            rows: [],
            note:
              'I ran into an issue fetching the OCRS grades. Please try again later or double-check the school year and term.',
            error: error.message,
          };
        }
      }
    }
    
    // Attendance detection - similar to OCRS, must be a direct API call
    // Check attendance if not already handled by OCRS
    if (!queryResult) {
      const mentionsAttendanceKeywords = /\b(attendance|absent|late|absences|lates|tardiness|tardy|missed\s+class|didn't\s+attend|wasn't\s+present)\b/.test(normalizedMessage);
      const wantsAttendance = mentionsAttendanceKeywords;
      
      if (wantsAttendance) {
        // Extract SY and term directly from message
        const directSyFromMessage = extractSchoolYearFromText(message);
        const directTermFromMessage = normalizeTermValue(message);
        
        // Also try extracting from the full message context
        const termPatterns = [
          /\bterm\s*([123])\b/i,
          /\b([123])(?:st|nd|rd)?\s+term\b/i,
          /\btrimester\s*([123])\b/i,
          /\b(?:first|second|third)\s+term\b/i,
        ];
        let extractedTerm = null;
        for (const pattern of termPatterns) {
          const match = message.match(pattern);
          if (match) {
            if (match[1]) {
              extractedTerm = match[1];
            } else if (/\bfirst\b/i.test(match[0])) {
              extractedTerm = '1';
            } else if (/\bsecond\b/i.test(match[0])) {
              extractedTerm = '2';
            } else if (/\bthird\b/i.test(match[0])) {
              extractedTerm = '3';
            }
            if (extractedTerm) break;
          }
        }
        
        // Use the best available values
        const finalSy = helperNormalizeSchoolYearDigits(
          directSyFromMessage || 
          intentDetails.schoolYear || 
          explicitSchoolYearFromText
        );
        const finalTerm = helperNormalizeTermNumber(
          extractedTerm ||
          directTermFromMessage || 
          intentDetails.term || 
          explicitTermFromText
        );
        
        console.log('🔍 Attendance extraction debug (PRIORITY CHECK):', {
          message,
          directSyFromMessage,
          directTermFromMessage,
          extractedTerm,
          intentDetails: { sy: intentDetails.schoolYear, term: intentDetails.term },
          explicit: { sy: explicitSchoolYearFromText, term: explicitTermFromText },
          final: { sy: finalSy, term: finalTerm },
          apiIdNumber: apiIdNumber || 'MISSING',
        });
        
        if (!apiIdNumber) {
          queryResult = {
            type: 'attendance',
            rows: [],
            note: 'Your account is missing a student ID number. Please contact the administrator.',
          };
        } else if (!finalSy || finalTerm === null) {
          queryResult = {
            type: 'attendance',
            rows: [],
            note: 'Please specify both the school year (e.g., "2023-2024" or "20232024") and term (1, 2, or 3) so I can look up the attendance records.',
          };
        } else {
          try {
            // Ensure we have an 8-digit school year format
            let resolvedSy = finalSy;
            if (resolvedSy && resolvedSy.length === 4) {
              const startYear = Number.parseInt(resolvedSy, 10);
              const endYear = startYear + 1;
              resolvedSy = `${startYear}${endYear}`;
            }
            
            // Validate we have proper 8-digit SY and valid term
            if (!resolvedSy || resolvedSy.length !== 8) {
              queryResult = {
                type: 'attendance',
                rows: [],
                note: `I couldn't parse the school year correctly. Please specify it as "2023-2024" or "20232024".`,
              };
            } else if (finalTerm === null || finalTerm < 1 || finalTerm > 3) {
              queryResult = {
                type: 'attendance',
                rows: [],
                note: `Please specify a valid term (1, 2, or 3).`,
              };
            } else {
              console.log(`📡 Calling Attendance API (fresh call - PRIORITY): id=${apiIdNumber}, sy=${resolvedSy}, term=${finalTerm}`);
              const rawAttendance = await getStudentAttendance(apiIdNumber, {
                sy: resolvedSy,
                term: finalTerm,
              });
              // Pass context (sy and term) since API response doesn't include them
              const normalizedAttendance = normalizeAttendance(rawAttendance, {
                sy: resolvedSy,
                term: finalTerm,
              });
              console.log(
                '✅ Attendance lookup success (ALL DATA)',
                JSON.stringify({
                  requestedSy: finalSy,
                  resolvedSy,
                  term: finalTerm,
                  totalRows: normalizedAttendance.length,
                  rawApiRows: Array.isArray(rawAttendance) ? rawAttendance.length : (rawAttendance ? 1 : 0),
                  sample: normalizedAttendance.slice(0, 3),
                })
              );
              queryResult = {
                type: 'attendance',
                context: {
                  schoolYear: resolvedSy,
                  term: finalTerm,
                },
                rows: normalizedAttendance, // Return ALL rows, no limit
                note: normalizedAttendance.length > 0 
                  ? `IMPORTANT: Present ALL ${normalizedAttendance.length} attendance records in your response. Do not omit any entries. Show complete data for all courses with dates, status (Absent/Late), and course codes.`
                  : `No attendance records were found for SY ${resolvedSy.slice(0, 4)}-${resolvedSy.slice(4)} Term ${finalTerm}. Please verify the school year and term.`,
              };
            }
          } catch (error) {
            console.error('❌ Error fetching attendance records:', error.message, error.stack);
            queryResult = {
              type: 'attendance',
              rows: [],
              note:
                'I ran into an issue fetching the attendance records. Please try again later or double-check the school year and term.',
              error: error.message,
            };
          }
        }
      }
    }
    
    if (hasDashboardData) {
      const currentTermNumber = helperNormalizeTermNumber(dashboardData?.meta?.currentTerm);
      const currentSyDigits = helperNormalizeSchoolYearDigits(dashboardData?.meta?.currentSy);
      const requestedTermNumber = helperNormalizeTermNumber(intentDetails.term || explicitTermFromText);
      const requestedSyDigits = helperNormalizeSchoolYearDigits(intentDetails.schoolYear || explicitSchoolYearFromText);
      const hasRequestedTermContext = requestedTermNumber !== null && !!requestedSyDigits;
      const dayToken = detectDayFromMessage(normalizedMessage);

      const wantsSchedule =
        /\b(schedule|class|oras|room|time|timetable|klase)\b/.test(normalizedMessage) || !!dayToken;
      const wantsSubjects = /\b(subject|subjects|course|courses|enrolled|listahan)\b/.test(
        normalizedMessage
      );
      const mentionsLowSubject = /\b(low|lowest|mababa|mahina|bagsak)\b/.test(normalizedMessage);
      const mentionsHighSubject = /\b(high|highest|mataas|best|pinakamataas)\b/.test(normalizedMessage);
      const wantsSubjectPerformanceDetail =
        (mentionsLowSubject || mentionsHighSubject) &&
        /\b(subject|subjects|course|courses)\b/.test(normalizedMessage);
      const wantsFinalGrades =
        /\b(final\s+grade|final\s+grades|transcript|tor|permanent\s+record|grade\s+slip)\b/.test(
          normalizedMessage
        );
      const wantsTermGpaList =
        /\b(tgpa|t\.g\.p\.a|term\s+gpa|term\s+gwa|trimester\s+gpa)\b/.test(
          normalizedMessage
        );
      const wantsLowestGrade =
        /\b(lowest|pinakamababang|worst|mababang)\b/.test(normalizedMessage);
      const wantsHighestGrade =
        /\b(highest|pinakamataas|best|mataas)\b/.test(normalizedMessage);
      const mentionsGpaToken = /\b(gwa|gpa|grade weighted average|weighted average)\b/.test(
        normalizedMessage
      );
      const wantsGradeExtremes = wantsLowestGrade || wantsHighestGrade;
      const wantsGpaExtremes = wantsGradeExtremes && mentionsGpaToken;
      const wantsSubjectGradeExtremes = wantsGradeExtremes && !mentionsGpaToken;
      const wantsFutureSubjects = /\b(planned|future|upcoming|susunod|next term|next school year)\b/.test(
        normalizedMessage
      );
      const wantsFailedSubjects = /\b(fail|failed|bagsak|retake|repeat|re-take)\b/.test(
        normalizedMessage
      );
      const wantsCgpa = /\b(cgpa|c\.g\.p\.a|cumulative\s+gpa|cumulative\s+grade\s*point\s*average)\b/.test(
        normalizedMessage
      );
      const wantsGwa =
        wantsCgpa ||
        wantsTermGpaList ||
        /\b(gwa|g\.w\.a|gpa|grade weighted average|weighted average)\b/.test(
          normalizedMessage
        );

      if (!queryResult && wantsSchedule) {
        if (
          hasRequestedTermContext &&
          (requestedSyDigits !== currentSyDigits || requestedTermNumber !== currentTermNumber)
        ) {
          const rows = getScheduleForTerm(dashboardData, {
            sy: requestedSyDigits,
            term: requestedTermNumber,
            day: dayToken,
            allowedStatuses: [],
          });
          queryResult = {
            type: 'schedule_specific_term',
            context: { schoolYear: requestedSyDigits, term: requestedTermNumber, day: dayToken || null },
            rows,
            renderTableType: 'schedule',
            renderTablePlaceholder: SCHEDULE_PLACEHOLDER,
          };
          if (rows.length === 0) {
            queryResult.note = 'No schedule records were found for the requested term.';
          } else {
            queryResult.note =
              'Provide a friendly 1-2 sentence summary for the requested schedule, then place [[SCHEDULE_TABLE]] on its own line. Do not render markdown tables directly.';
          }
        } else {
          const rows = getCurrentScheduleEntries(dashboardData, { day: dayToken });
          const derivedSy = rows.length > 0
            ? helperNormalizeSchoolYearDigits(rows[0].sy)
            : currentSyDigits;
          const derivedTerm =
            rows.length > 0 ? helperNormalizeTermNumber(rows[0].term) : currentTermNumber;
          queryResult = {
            type: dayToken ? 'current_schedule_day' : 'current_schedule',
            context: {
              schoolYear: derivedSy || currentSyDigits,
              term: derivedTerm ?? currentTermNumber,
              day: dayToken || null,
            },
            rows,
            renderTableType: 'schedule',
            renderTablePlaceholder: SCHEDULE_PLACEHOLDER,
          };
          if (rows.length === 0) {
            queryResult.note = 'No active classes were detected for the current term.';
          } else {
            queryResult.note =
              'Summarize the current schedule in 1-2 sentences, then include [[SCHEDULE_TABLE]] on its own line where the table should appear. Do not output markdown tables yourself.';
          }
        }
      }

      if (!queryResult && wantsSubjectPerformanceDetail) {
        if (!hasRequestedTermContext) {
          queryResult = {
            type: 'term_subject_performance',
            rows: [],
            note: 'Please specify both the school year and term (e.g., "Term 2 of 2024-2025") so I can analyze the subjects for that period.',
          };
        } else {
          const rows = getTermSubjectsWithGrades(dashboardData, {
            sy: requestedSyDigits,
            term: requestedTermNumber,
          });
          if (rows.length === 0) {
            queryResult = {
              type: 'term_subject_performance',
              context: { schoolYear: requestedSyDigits, term: requestedTermNumber },
              rows: [],
              note: 'I could not find any graded subjects for the requested term.',
            };
          } else {
            const focus =
              mentionsLowSubject && !mentionsHighSubject
                ? 'low'
                : mentionsHighSubject && !mentionsLowSubject
                ? 'high'
                : 'all';
            queryResult = {
              type: 'term_subject_performance',
              context: {
                schoolYear: requestedSyDigits,
                term: requestedTermNumber,
                focus,
              },
              rows,
              note:
                focus === 'low'
                  ? 'List the subjects sorted from lowest to highest grade, and explain which ones pulled the GPA down.'
                  : focus === 'high'
                  ? 'List the subjects sorted from lowest to highest grade, but emphasize the highest-scoring ones.'
                  : 'List the subjects with their grades sorted from lowest to highest so the student can see which ones were lower or higher.',
            };
          }
        }
      }

      if (!queryResult && wantsSubjects) {
        if (
          hasRequestedTermContext &&
          (requestedSyDigits !== currentSyDigits || requestedTermNumber !== currentTermNumber)
        ) {
          const rows = getTermSubjectsByStatus(dashboardData, {
            sy: requestedSyDigits,
            term: requestedTermNumber,
            status: 'passed',
          });
          queryResult = {
            type: 'term_subjects',
            context: { schoolYear: requestedSyDigits, term: requestedTermNumber },
            rows,
          };
          if (rows.length === 0) {
            queryResult.note = 'No completed subjects were found for the requested term.';
          }
        } else {
          const rows = getCurrentActiveSubjects(dashboardData);
          const derivedSy = rows.length > 0
            ? helperNormalizeSchoolYearDigits(rows[0].sy)
            : currentSyDigits;
          const derivedTerm =
            rows.length > 0
              ? helperNormalizeTermNumber(rows[0].term)
              : currentTermNumber;
          queryResult = {
            type: 'current_subjects',
            context: {
              schoolYear: derivedSy || currentSyDigits,
              term: derivedTerm ?? currentTermNumber,
            },
            rows,
          };
          if (rows.length === 0) {
            queryResult.note = 'No active subjects were detected for the current term.';
          } else if (!hasRequestedTermContext) {
            queryResult.note =
              'Let me know if you need subjects for a different school year or term.';
          }
        }
      }

      if (!queryResult && wantsFinalGrades) {
        const rows = getFinalGradesForContext(dashboardData, {
          sy: requestedSyDigits,
          term: requestedTermNumber,
          range: termRangeFromPairs,
          limit: 50,
        });
        queryResult = {
          type: 'final_grades',
          context: {
            schoolYear: requestedSyDigits || termRangeFromPairs?.startSchoolYear || null,
            term: requestedTermNumber || termRangeFromPairs?.startTerm || null,
            requestedRange: termRangeFromPairs || null,
          },
          rows,
        };
        if (rows.length === 0) {
          queryResult.note =
            'No final grade records were found for the requested context. You may mention a specific school year or term for better results.';
        }
      }


      if (!queryResult && wantsTermGpaList && !wantsCgpa) {
        const rows = getTermGpaRecordsForContext(dashboardData, {
          sy: requestedSyDigits,
          term: requestedTermNumber,
          range: termRangeFromPairs,
          limit: 30,
        });
        queryResult = {
          type: 'term_gpa_overview',
          context: {
            schoolYear: requestedSyDigits || termRangeFromPairs?.startSchoolYear || null,
            term: requestedTermNumber || termRangeFromPairs?.startTerm || null,
            requestedRange: termRangeFromPairs || null,
          },
          rows,
        };
        if (rows.length === 0) {
          queryResult.note =
            'No term GPA/TGPA records were found for the requested context. Try specifying a school year and term.';
        }
      }

      if (!queryResult) {
        const wantsGradeFour = normalizedMessage.includes('4.0') || normalizedMessage.includes('4,0');
        if (wantsGradeFour) {
          const gradeRows = getSubjectsWithGrade(dashboardData, 4.0);
          queryResult = {
            type: 'subjects_with_grade',
            gradeValue: 4.0,
            rows: gradeRows,
          };
          if (gradeRows.length === 0) {
            queryResult.note = 'No subjects with a 4.0 grade were found in the student records.';
          }
        }
      }

      if (!queryResult && wantsFutureSubjects) {
        const futureRows = getFutureSubjectsNextTerm(dashboardData);
        queryResult = {
          type: 'future_subjects',
          context: futureRows.length > 0 ? { schoolYear: futureRows[0].sy, term: futureRows[0].term } : null,
          rows: futureRows,
        };
        if (futureRows.length === 0) {
          queryResult.note = 'No upcoming planned subjects were found beyond the current term.';
        } else {
          const outstandingRetakes = getFailedSubjectsNeedingRetake(dashboardData).filter(
            (row) => row.needsRetake
          );
          if (outstandingRetakes.length > 0) {
            queryResult.retakes = outstandingRetakes;
          }
        }
      }

      if (!queryResult && wantsFailedSubjects) {
        const failedRows = getFailedSubjectsNeedingRetake(dashboardData);
        queryResult = {
          type: 'failed_subjects',
          rows: failedRows,
        };
        if (failedRows.length === 0) {
          queryResult.note = 'No failed subjects requiring a retake were found in the records.';
        }
      }

      if (!queryResult && wantsGpaExtremes) {
        let targetContext = null;
        if (!hasRequestedTermContext) {
          targetContext = getPreviousTermContext(currentSyDigits, currentTermNumber, 1);
        } else {
          targetContext = { schoolYear: requestedSyDigits, term: requestedTermNumber };
        }

        const extremes = getOverallTermGpaExtremes(dashboardData);
        if (extremes) {
          const rows = [];
          if (extremes.lowest && wantsLowestGrade) {
            rows.push({ kind: 'lowest', ...extremes.lowest });
          }
          if (extremes.highest && wantsHighestGrade) {
            rows.push({ kind: 'highest', ...extremes.highest });
          }
          if (rows.length === 0) {
            if (extremes.lowest) {
              rows.push({ kind: 'lowest', ...extremes.lowest });
            } else if (extremes.highest) {
              rows.push({ kind: 'highest', ...extremes.highest });
            }
          }
          const focus =
            wantsLowestGrade && !wantsHighestGrade
              ? 'lowest'
              : wantsHighestGrade && !wantsLowestGrade
              ? 'highest'
              : 'both';
          queryResult = {
            type: 'term_gpa_extremes',
            context: {
              focus,
              requestedTerm: targetContext?.term || null,
              requestedSchoolYear: targetContext?.schoolYear || null,
              totalTerms: extremes.totalTerms,
            },
            rows,
            note: `Compare all completed terms and highlight the ${focus} term GPA. Always mention the school year and term for each value.`,
          };
        } else {
          queryResult = {
            type: 'term_gpa_extremes',
            rows: [],
            note: 'I could not find any completed term GWA records yet. Please make sure your TGPA data is available.',
          };
        }
      }

      if (!queryResult && wantsSubjectGradeExtremes) {
        if (!hasRequestedTermContext) {
          queryResult = {
            type: 'term_grade_extremes',
            rows: [],
            note: 'Please mention both the school year (e.g., 2024-2025) and term (1, 2, or 3) so I can look up the specific scores for that period.',
          };
        } else {
          const extremes = getTermGradeExtremes(dashboardData, {
            sy: requestedSyDigits,
            term: requestedTermNumber,
          });
          if (extremes) {
            const syDisplay =
              requestedSyDigits && requestedSyDigits.length >= 8
                ? `${requestedSyDigits.slice(0, 4)}-${requestedSyDigits.slice(4)}`
                : requestedSyDigits || 'N/A';
            const rows = [];
            if (extremes.lowest && wantsLowestGrade) {
              rows.push({ kind: 'lowest', ...extremes.lowest });
            }
            if (extremes.highest && wantsHighestGrade) {
              rows.push({ kind: 'highest', ...extremes.highest });
            }
            if (rows.length === 0) {
              rows.push(
                wantsLowestGrade
                  ? { kind: 'lowest', ...extremes.lowest }
                  : { kind: 'highest', ...extremes.highest }
              );
            }
            const focus =
              wantsLowestGrade && !wantsHighestGrade
                ? 'lowest'
                : wantsHighestGrade && !wantsLowestGrade
                ? 'highest'
                : 'both';
            queryResult = {
              type: 'term_grade_extremes',
              context: {
                schoolYear: requestedSyDigits,
                term: requestedTermNumber,
                focus,
              },
              rows,
              note: `Use only the grades from SY ${syDisplay}, Term ${requestedTermNumber}. Emphasize the ${focus} grade as requested.`,
            };
          } else {
            queryResult = {
              type: 'term_grade_extremes',
              context: { schoolYear: requestedSyDigits, term: requestedTermNumber },
              rows: [],
              note: 'No numeric grades were found for the requested school year and term.',
            };
          }
        }
      }

      if (!queryResult && wantsGwa) {
        if (hasRequestedTermContext) {
          const gwaInfo = getTermGwaFromTgpa(dashboardData, requestedSyDigits, requestedTermNumber);
          queryResult = {
            type: 'term_gwa',
            context: { schoolYear: requestedSyDigits, term: requestedTermNumber },
            rows: gwaInfo ? [gwaInfo] : [],
          };
          if (!gwaInfo) {
            queryResult.note = 'No GWA data was found for the requested term.';
          }
        } else if (wantsCgpa) {
          const termRowsForCumulative = getTermGpaRecordsForContext(dashboardData, {
            range: termRangeFromPairs,
            limit: 50,
          });
          const cumulativeRows = termRowsForCumulative
            .map((entry) => {
              const cumulativeValue = entry.cumulative_gpa ?? entry.cumulativeGpa ?? null;
              const cumulativeUnits = entry.cumulative_unit_load ?? entry.cumulativeUnitLoad ?? null;
              if (cumulativeValue === null && cumulativeUnits === null) {
                return null;
              }
              return {
                sy: entry.sy,
                term: entry.term,
                cumulativeGpa: cumulativeValue,
                cumulative_gpa: cumulativeValue,
                cumulativeUnitLoad: cumulativeUnits,
                cumulative_unit_load: cumulativeUnits,
              };
            })
            .filter(Boolean);
          const cumulativeSummary = getCumulativeGwaSummary(dashboardData);

          if (cumulativeRows.length > 0) {
            queryResult = {
              type: 'cumulative_gwa',
              context: {
                requestedRange: termRangeFromPairs || null,
                displayMode: 'cumulative_series',
              },
              rows: cumulativeRows,
              summary: cumulativeSummary || null,
              note: cumulativeSummary
                ? 'List each term with its cumulative_gpa/cumulative_unit_load and mention the latest cumulative total from summary. Ignore term_gpa fields.'
                : 'List the cumulative_gpa/cumulative_unit_load per term. Do not mention term_gpa unless asked explicitly.',
            };
          } else {
            queryResult = {
              type: 'cumulative_gwa',
              context: {
                source: cumulativeSummary?.source || null,
                displayMode: 'cumulative_summary_only',
              },
              rows: cumulativeSummary ? [cumulativeSummary] : [],
            };
            if (!cumulativeSummary) {
              queryResult.note = 'Cumulative GWA/CGPA data is unavailable in the current records.';
            }
          }
        } else {
          const termRows = getTermGpaRecordsForContext(dashboardData, {
            range: termRangeFromPairs,
            limit: 30,
          });
          if (termRows.length > 0) {
            queryResult = {
              type: 'term_gpa_overview',
              context: {
                schoolYear: termRangeFromPairs?.startSchoolYear || null,
                term: termRangeFromPairs?.startTerm || null,
                requestedRange: termRangeFromPairs || null,
                displayMode: 'per_term_only',
              },
              rows: termRows,
              note:
                'Show the per-term GWA entries only. Do not mention cumulative GWA unless the user explicitly asks for it.',
            };
          } else {
            const cumulative = getCumulativeGwaSummary(dashboardData);
            queryResult = {
              type: 'cumulative_gwa',
              context: {
                source: cumulative?.source || null,
                fallbackReason: 'term_gwa_unavailable',
              },
              rows: cumulative ? [cumulative] : [],
              note: cumulative
                ? 'Per-term GWA records were unavailable, so show the cumulative GWA instead.'
                : 'No GWA data (per-term or cumulative) is available in the current records.',
            };
          }
        }
      }
    }

    const newinput = fileContent
      ? `Previous conversation:\n${contextHistory}\n\nFile content:\n${fileContent}\n\nLatest User Message:\n${message}`
      : `Previous conversation:\n${contextHistory}\n\nLatest User Message:\n${message}`;


    // Detect if this is a personal question (do this once, use it throughout)
    const isPersonalQuestion = /\b(who am i|my information|my details|my profile|my status|my program|my course|my grades|my curriculum|my subjects|my courses|my schedule|my classes|what courses am i taking|when is my class|what time is my class|what classes do i have|provide my|tell me about me|about myself|what is my|show my)\b/i.test(message);

    let generalKnowledgeContext = '';
    if (!isPersonalQuestion) {
      try {
        console.time('knowledge-base:fetch');
        const knowledgeContext = await fetchGeneralKnowledgeContext(message, contextHistory);
        console.timeEnd('knowledge-base:fetch');
        if (knowledgeContext) {
          generalKnowledgeContext = knowledgeContext;
        }
      } catch (error) {
        console.timeEnd('knowledge-base:fetch');
        console.warn('⚠️ Failed to fetch knowledge-base context:', error.message);
      }
    }
    
    res.write(`data: ${JSON.stringify({ type: 'model_info', ...selectedModelInfo })}\n\n`);

    res.write(`data: ${JSON.stringify({ type: 'heartbeat', message: 'Processing your request...' })}\n\n`);
    
    heartbeatInterval = setInterval(() => {
      try {
        res.write(`data: ${JSON.stringify({ type: 'heartbeat', message: 'Still thinking...' })}\n\n`);
      } catch (error) {
        if (heartbeatInterval) {
          clearInterval(heartbeatInterval);
          heartbeatInterval = null;
        }
      }
    }, 15000);
    
    console.time('llm:invoke');
    let response;
    let capturedTokenUsage = null;
    
    const callbacks = [
      {
        handleLLMEnd: (output) => {
          console.log('🔔 Callback handleLLMEnd called!');
          console.log('🔍 Full callback output:', JSON.stringify(output, null, 2));
          
          if (output?.llmOutput?.tokenUsage) {
            capturedTokenUsage = output.llmOutput.tokenUsage;
            console.log('✅ Token usage captured from callback (llmOutput.tokenUsage):', capturedTokenUsage);
          } else if (output?.llmOutput?.token_usage) {
            capturedTokenUsage = output.llmOutput.token_usage;
            console.log('✅ Token usage captured from callback (llmOutput.token_usage):', capturedTokenUsage);
          } else if (output?.response_metadata?.estimatedTokenUsage) {
            capturedTokenUsage = output.response_metadata.estimatedTokenUsage;
            console.log('✅ Token usage captured from callback (response_metadata.estimatedTokenUsage):', capturedTokenUsage);
          } else if (output?.response_metadata?.usage) {
            capturedTokenUsage = output.response_metadata.usage;
            console.log('✅ Token usage captured from callback (response_metadata.usage):', capturedTokenUsage);
          } else if (output?.tokenUsage) {
            capturedTokenUsage = output.tokenUsage;
            console.log('✅ Token usage captured from callback (tokenUsage):', capturedTokenUsage);
          }
        }
      }
    ];
    
    const promptDashboardData = buildDashboardPromptPayload(dashboardData, { queryResult });

    response = await callLlmWithDashboard({
      userMessage: newinput,
      dashboardData: promptDashboardData,
      intentDetails,
      conversationId: conversation?._id ? conversation._id.toString() : (conversationId || null),
      generalKnowledgeContext,
      queryResult,
      callbacks,
    });
    console.timeEnd('llm:invoke');
    
    if (heartbeatInterval) {
      clearInterval(heartbeatInterval);
      heartbeatInterval = null;
    }
    
    res.write(`data: ${JSON.stringify({ type: 'processing_complete' })}\n\n`);

    // Debug: Log response structure to understand token usage location
    console.log('🔍 Model response type:', typeof response);
    console.log('🔍 Response keys:', response ? Object.keys(response) : 'null');
    
    // Check response_metadata.token_usage (most common in LangChain JS)
    if (response?.response_metadata) {
      console.log('🔍 Response metadata keys:', Object.keys(response.response_metadata));
      if (response.response_metadata.token_usage) {
        console.log('✅ Found token_usage in response_metadata:', response.response_metadata.token_usage);
      }
      if (response.response_metadata.usage) {
        console.log('✅ Found usage in response_metadata:', response.response_metadata.usage);
      }
      console.log('🔍 Response metadata full:', JSON.stringify(response.response_metadata, null, 2));
    }
    
    // Check lc_kwargs (LangChain internal structure)
    if (response?.lc_kwargs) {
      console.log('🔍 Response lc_kwargs keys:', Object.keys(response.lc_kwargs));
      if (response.lc_kwargs.response_metadata) {
        console.log('🔍 lc_kwargs.response_metadata:', JSON.stringify(response.lc_kwargs.response_metadata, null, 2));
        if (response.lc_kwargs.response_metadata.token_usage) {
          console.log('✅ Found token_usage in lc_kwargs.response_metadata:', response.lc_kwargs.response_metadata.token_usage);
        }
      }
    }
    
    // Try to get token usage directly from response
    if (response?.response_metadata?.token_usage) {
      console.log('✅ DIRECT ACCESS: response.response_metadata.token_usage =', response.response_metadata.token_usage);
    }

    // Simulate streaming for non-streaming model
    let responseText = typeof response.content === 'string' 
      ? response.content 
      : (Array.isArray(response.content) 
          ? response.content.filter(item => item?.type === "text").map(item => item.text).join("\n\n")
          : "No response generated");
    
    // Check if response text is duplicated (same text repeated twice)
    if (responseText && responseText.length > 20) {
      const halfLength = Math.floor(responseText.length / 2);
      const firstHalf = responseText.substring(0, halfLength);
      const secondHalf = responseText.substring(halfLength);
      // If first half equals second half, it's duplicated
      if (firstHalf.trim() === secondHalf.trim()) {
        console.warn(`⚠️ Response text appears duplicated, using first half only`);
        responseText = firstHalf.trim();
      }
    }
    
    const sanitizedResponseText = sanitizeStudentFacingText(responseText);
    const responseWithTables = applyTablePlaceholders(sanitizedResponseText, queryResult);
    fullResponse = responseWithTables;
    
    // Extract token usage from response metadata
    // LangChain AIMessage objects store usage in response_metadata.estimatedTokenUsage (ACTUAL LOCATION!)
    // First, try to use captured token usage from callback (most reliable)
    let tokenUsage = null;
    
    // Priority 1: Use token usage captured from callback
    if (capturedTokenUsage) {
      tokenUsage = {
        prompt_tokens: capturedTokenUsage.prompt_tokens || capturedTokenUsage.promptTokens || 0,
        completion_tokens: capturedTokenUsage.completion_tokens || capturedTokenUsage.completionTokens || 0,
        total_tokens: capturedTokenUsage.total_tokens || capturedTokenUsage.totalTokens || 0,
      };
      console.log('✅ Using token usage from callback:', tokenUsage);
    }
    // Priority 2: Check response_metadata.estimatedTokenUsage (ACTUAL LOCATION in LangChain JS!)
    else if (response?.response_metadata?.estimatedTokenUsage) {
      const usage = response.response_metadata.estimatedTokenUsage;
      tokenUsage = {
        prompt_tokens: usage.promptTokens || usage.prompt_tokens || 0,
        completion_tokens: usage.completionTokens || usage.completion_tokens || 0,
        total_tokens: usage.totalTokens || usage.total_tokens || 0,
      };
      console.log('✅ Token usage found in response.response_metadata.estimatedTokenUsage:', tokenUsage);
    }
    // Priority 3: Check response_metadata.token_usage (alternative location)
    else if (response?.response_metadata?.token_usage) {
      const usage = response.response_metadata.token_usage;
      tokenUsage = {
        prompt_tokens: usage.prompt_tokens || usage.promptTokens || 0,
        completion_tokens: usage.completion_tokens || usage.completionTokens || 0,
        total_tokens: usage.total_tokens || usage.totalTokens || 0,
      };
      console.log('✅ Token usage found in response.response_metadata.token_usage:', tokenUsage);
    }
    // Priority 4: Check response_metadata.usage (alternative location)
    else if (response?.response_metadata?.usage) {
      const usage = response.response_metadata.usage;
      tokenUsage = {
        prompt_tokens: usage.prompt_tokens || usage.promptTokens || 0,
        completion_tokens: usage.completion_tokens || usage.completionTokens || 0,
        total_tokens: usage.total_tokens || usage.totalTokens || 0,
      };
      console.log('✅ Token usage found in response.response_metadata.usage:', tokenUsage);
    }
    // 3. Check lc_kwargs.response_metadata.usage (LangChain internal structure)
    else if (response?.lc_kwargs?.response_metadata?.usage) {
      const usage = response.lc_kwargs.response_metadata.usage;
      tokenUsage = {
        prompt_tokens: usage.prompt_tokens || usage.promptTokens || 0,
        completion_tokens: usage.completion_tokens || usage.completionTokens || 0,
        total_tokens: usage.total_tokens || usage.totalTokens || 0,
      };
      console.log('✅ Token usage found in response.lc_kwargs.response_metadata.usage:', tokenUsage);
    }
    // 4. Check direct usage property
    else if (response?.usage) {
      const usage = response.usage;
      tokenUsage = {
        prompt_tokens: usage.prompt_tokens || usage.promptTokens || 0,
        completion_tokens: usage.completion_tokens || usage.completionTokens || 0,
        total_tokens: usage.total_tokens || usage.totalTokens || 0,
      };
      console.log('✅ Token usage found in response.usage:', tokenUsage);
    }
    // 5. Try to access raw response if available
    else if (response?.response_metadata?.raw?.usage) {
      const usage = response.response_metadata.raw.usage;
      tokenUsage = {
        prompt_tokens: usage.prompt_tokens || usage.promptTokens || 0,
        completion_tokens: usage.completion_tokens || usage.completionTokens || 0,
        total_tokens: usage.total_tokens || usage.totalTokens || 0,
      };
      console.log('✅ Token usage found in response.response_metadata.raw.usage:', tokenUsage);
    }
    
    // Debug logging - will help us see what's actually in the response
    if (tokenUsage && tokenUsage.total_tokens > 0) {
      console.log('✅ Token usage extracted:', tokenUsage);
    } else {
      // If we're using LLM (not rule-based), we MUST have token usage
      // If it's missing, this is a problem - tokens are being consumed
      if (selectedModelInfo.id !== MODEL_INFO.ruleBased.id) {
        console.error('❌ ERROR: LLM was used but token usage is missing! Tokens are being consumed but not tracked.');
        console.log('⚠️ No token usage found in response.');
        // Log the full response structure for debugging (but limit size)
        try {
          const responseStr = JSON.stringify(response, null, 2);
          if (responseStr.length < 2000) {
            console.log('Full response structure:', responseStr);
          } else {
            console.log('Response structure (truncated):', {
              type: typeof response,
              keys: response ? Object.keys(response) : [],
              hasResponseMetadata: !!response?.response_metadata,
              responseMetadata: response?.response_metadata ? Object.keys(response.response_metadata) : [],
              responseMetadataFull: response?.response_metadata
            });
          }
        } catch (e) {
          console.log('Could not stringify response:', e.message);
        }
        
        // Try to estimate token usage as fallback (rough estimate)
        // Average: ~4 characters per token, but this is just a rough estimate
        const dashboardContextLength = dashboardData ? JSON.stringify(dashboardData).length : 0;
        const intentContextLength = intentDetails ? JSON.stringify(intentDetails).length : 0;
        const queryResultLength = queryResult ? JSON.stringify(queryResult).length : 0;
        const estimatedInputTokens = Math.ceil(
          (dashboardContextLength + intentContextLength + queryResultLength + newinput.length) / 4
        );
        const estimatedOutputTokens = Math.ceil(fullResponse.length / 4);
        tokenUsage = {
          prompt_tokens: estimatedInputTokens,
          completion_tokens: estimatedOutputTokens,
          total_tokens: estimatedInputTokens + estimatedOutputTokens,
          estimated: true // Mark as estimated
        };
        console.warn('⚠️ Using ESTIMATED token usage as fallback:', tokenUsage);
      }
    }
    
    // Send the full response immediately to minimize perceived latency
    const streamDebugLabel = 'chat-stream-response-duration';
    console.time(streamDebugLabel);
    handleToken(responseWithTables);
    console.timeEnd(streamDebugLabel);

    if (!response) throw new Error('No response from AI model');

    // Save messages to conversation
    // Check if conversation already has these messages to prevent duplicates
    const lastMessage = conversation.messages.length > 0 ? conversation.messages[conversation.messages.length - 1] : null;
    const isDuplicateUser = lastMessage && lastMessage.sender === 'user' && lastMessage.text === message && 
                            (new Date() - new Date(lastMessage.timestamp)) < 5000; // Within 5 seconds
    const isDuplicateAssistant = lastMessage && lastMessage.sender === 'assistant' && lastMessage.text === fullResponse &&
                                  (new Date() - new Date(lastMessage.timestamp)) < 5000; // Within 5 seconds
    
    if (!isDuplicateUser) {
      const userMessage = {
        text: message,
        sender: "user",
        timestamp: new Date(),
      };
      conversation.messages.push(userMessage);
    } else {
      console.warn(`⚠️ Duplicate user message detected, skipping save`);
    }
    
    // Calculate cost for this request (before saving message)
    let requestCost = 0;
    if (tokenUsage && selectedModelInfo.id !== MODEL_INFO.ruleBased.id) {
      requestCost = calculateCost(selectedModelInfo.id, tokenUsage);
      console.log(`💰 Calculated cost for ${selectedModelInfo.id}: $${requestCost.toFixed(5)} (${tokenUsage.total_tokens} tokens)`);
    }
    
    if (!isDuplicateAssistant) {
      const assistantMessage = {
        text: fullResponse,
        sender: "assistant",
        timestamp: new Date(),
        model: selectedModelInfo.label,
        modelId: selectedModelInfo.id,
        tokenUsage: tokenUsage || null, // Store token usage in message (null for rule-based)
        cost: tokenUsage ? requestCost : 0, // Always store cost (0 for rule-based, actual cost for LLM)
      };
      conversation.messages.push(assistantMessage);
    } else {
      console.warn(`⚠️ Duplicate assistant message detected, skipping save`);
    }
    
    // Mark as not new conversation after first message
    if (conversation.isNewConversation) {
      conversation.isNewConversation = false;
    }

    await conversation.save();
    
    // Update user spending and token usage if tokens were used
    if (tokenUsage && tokenUsage.total_tokens > 0 && selectedModelInfo.id !== MODEL_INFO.ruleBased.id) {
      // Reload user to get fresh data and update total_spent and total_tokens_used
      const updatedUser = await User.findById(userId);
      if (updatedUser) {
        const currentSpent = updatedUser.total_spent !== undefined ? updatedUser.total_spent : 0.0;
        const currentTokensUsed = updatedUser.total_tokens_used !== undefined ? updatedUser.total_tokens_used : 0;
        const userSpendingLimit = updatedUser.spending_limit !== undefined ? updatedUser.spending_limit : 5.0;
        
        updatedUser.total_spent = currentSpent + requestCost;
        updatedUser.total_tokens_used = currentTokensUsed + tokenUsage.total_tokens;
        await updatedUser.save();
        
        console.log(`💰 User ${updatedUser.email} cost: $${requestCost.toFixed(5)}, total spent: $${updatedUser.total_spent.toFixed(5)} / $${userSpendingLimit.toFixed(2)}`);
        console.log(`🎫 User ${updatedUser.email} tokens: ${tokenUsage.total_tokens}, total tokens: ${updatedUser.total_tokens_used.toLocaleString()}`);
      }
    }
    
    // console.log(`💾 Saved conversation ${conversation._id}: ${conversation.messages.length} total messages`);
    // console.log(`   - User: "${message.substring(0, 50)}..."`);
    // console.log(`   - Assistant: "${fullResponse.substring(0, 50)}..."`);

    // Always send tokenUsage - null for rule-based, actual value for LLM responses
    // If LLM was used but tokenUsage is missing, we should have estimated it above
    // Also include cost information for user visibility (always include if calculated)
    const responseData = {
      done: true,
      conversationId: conversation._id,
      isNewChat: conversation.isNewConversation,
      timestamp: conversation.createdAt,
      modelId: selectedModelInfo.id,
      modelLabel: selectedModelInfo.label,
      tokenUsage: tokenUsage || null, // Always send tokenUsage (null for rule-based, actual/estimated for LLM)
    };
    
    // Get user's total token usage and token limit for display (always include if user exists)
    const userForDisplay = await User.findById(userId);
    if (userForDisplay) {
      const userSpendingLimit = userForDisplay.spending_limit !== undefined ? userForDisplay.spending_limit : 5.0;
      const userTotalTokensUsed = userForDisplay.total_tokens_used !== undefined ? userForDisplay.total_tokens_used : 0;
      const userTokenLimit = calculateTokenLimit(userSpendingLimit);
      
      responseData.userTokenUsage = {
        totalTokensUsed: userTotalTokensUsed,
        tokenLimit: userTokenLimit,
        remainingTokens: Math.max(0, userTokenLimit - userTotalTokensUsed)
      };
      console.log(`🎫 Sending userTokenUsage in response: ${userTotalTokensUsed.toLocaleString()} / ${userTokenLimit.toLocaleString()} tokens`);
    } else {
      console.warn(`⚠️ User not found for userId: ${userId}, cannot send userTokenUsage`);
    }
    
    // Always include cost information if tokenUsage exists (even if 0, so frontend knows it was calculated)
    if (tokenUsage) {
      responseData.cost = requestCost;
      console.log(`✅ Including cost in response: $${requestCost.toFixed(5)}`);
    } else {
      console.log(`⚠️ No tokenUsage, skipping cost in response`);
    }
    
    res.write(`data: ${JSON.stringify(responseData)}\n\n`);

  } catch (error) {
    console.error(error);
    // Clear any heartbeat intervals on error
    if (heartbeatInterval) {
      clearInterval(heartbeatInterval);
      heartbeatInterval = null;
    }
    res.write(`data: ${JSON.stringify({ error: 'Server error' })}\n\n`);
  } finally {
    // Make sure to clear all heartbeat intervals
    if (heartbeatInterval) {
      clearInterval(heartbeatInterval);
      heartbeatInterval = null;
    }
    res.end();
  }
};

//for widget
export const handleChat = async (req, res) => {
  const { message, conversationId, fileContent } = req.body;

  const userId = '686caedf44f10940597a6748';
  // const userId = req.user._id;//from middleware

  // Set timeout to 2 minutes for long responses
  req.setTimeout(120000); // 2 minutes
  res.setTimeout(120000); // 2 minutes

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    res.write(`data: ${JSON.stringify({ error: 'Invalid message format' })}\n\n`);
    res.end();
    return;
  }

  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key is not configured');
    }
  
    let contextHistory = '';
    let lastMessages = [];
    let conversation = null;

    if (conversationId) {
      conversation = await Conversation.findOne({ _id: conversationId });
      if (conversation?.messages?.length > 0) {
        conversation.messages.forEach(msg => {
          if (msg?.text) {
            msg.text = sanitizeStudentFacingText(msg.text);
          }
        });
        lastMessages = conversation.messages.slice(-5).map(m => `${m.sender}: ${m.text}`);
        contextHistory = lastMessages.join('\n');
      }
    } else {
      conversation = new Conversation({
        userId: userId,
        messages: [],
        isNewConversation: true,
        createdAt: new Date(),
      });
    }

    let fullResponse = '';

    const handleToken = (token) => {
      res.write(`data: ${JSON.stringify({ token })}\n\n`);
      fullResponse += token;
    };

    if (ENABLE_LEGACY_PRECOMPOSED_RESPONSES && precomposedAnswer) {
      selectedModelInfo = MODEL_INFO.ruleBased;
      res.write(`data: ${JSON.stringify({ type: 'model_info', ...selectedModelInfo })}\n\n`);
      const sanitizedPrecomposed = sanitizeStudentFacingText(precomposedAnswer);
      res.write(`data: ${JSON.stringify({ type: 'processing_complete' })}\n\n`);
      for (const char of sanitizedPrecomposed) {
        handleToken(char);
        await new Promise((resolve) => setTimeout(resolve, 5));
      }

      conversation.messages.push(
        {
          text: message,
          sender: "user",
          timestamp: new Date(),
        },
        {
          text: sanitizedPrecomposed,
          sender: "assistant",
          timestamp: new Date(),
          model: selectedModelInfo.label,
          modelId: selectedModelInfo.id,
          tokenUsage: null, // Rule-based responses have no token usage
          cost: 0, // Rule-based responses have no cost
        }
      );

      if (conversation.isNewConversation) {
        conversation.isNewConversation = false;
      }

      await conversation.save();

      res.write(`data: ${JSON.stringify({
        done: true,
        conversationId: conversation._id,
        isNewChat: conversation.isNewConversation,
        timestamp: conversation.createdAt
      })}\n\n`);

      res.end();
      return;
    }

    const newinput = fileContent
      ? `Previous conversation:\n${contextHistory}\n\nFile content:\n${fileContent}\n\nLatest User Message:\n${message}`
      : `Previous conversation:\n${contextHistory}\n\nLatest User Message:\n${message}`;


    res.write(`data: ${JSON.stringify({ type: 'model_info', ...selectedModelInfo })}\n\n`);

    const response = await basicModel.invoke(
      [
        {
          role: "system",
          content: 'You are an AI chatbot assistant for a university community. Your tone should be friendly and helpful—professional but not too formal, and approachable without being too casual. Provide accurate and updated information about the university—including its departments, offices, services, programs, processes, and other relevant details—using the trusted knowledge available to you. Only answer using information contained in the knowledge base and conversation context. If no relevant information is available, simply say you do not have that detail and invite the user to ask something else.'
        },
        {
          role: "user",
          content: newinput
        }
      ]
    );

    // Simulate streaming for non-streaming model
    const responseText2 = typeof response.content === 'string' 
      ? response.content 
      : (Array.isArray(response.content) 
          ? response.content.filter(item => item?.type === "text").map(item => item.text).join("\n\n")
          : "No response generated");
    
    const sanitizedWidgetResponse = sanitizeStudentFacingText(responseText2);
    fullResponse = sanitizedWidgetResponse;
    
    // Stream the response character by character
    for (const char of sanitizedWidgetResponse) {
      handleToken(char);
      await new Promise(resolve => setTimeout(resolve, 5)); // Faster streaming effect
    }

    if (!response) throw new Error('No response from AI model');

    conversation.messages.push(
      {
        text: message,
        sender: "user",
        timestamp: new Date(),
        // role: "user",
      },
      {
        text: fullResponse,
        sender: "assistant",
        timestamp: new Date(),
        model: selectedModelInfo.label,
        modelId: selectedModelInfo.id,
        // role: "assistant",
      }
    );

    await conversation.save();

    res.write(`data: ${JSON.stringify({
      done: true,
      conversationId: conversation._id,
      isNewChat: conversation.isNewConversation,
      timestamp: conversation.createdAt,
      modelId: selectedModelInfo.id,
      modelLabel: selectedModelInfo.label
    })}\n\n`);

  } catch (error) {
    console.error(error);
    res.write(`data: ${JSON.stringify({ error: 'Server error' })}\n\n`);
  } finally {
    res.end();
  }
};

// Handler to fetch a specific conversation by convoId
export const getChatHistoryByConvoId = async (req, res) => {
  try {
    const { convoId } = req.params;
    const userId = req.user._id;//from middleware

    if (!convoId) {
      return res.status(400).json({ error: "Conversation ID is required" });
    }

    const chatHistory = await Conversation.findOne({
      _id: convoId,
      userId: userId,
    });

    if (!chatHistory) {
      // console.log(`⚠️ Chat history not found for convoId: ${convoId}, userId: ${userId}`);
      return res.json({ messages: [], start_time: new Date().toISOString(), createdAt: new Date().toISOString() });
    }

    const messageCount = chatHistory.messages?.length || 0;
    // console.log(`✅ Chat history found: ${messageCount} messages for convoId: ${convoId}`);
    
    // Get user's total token usage and token limit for display
    const user = await User.findById(userId);
    let userTokenUsage = null;
    if (user) {
      const userSpendingLimit = user.spending_limit !== undefined ? user.spending_limit : 5.0;
      const userTotalTokensUsed = user.total_tokens_used !== undefined ? user.total_tokens_used : 0;
      const userTokenLimit = calculateTokenLimit(userSpendingLimit);
      
      userTokenUsage = {
        totalTokensUsed: userTotalTokensUsed,
        tokenLimit: userTokenLimit,
        remainingTokens: Math.max(0, userTokenLimit - userTotalTokensUsed)
      };
    }
    
    // Debug: Log first few messages to verify structure
    // if (messageCount > 0) {
    //   console.log(`📋 Sample messages:`, chatHistory.messages.slice(0, 3).map(m => ({
    //     sender: m.sender,
    //     textPreview: m.text?.substring(0, 50) || 'NO TEXT',
    //     timestamp: m.timestamp
    //   })));
    // }

    return res.json({
      messages: chatHistory.messages || [],
      start_time: chatHistory.createdAt || chatHistory.lastActive,
      createdAt: chatHistory.createdAt || chatHistory.lastActive,
      userTokenUsage: userTokenUsage
    });
  } catch (error) {
    console.error("❌ Error fetching chat history by convoId:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const getAllChatHistoryByUser = async (req, res) => {
  try {
    const userId = req.user._id;//from middleware

    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }

    const chatHistory = await Conversation.find({
      userId,
      retentionPolicy: { $ne: "archive" },
      isDeleted: false,
    }).sort({ createdAt: -1 });

    return res.json(chatHistory || []);
  } catch (error) {
    console.error("❌ Error fetching all chat history for user:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteChatHistoryByConvoId = async (req, res) => {
  try {
    const { convoId } = req.params;
    const userId = req.user._id;//from middleware

    if (!convoId) {
      return res.status(400).json({ error: "Conversation ID is required" });
    }

    // console.log('Attempting to delete conversation:', { convoId, userId });

    // Find conversation without userId check first
    const conversation = await Conversation.findOne({
      _id: convoId,
      userId: userId,
    });

    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    // Add isDeleted flag to the conversation
    conversation.isDeleted = true;
    await conversation.save();

    // console.log(`Conversation ${convoId} marked as deleted successfully`);
    res.json({ message: "Conversation marked as deleted successfully" });
  } catch (error) {
    console.error("Error marking conversation as deleted:", error);
    res.status(500).json({ error: "Internal server error" });
  }

};

const formatScheduleMarkdown = (entries, term, schoolYear) => {
  const header = `Here's your class schedule for Term ${term}${schoolYear ? `, SY ${schoolYear}` : ''}:`;

  const rows = entries.map((entry, index) => {
    const code = entry.course_code || entry.code || 'N/A';
    const section = entry.section || 'N/A';
    const day = entry.day || entry.day_of_week || 'N/A';
    const start = entry.time_start || entry.start_time || '';
    const end = entry.time_end || entry.end_time || '';
    const formattedTime = start && end
      ? `${start.toString().slice(0, 5)} – ${end.toString().slice(0, 5)}`
      : (entry.time || 'N/A');
    const room = entry.room || entry.classroom || 'N/A';
    const instructor = entry.instructor || entry.professor || entry.faculty || '—';

    return `| ${index + 1} | ${code} | ${section} | ${day} | ${formattedTime} | ${room} | ${instructor} |`;
  });

  const table = `| No. | Course Code | Section | Day | Time | Room | Instructor |\n| --- | --- | --- | --- | --- | --- | --- |\n${rows.join('\n')}`;

  return `${header}\n\n${table}`;
};

const findMostRecentTermAndYear = (records = []) => {
  const combos = [];
  for (const record of records) {
    const term = normalizeTermValue(record.term || record.term_number || record.term_name);
    const rawYear = (record.sy || record.school_year || '').replace(/[^0-9]/g, '');
    if (!term) continue;
    combos.push({
      term,
      schoolYear: rawYear || null,
    });
  }

  if (combos.length === 0) return null;

  combos.sort((a, b) => {
    const yearA = a.schoolYear ? Number.parseInt(a.schoolYear, 10) : 0;
    const yearB = b.schoolYear ? Number.parseInt(b.schoolYear, 10) : 0;
    if (yearA !== yearB) return yearB - yearA;
    return Number.parseInt(b.term, 10) - Number.parseInt(a.term, 10);
  });

  return combos[0];
};