// controllers/chat-controllers/greeting-controller.js
import User from '../../models/user.js';
import {
  normalizeAttendance,
  normalizeOcrsGrades,
  normalizeSchoolYearDigits,
  normalizeTermNumber,
} from '../../services/student-data-helpers.js';
import {
  getStudentAttendance,
  getStudentOcrsGrades,
} from '../../services/external-api-service.js';
import { calculateTokenLimit } from '../../utils/cost-utils.js';
import { getStudentDashboardOrchestrator } from '../../services/student-dashboard-orchestrator.js';

const LOW_OCRS_THRESHOLD = 0.75; // 75%
const MAX_OCRS_ROWS = 3;

const normalizeCourseCode = (value) =>
  value ? value.toString().trim().toUpperCase() : null;

const buildActiveCourseCodeSet = (gradesFlat = [], syDigits, termNumber) => {
  if (!Array.isArray(gradesFlat) || !syDigits || termNumber === null || termNumber === undefined) {
    return new Set();
  }
  const normalizedSy = normalizeSchoolYearDigits(syDigits);
  const normalizedTerm = normalizeTermNumber(termNumber);
  const activeSet = new Set();
  gradesFlat.forEach((entry) => {
    if (!entry) return;
    const entrySy = normalizeSchoolYearDigits(entry.sy);
    const entryTerm = normalizeTermNumber(entry.term);
    const gradeStatus = (entry.gradeStatus || entry.status || '').toLowerCase();
    const isActive =
      gradeStatus.includes('active') ||
      gradeStatus.includes('enrolled') ||
      gradeStatus.includes('ongoing');

    if (
      isActive &&
      entrySy === normalizedSy &&
      entryTerm === normalizedTerm
    ) {
      const code = normalizeCourseCode(entry.courseCode || entry.course_code);
      if (code) {
        activeSet.add(code);
      }
    }
  });
  return activeSet;
};

const filterOcrsEntriesByActiveCourses = (entries = [], activeCodes = new Set()) => {
  if (!Array.isArray(entries) || activeCodes.size === 0) return entries;
  return entries.filter((entry) => {
    const code = normalizeCourseCode(entry.courseCode || entry.course_code);
    return code ? activeCodes.has(code) : false;
  });
};

const formatNumber = (value, decimals = 2) => {
  if (value === null || value === undefined) return null;
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  return numeric.toFixed(decimals);
};

const ensureEightDigitSchoolYear = (syDigits) => {
  if (!syDigits) return null;
  const normalized = syDigits.toString().replace(/\D/g, '');
  if (normalized.length === 8) return normalized;
  if (normalized.length === 4) {
    const startYear = Number.parseInt(normalized, 10);
    if (Number.isNaN(startYear)) return null;
    return `${startYear}${startYear + 1}`;
  }
  return normalized || null;
};

const formatSchoolYearLabel = (syDigits) => {
  const normalized = ensureEightDigitSchoolYear(syDigits);
  if (!normalized || normalized.length < 4) return 'N/A';
  if (normalized.length === 8) {
    return `${normalized.slice(0, 4)}-${normalized.slice(4)}`;
  }
  const start = normalized.slice(0, 4);
  const end = normalized.slice(4);
  return end ? `${start}-${end}` : normalized;
};

const formatTermLabel = (sy, term) => {
  const syLabel = formatSchoolYearLabel(sy) || 'N/A';
  const termLabel = term !== null && term !== undefined ? term : '—';
  return `Term ${termLabel}, SY ${syLabel}`;
};

const buildRetakeStatusMessage = (retakes = []) => {
  if (!Array.isArray(retakes) || retakes.length === 0) {
    return "don't have any subjects flagged for retake this semester — keep it up!";
  }

  const courseNames = retakes
    .slice(0, 3)
    .map(
      (entry) =>
        entry.courseCode ||
        entry.course_code ||
        entry.courseName ||
        entry.course_name ||
        'N/A'
    );
  const remaining = retakes.length - courseNames.length;
  const courseList =
    courseNames.length > 0 ? courseNames.join(', ') + (remaining > 0 ? `, and ${remaining} more` : '') : `${retakes.length} course(s)`;

  return `have ${retakes.length} subject${retakes.length > 1 ? 's' : ''} that may need to be retaken: ${courseList}.`;
};

const summarizeAttendanceCounts = (entries = []) =>
  entries.reduce(
    (acc, entry) => {
      const status = (entry?.attendanceStatus || '').toLowerCase();
      if (status.includes('late')) acc.late += 1;
      if (status.includes('absent') || status.includes('absence')) acc.absent += 1;
      return acc;
    },
    { late: 0, absent: 0 }
  );

