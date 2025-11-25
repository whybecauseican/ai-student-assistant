import User from '../../models/user.js';
import { basicModel } from '../../services/llm.js';
import {
  getCachedStudentData,
  setCachedStudentData,
} from '../../services/student-data-cache.js';
import {
  getStudentInfo,
  getStudentCurriculum,
  getStudentSchedule,
} from '../../services/external-api-service.js';
import {
  normalizeStudentInfo,
  normalizeCurriculum,
  normalizeSchedule,
  computeGpaMetrics,
} from '../../services/student-data-helpers.js';
import { sanitizeStudentFacingText } from '../../utils/text-utils.js';

const FALLBACK_DATE = 'To be announced';

const normalizeTermValue = (value) => {
  if (!value) return null;
  const str = String(value).toLowerCase();
  if (/(first|1st|term\s*1|trimester\s*1)/.test(str)) return '1';
  if (/(second|2nd|term\s*2|trimester\s*2)/.test(str)) return '2';
  if (/(third|3rd|term\s*3|trimester\s*3)/.test(str)) return '3';
  const numericMatch = str.match(/([1-3])/);
  return numericMatch ? numericMatch[1] : null;
};

const extractJsonObject = (text) => {
  if (!text) return null;
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch (error) {
    return null;
  }
};

const formatSchoolYearLabel = (value) => {
  if (!value) return null;
  const digits = String(value).replace(/[^0-9]/g, '');
  if (digits.length === 8) {
    const first = digits.slice(0, 4);
    const second = digits.slice(4);
    return `${first}-${second}`;
  }
  return String(value);
};

const determineCurrentTermContext = (studentInfo, curriculum, schedule) => {
  const normalizedSchedule = normalizeSchedule(schedule);
  const normalizedCurriculum = normalizeCurriculum(curriculum);

  const pickLatestFromEntries = (entries) => {
    if (!Array.isArray(entries) || entries.length === 0) return null;
    const sorted = [...entries].sort((a, b) => {
      const syA = (a.sy || a.school_year || '').replace(/[^0-9]/g, '');
      const syB = (b.sy || b.school_year || '').replace(/[^0-9]/g, '');
      if (syA !== syB) {
        return syB.localeCompare(syA);
      }
      const termA = normalizeTermValue(a.term || a.term_number || a.term_name) || '';
      const termB = normalizeTermValue(b.term || b.term_number || b.term_name) || '';
      return termB.localeCompare(termA);
    });
    const latest = sorted[0];
    return {
      term: normalizeTermValue(latest.term || latest.term_number || latest.term_name) ||
        normalizeTermValue(latest.term_label),
      schoolYear: (latest.sy || latest.school_year || latest.schoolYear || '').replace(/[^0-9]/g, ''),
    };
  };

  const scheduleContext = pickLatestFromEntries(normalizedSchedule);
  if (scheduleContext?.term || scheduleContext?.schoolYear) {
    return scheduleContext;
  }

  const gpaMetrics = computeGpaMetrics(normalizedCurriculum);
  if (gpaMetrics.latestTerm || gpaMetrics.latestSchoolYear) {
    return {
      term: normalizeTermValue(gpaMetrics.latestTerm),
      schoolYear: (gpaMetrics.latestSchoolYear || '').replace(/[^0-9]/g, ''),
    };
  }

  if (studentInfo) {
    return {
      term: normalizeTermValue(studentInfo.term || studentInfo.term_number || studentInfo.term_name),
      schoolYear: (studentInfo.school_year || studentInfo.sy || '').replace(/[^0-9]/g, ''),
    };
  }

  return { term: null, schoolYear: null };
};

const fetchStudentData = async (userId, user) => {
  const cached = getCachedStudentData(userId);
  if (cached) {
    setCachedStudentData(userId, cached);
    return cached;
  }

  if (!user?.id_number) {
    return {
      studentInfo: null,
      curriculumData: [],
      scheduleData: [],
    };
  }

  const [studentInfoData, curriculumDataResult, scheduleDataResult] = await Promise.allSettled([
    getStudentInfo(user.id_number),
    getStudentCurriculum(user.id_number),
    getStudentSchedule(user.id_number),
  ]);

  const studentInfo =
    studentInfoData.status === 'fulfilled'
      ? normalizeStudentInfo(studentInfoData.value)
      : null;
  const curriculumData =
    curriculumDataResult.status === 'fulfilled'
      ? normalizeCurriculum(curriculumDataResult.value)
      : [];
  const scheduleData =
    scheduleDataResult.status === 'fulfilled'
      ? normalizeSchedule(scheduleDataResult.value)
      : [];

  const payload = {
    studentInfo,
    curriculumData,
    scheduleData,
  };
  setCachedStudentData(userId, payload);
  return payload;
};