const normalizeOcrsAssessments = (entries = []) =>
  (Array.isArray(entries) ? entries : [])
    .map((entry) => {
      const courseCode = entry.courseCode || entry.course_code || 'N/A';
      const category = entry.category || entry.type || 'Assessment';
      const number = entry.number || entry.activityNumber || entry.assessmentNumber || null;
      const totalItems = Number(entry.totalItems);
      const scoreValue = Number(entry.score);
      const hasValidTotal = Number.isFinite(totalItems) && totalItems > 0;
      const hasValidScore = Number.isFinite(scoreValue);
      const percent = hasValidTotal && hasValidScore ? scoreValue / totalItems : null;
      return {
        courseCode,
        label: `${category}${number ? ` ${number}` : ''}`,
        totalItems: hasValidTotal ? totalItems : null,
        score: hasValidScore ? scoreValue : null,
        percent,
      };
    })
    .filter((entry) => entry.courseCode);

const formatOcrsScoreText = (entry) => {
  if (entry.score !== null && entry.totalItems !== null && entry.totalItems > 0) {
    const percentDisplay = entry.percent !== null ? formatNumber(entry.percent * 100, 0) : null;
    return percentDisplay !== null
      ? `${entry.score}/${entry.totalItems} (${percentDisplay}%)`
      : `${entry.score}/${entry.totalItems}`;
  }
  if (entry.score !== null) {
    return `${entry.score}`;
  }
  return 'No score recorded';
};

const buildOcrsAttentionMarkdown = (entries = []) => {
  const lowAssessments = normalizeOcrsAssessments(entries)
    .filter((entry) => {
      if (entry.percent === null) {
        return entry.score === 0 && entry.totalItems !== null && entry.totalItems > 0;
      }
      return entry.percent <= LOW_OCRS_THRESHOLD;
    })
    .sort((a, b) => (a.percent ?? -1) - (b.percent ?? -1))
    .slice(0, MAX_OCRS_ROWS);

  if (lowAssessments.length === 0) {
    return '_No OCRS assessments are currently flagged as low. Keep up the great work!_';
  }

  const rows = lowAssessments.map(
    (entry) => `| ${entry.courseCode} | ${entry.label} | ${formatOcrsScoreText(entry)} |`
  );

  return `| COURSE | ASSESSMENT | SCORE |\n| --- | --- | --- |\n${rows.join('\n')}`;
};

const buildOcrsBestMarkdown = (entries = []) => {
  const bestAssessments = normalizeOcrsAssessments(entries)
    .filter((entry) => entry.percent !== null)
    .sort((a, b) => (b.percent ?? 0) - (a.percent ?? 0))
    .slice(0, MAX_OCRS_ROWS);

  if (bestAssessments.length === 0) {
    return '_Once OCRS scores are recorded, I will highlight your top-performing assessments here._';
  }

  const rows = bestAssessments.map(
    (entry) => `| ${entry.courseCode} | ${entry.label} | ${formatOcrsScoreText(entry)} |`
  );

  return `| COURSE | ASSESSMENT | SCORE |\n| --- | --- | --- |\n${rows.join('\n')}`;
};

const buildScholarshipMessageFromGwa = (gwaValue) => {
  if (gwaValue === null || gwaValue === undefined) {
    return 'I could not find a completed term GWA yet—please check with the registrar for the latest update.';
  }
  if (gwaValue <= 1.25) {
    return 'you are within the Presidential Scholarship range. Outstanding work—keep excelling!';
  }
  if (gwaValue <= 1.75) {
    return 'you are comfortably meeting the Dean’s List scholarship requirement. Maintain this momentum.';
  }
  if (gwaValue <= 2.25) {
    return 'you are above the minimum scholarship retention threshold. Stay consistent to keep your benefits.';
  }
  return 'this puts you below the usual scholarship retention requirement (~2.25), so please coordinate with your adviser to get back on track.';
};

const termSyCompare = (syA, termA, syB, termB) => {
  const normalizedSyA = normalizeSchoolYearDigits(syA) || '';
  const normalizedSyB = normalizeSchoolYearDigits(syB) || '';
  if (normalizedSyA !== normalizedSyB) {
    return normalizedSyA.localeCompare(normalizedSyB);
  }
  const normalizedTermA = normalizeTermNumber(termA) ?? -Infinity;
  const normalizedTermB = normalizeTermNumber(termB) ?? -Infinity;
  return normalizedTermA - normalizedTermB;
};

const getLatestCompletedTermGwa = (dashboardData, currentSy, currentTerm) => {
  if (!dashboardData) return null;
  const rawEntries = Array.isArray(dashboardData.termGpaRecords)
    ? dashboardData.termGpaRecords
    : Array.isArray(dashboardData.gwaByTermDetails)
    ? dashboardData.gwaByTermDetails
    : [];
  if (rawEntries.length === 0) return null;
  const normalizedCurrentSy = normalizeSchoolYearDigits(currentSy);
  const normalizedCurrentTerm = normalizeTermNumber(currentTerm);

  const entries = rawEntries
    .map((entry) => ({
      sy: normalizeSchoolYearDigits(entry.sy || entry.schoolYear),
      term: normalizeTermNumber(entry.term),
      gwa:
        entry.termGpa ??
        entry.term_gpa ??
        entry.gwa ??
        null,
      cumulativeGwa: entry.cumulativeGpa ?? entry.cumulative_gpa ?? null,
    }))
    .filter((entry) => entry.sy && entry.term !== null);

  const filtered = entries.filter((entry) => {
    if (normalizedCurrentSy && normalizedCurrentTerm !== null) {
      return termSyCompare(entry.sy, entry.term, normalizedCurrentSy, normalizedCurrentTerm) < 0;
    }
    return true;
  });

  if (filtered.length === 0) return null;
  filtered.sort((a, b) => termSyCompare(b.sy, b.term, a.sy, a.term));
  return filtered[0];
};

const fetchAttendanceEntries = async (idNumber, sy, term) => {
  if (!idNumber || sy === null || sy === undefined || term === null || term === undefined) {
    return [];
  }
  try {
    const normalizedSy = ensureEightDigitSchoolYear(normalizeSchoolYearDigits(sy) || sy);
    const normalizedTerm = normalizeTermNumber(term);
    if (!normalizedSy || normalizedTerm === null) return [];
    const rawAttendance = await getStudentAttendance(idNumber, { sy: normalizedSy, term: normalizedTerm });
    return normalizeAttendance(rawAttendance, { sy: normalizedSy, term: normalizedTerm });
  } catch (error) {
    console.warn('⚠️ Greeting attendance fetch failed:', error.message);
    return [];
  }
};

const fetchOcrsEntries = async (idNumber, sy, term) => {
  if (!idNumber || sy === null || sy === undefined || term === null || term === undefined) {
    return [];
  }
  try {
    const normalizedSy = ensureEightDigitSchoolYear(normalizeSchoolYearDigits(sy) || sy);
    const normalizedTerm = normalizeTermNumber(term);
    if (!normalizedSy || normalizedTerm === null) return [];
    const rawOcrs = await getStudentOcrsGrades(idNumber, { sy: normalizedSy, term: normalizedTerm });
    return normalizeOcrsGrades(rawOcrs);
  } catch (error) {
    console.warn('⚠️ Greeting OCRS fetch failed:', error.message);
    return [];
  }
};

/**
 * GET /api/chat/greeting
 * Get personalized greeting for the authenticated user with comprehensive student information
 */