const queryAcademicCalendarMilestones = async ({ term, schoolYear }) => {
  const termLabel = term ? `Term ${term}` : 'the current term';
  const schoolYearLabel = schoolYear ? `School Year ${formatSchoolYearLabel(schoolYear)}` : 'the current school year';

  const systemPrompt = `You are an academic calendar assistant. You MUST return ONLY valid JSON. Use the university knowledge base via the file_search tool to confirm official academic calendar dates. Respond with a JSON object containing the keys "start_of_classes", "midterm_week", "finals_week", and "end_of_term". Each value must be a concise, human-readable date range (e.g., "September 2, 2025" or "October 21–25, 2025"). If you cannot verify a date with the knowledge base, set that value to "To be announced". Do not include any Markdown, explanations, or additional text.`;

  const userPrompt = `Provide the official university academic calendar milestones for ${termLabel} of ${schoolYearLabel}. Focus on undergraduate schedules.`;

  const response = await basicModel.invoke([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ]);

  const rawContent = typeof response.content === 'string'
    ? response.content
    : Array.isArray(response.content)
      ? response.content.filter((item) => item?.type === 'text').map((item) => item.text).join('\n')
      : '';

  const parsed = extractJsonObject(rawContent);
  if (!parsed || typeof parsed !== 'object') {
    return {
      start_of_classes: FALLBACK_DATE,
      midterm_week: FALLBACK_DATE,
      finals_week: FALLBACK_DATE,
      end_of_term: FALLBACK_DATE,
    };
  }

  return {
    start_of_classes: parsed.start_of_classes || FALLBACK_DATE,
    midterm_week: parsed.midterm_week || FALLBACK_DATE,
    finals_week: parsed.finals_week || FALLBACK_DATE,
    end_of_term: parsed.end_of_term || FALLBACK_DATE,
  };
};

export const getAcademicCalendarIntro = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const { studentInfo, curriculumData, scheduleData } = await fetchStudentData(userId, user);

    const firstName =
      studentInfo?.first_name ||
      studentInfo?.fname ||
      (studentInfo?.name ? studentInfo.name.split(' ')[0] : null);
    const lastName =
      studentInfo?.last_name ||
      studentInfo?.lname ||
      (studentInfo?.name ? studentInfo.name.split(' ').slice(1).join(' ') : '');
    const studentName = [firstName, lastName].filter(Boolean).join(' ').trim() || firstName || 'there';

    const studentId =
      user.display_id_number ||
      studentInfo?.id_number ||
      studentInfo?.student_id ||
      user.id_number ||
      'Not available';

    const programName =
      studentInfo?.degree_name ||
      studentInfo?.degree ||
      studentInfo?.program_name ||
      studentInfo?.course ||
      'your university program';

    const yearLevel =
      studentInfo?.year_level ||
      studentInfo?.year ||
      '—';

    const { term, schoolYear } = determineCurrentTermContext(studentInfo, curriculumData, scheduleData);
    const currentTerm = term || '—';
    const currentSy = formatSchoolYearLabel(schoolYear) || '—';

    const milestones = await queryAcademicCalendarMilestones({ term, schoolYear });

    const introMessage = [
      `Hey **${studentName}**! Welcome to the **Academic Calendar Assistant** — I'm your AI guide for term schedules, holidays, and academic events.`,
      '',
      `**Your Student ID:** ${studentId}`,
      `You're currently enrolled in **${programName}**, Year **${yearLevel}**.`,
      `We're now in **Term ${currentTerm}** of **School Year ${currentSy}**. I can help you stay on top of important dates.`,
      '',
      `Here’s what’s coming up soon based on the academic calendar:`,
      `📅 **Start of Classes:** ${milestones.start_of_classes}`,
      `📝 **Midterm Week:** ${milestones.midterm_week}`,
      `📖 **Finals Week:** ${milestones.finals_week}`,
      `🎉 **End of Term:** ${milestones.end_of_term}`,
      '',
      `Don’t forget to also check for **enrollment schedules**, **grade encoding periods**, and **official holidays** — I can show those too!`,
      '',
      `My goal is to make sure you never miss an important date. Whether you need to check **term timelines**, **exam periods**, **breaks**, or **special announcements**, I’ve got you covered.`,
      '',
      `Let’s make this term productive and organized.`,
      `So, what would you like to check first — **exam schedules**, **term start and end dates**, or **holiday breaks**?`,
    ].join('\n');

    res.status(200).json({
      success: true,
      message: sanitizeStudentFacingText(introMessage),
    });
  } catch (error) {
    console.error('❌ Error generating academic calendar intro:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to generate academic calendar introduction at this time.',
    });
  }
};