export const getPersonalizedGreeting = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);

    // Default greeting
    let greeting = "Hello! 👋 I'm your AI assistant. How can I help you today?";

    // If user has id_number, build comprehensive greeting from normalized student data
    if (user?.id_number) {
      try {
        const dashboardData = await getStudentDashboardOrchestrator(user.id_number);
        const studentInfo = dashboardData?.studentInfo;
        
        if (!studentInfo) {
          console.warn('⚠️ No valid student info found - falling back to default greeting');
        }
        
        if (studentInfo) {
          const firstName = studentInfo.first_name || studentInfo.fname || studentInfo.firstName || '';
          const lastName = studentInfo.last_name || studentInfo.lname || studentInfo.lastName || '';
          const fullName = `${firstName} ${lastName}`.trim();
          const displayName = firstName || fullName || 'there';
          const studentId =
            studentInfo.id_number ||
            studentInfo.student_id ||
            user.display_id_number ||
            user.id_number ||
            '';
          const studentProgram =
            studentInfo.degree_name ||
            studentInfo.degree ||
            studentInfo.program_name ||
            studentInfo.course ||
            '—';
          const yearLevel = studentInfo.year_level || studentInfo.year || studentInfo.yearLevel || '—';
          const section = studentInfo.section || studentInfo.class_section || '—';
          const specialization = studentInfo.specialization || studentInfo.major || '—';

          const currentSyDigits =
            normalizeSchoolYearDigits(
              dashboardData?.meta?.currentSy ||
                studentInfo.current_sy ||
                studentInfo.school_year ||
                studentInfo.sy
            ) || null;
          const currentTermNumber =
            normalizeTermNumber(
              dashboardData?.meta?.currentTerm ||
                studentInfo.current_term ||
                studentInfo.term ||
                null
            ) ?? null;

          const [attendanceEntries, ocrsEntriesRaw] = await Promise.all([
            fetchAttendanceEntries(user.id_number, currentSyDigits, currentTermNumber),
            fetchOcrsEntries(user.id_number, currentSyDigits, currentTermNumber),
          ]);
          const activeCourseCodes = buildActiveCourseCodeSet(
            dashboardData?.gradesFlat,
            currentSyDigits,
            currentTermNumber
          );
          const ocrsEntries = filterOcrsEntriesByActiveCourses(ocrsEntriesRaw, activeCourseCodes);
          const attendanceSummary = summarizeAttendanceCounts(attendanceEntries);
          const hasAttendanceData = attendanceEntries.length > 0;
          const lateDisplay = hasAttendanceData ? attendanceSummary.late : 'N/A';
          const absentDisplay = hasAttendanceData ? attendanceSummary.absent : 'N/A';
          const retakeSubjects = Array.isArray(dashboardData?.retakes) ? dashboardData.retakes : [];
          const retakeMessage = buildRetakeStatusMessage(retakeSubjects);
          const ocrsLowList = buildOcrsAttentionMarkdown(ocrsEntries);
          const ocrsHighList = buildOcrsBestMarkdown(ocrsEntries);

          const cgpaValue =
            (dashboardData?.cgpa && dashboardData.cgpa.value !== undefined
              ? dashboardData.cgpa.value
              : null) ??
            dashboardData?.metricsSummary?.cumulativeGpa ??
            dashboardData?.gwaOverall ??
            null;
          const cgpaDisplay = formatNumber(cgpaValue, 2) || 'N/A';
          const latestTermGwa = getLatestCompletedTermGwa(
            dashboardData,
            currentSyDigits,
            currentTermNumber
          );
          const latestTermGwaValue = latestTermGwa?.gwa ?? null;
          const latestTermGwaDisplay = formatNumber(latestTermGwaValue, 2) || 'N/A';
          const latestTermLabel = latestTermGwa ? formatTermLabel(latestTermGwa.sy, latestTermGwa.term) : null;
          const ongoingTermNotice =
            currentSyDigits && currentTermNumber !== null
              ? `Since Term ${currentTermNumber} of SY ${formatSchoolYearLabel(currentSyDigits)} is still ongoing, its GWA will be available once grades are finalized.`
              : '';

          const syLabel = formatSchoolYearLabel(currentSyDigits);
          const termLabel = currentTermNumber !== null ? currentTermNumber : '—';
          const studentIdDisplay = studentId || 'N/A';

          const greetingLines = [
            `Hey ${displayName}! Welcome to the Student Chatbot — I'm your AI assistant.`,
            '',
            `Your Student ID: **${studentIdDisplay}**.`,
            `You're currently enrolled in **${studentProgram}** with specialization in **${specialization}**, Section **${section}**, Year **${yearLevel}**.`,
            '',
            `Great job! I can see you ${retakeMessage}`,
            '',
            `You currently have **${lateDisplay}** late and **${absentDisplay}** absence/s recorded for Term ${termLabel}, SY ${syLabel}.`,
            '',
            `📘 **OCRS Performance Summary**`,
            `Here are the assessments that need your attention:`,
            `${ocrsLowList}`,
            '',
            `⭐ **Best-Performing Assessments**`,
            `${ocrsHighList}`,
            '',
            `Cumulative CGPA: **${cgpaDisplay}**.`,
            latestTermLabel
              ? `Latest completed term (${latestTermLabel}) GWA: **${latestTermGwaDisplay}**`
              : 'No completed term GWA is available yet.',
            ongoingTermNotice ? `${ongoingTermNotice}` : '',
            '',
            `I’m here to guide you through your subjects, performance, and progress.`,
            `What would you like to check first?`,
          ];
          
          greeting = greetingLines.join('\n');
        }
      } catch (error) {
        console.error(
          `❌ Error fetching student data for greeting - User: ${user.email} (id_number: ${user.id_number}):`,
          error.message
        );
        console.error('❌ Error stack:', error.stack);
        // Continue with default greeting if fetch fails
      }
    }

    // Get user's total token usage and token limit for display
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

    res.status(200).json({
      success: true,
      greeting: greeting,
      userTokenUsage: userTokenUsage
    });
  } catch (error) {
    console.error('❌ Error generating greeting:', error);
    // Return default greeting on error
    // Try to get user token usage even on error
    let userTokenUsage = null;
    try {
      const userId = req.user?._id;
      if (userId) {
        const user = await User.findById(userId);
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
      }
    } catch (tokenError) {
      console.error('Error getting user token usage:', tokenError);
    }

    res.status(200).json({
      success: true,
      greeting: "Hello! 👋 I'm your AI assistant. How can I help you today?",
      userTokenUsage: userTokenUsage
    });
  }
};
