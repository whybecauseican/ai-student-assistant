// services/student-data-helpers.js
// Utility helpers for transforming student API data into summaries and metrics

const isObject = (value) => value && typeof value === 'object' && !Array.isArray(value);

const flattenApiPayload = (payload) => {
  let dataToProcess = payload;
  while (Array.isArray(dataToProcess) && dataToProcess.length > 0 && Array.isArray(dataToProcess[0])) {
    dataToProcess = dataToProcess[0];
  }
  return dataToProcess;
};

  const parseNumericValue = (value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^0-9.,-]/g, '').replace(',', '.').trim();
    if (!cleaned) return null;
    const parsed = Number.parseFloat(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

const CGPA_VALUE_KEYS = [
  'cgpa',
  'cumulative_gpa',
  'cummulative_gpa',
  'cumulativeGradePointAverage',
  'cumulative_grade_point_average',
  'overall_gpa',
  'overallGpa',
  'gwa',
  'gpa',
  'cgpa_value',
  'cumulativeGpa',
];

const tryExtractCgpaFromRecord = (record) => {
  if (record === null || record === undefined) return { value: null, text: null };
  if (typeof record === 'number') {
    return { value: Number.isFinite(record) ? record : null, text: null };
  }
  if (typeof record === 'string') {
    const parsed = parseNumericValue(record);
    return { value: parsed, text: record.trim() || null };
  }
  if (typeof record === 'object') {
    for (const key of CGPA_VALUE_KEYS) {
      if (Object.prototype.hasOwnProperty.call(record, key)) {
        const candidate = record[key];
        const parsed = parseNumericValue(candidate);
        if (parsed !== null) {
          return { value: parsed, text: typeof candidate === 'string' ? candidate.trim() : null };
        }
      }
    }
  }
  return { value: null, text: null };
};

export const normalizeCgpaPayload = (rawCgpa) => {
  if (rawCgpa === undefined) return null;
  const flattened = flattenApiPayload(rawCgpa);
  const candidates = Array.isArray(flattened) ? flattened : [flattened];

  for (const candidate of candidates) {
    const { value, text } = tryExtractCgpaFromRecord(candidate);
    if (value !== null || (typeof candidate === 'string' && candidate.trim())) {
      return {
        value,
        text: text || (typeof candidate === 'string' ? candidate.trim() : null),
        payload: candidate,
        source: 'sis_endpoint',
      };
    }
  }

  const fallbackValue = parseNumericValue(flattened);
  const textValue =
    typeof flattened === 'string' && flattened.trim() ? flattened.trim() : null;

  if (fallbackValue === null && !textValue) return null;

  return {
    value: fallbackValue,
    text: textValue,
    payload: flattened,
    source: 'sis_endpoint',
  };
};

export const normalizeStudentInfo = (rawInfo) => {
  const flattened = flattenApiPayload(rawInfo);
  if (Array.isArray(flattened)) {
    return flattened.length > 0 ? flattened[0] : null;
  }
  return isObject(flattened) ? flattened : null;
};

const ensureArray = (maybeArray) => {
  if (!maybeArray) return [];
  if (Array.isArray(maybeArray)) return maybeArray;
  if (isObject(maybeArray)) return [maybeArray];
  return [];
};

const resolveField = (item, candidates = []) => {
  for (const key of candidates) {
    if (!key) continue;
    if (Object.prototype.hasOwnProperty.call(item, key) && item[key] !== undefined && item[key] !== null) {
      return item[key];
    }
  }
  return undefined;
};

const COURSE_CODE_KEYS = ['course_code', 'code', 'subject_code', 'courseCode', 'CourseCode', 'subjectCode'];
const SCHEDULE_CODE_KEYS = [...COURSE_CODE_KEYS];

export const normalizeCurriculum = (rawCurriculum) => {
  const flattened = flattenApiPayload(rawCurriculum);
  return ensureArray(flattened)
    .filter((course) => course && typeof course === 'object')
    .map((course) => {
      if (resolveField(course, COURSE_CODE_KEYS)) {
        return course;
      }
      return { ...course, course_code: course?.course_code || course?.code || course?.subject_code || '' };
    });
};

export const normalizeSchedule = (rawSchedule) => {
  const flattened = flattenApiPayload(rawSchedule);
  return ensureArray(flattened)
    .filter((entry) => entry && typeof entry === 'object')
    .map((entry) => {
      if (resolveField(entry, SCHEDULE_CODE_KEYS)) {
        return entry;
      }
      return { ...entry, course_code: entry?.course_code || entry?.code || entry?.subject_code || '' };
    });
};

const FINAL_GRADE_CODE_KEYS = [...COURSE_CODE_KEYS];
const FINAL_GRADE_SECTION_KEYS = ['section', 'section_code', 'sectionName'];
const FINAL_GRADE_TERM_KEYS = ['term', 'term_number', 'termName'];
const FINAL_GRADE_SY_KEYS = ['sy', 'school_year', 'schoolYear'];
const FINAL_GRADE_VALUE_KEYS = ['grade', 'final_grade', 'grade_value', 'gwa'];

export const normalizeFinalGrades = (rawFinalGrades) => {
  const flattened = flattenApiPayload(rawFinalGrades);
  return ensureArray(flattened)
    .filter((entry) => entry && typeof entry === 'object')
    .map((entry) => ({
      id_number: entry.id_number || entry.student_number || entry.studentId || null,
      course_code:
        resolveField(entry, FINAL_GRADE_CODE_KEYS) ||
        entry.courseCode ||
        entry.subjectCode ||
        '',
      section: resolveField(entry, FINAL_GRADE_SECTION_KEYS) || entry.section || null,
      grade: resolveField(entry, FINAL_GRADE_VALUE_KEYS) ?? entry.grade ?? null,
      term: resolveField(entry, FINAL_GRADE_TERM_KEYS) || entry.term || null,
      sy: resolveField(entry, FINAL_GRADE_SY_KEYS) || entry.sy || null,
      raw: entry,
    }));
};

const TERM_GPA_TERM_KEYS = ['term', 'term_number', 'termName'];
const TERM_GPA_SY_KEYS = ['sy', 'school_year', 'schoolYear'];
const TERM_GPA_TERM_GPA_KEYS = ['term_gpa', 'termGpa', 'gwa', 'tgpa'];
const TERM_GPA_UNIT_LOAD_KEYS = ['unit_load', 'units', 'unitLoad'];
const TERM_GPA_CUM_UNIT_KEYS = ['cumulative_unit_load', 'cumulativeUnitLoad', 'cum_units'];
const TERM_GPA_CUM_GPA_KEYS = ['cumulative_gpa', 'cumulativeGpa', 'overall_gpa'];

export const normalizeTermGpaEntries = (rawTgpa) => {
  const flattened = flattenApiPayload(rawTgpa);
  return ensureArray(flattened)
    .filter((entry) => entry && typeof entry === 'object')
    .map((entry) => ({
      id_number: entry.id_number || entry.student_number || entry.studentId || null,
      term: normalizeTermNumber(resolveField(entry, TERM_GPA_TERM_KEYS) ?? entry.term),
      sy: normalizeSchoolYearDigits(resolveField(entry, TERM_GPA_SY_KEYS) ?? entry.sy),
      termGpa: parseNumericValue(resolveField(entry, TERM_GPA_TERM_GPA_KEYS) ?? entry.term_gpa),
      unitLoad: parseNumericValue(resolveField(entry, TERM_GPA_UNIT_LOAD_KEYS) ?? entry.unit_load),
      cumulativeUnitLoad: parseNumericValue(
        resolveField(entry, TERM_GPA_CUM_UNIT_KEYS) ?? entry.cumulative_unit_load
      ),
      cumulativeGpa: parseNumericValue(
        resolveField(entry, TERM_GPA_CUM_GPA_KEYS) ?? entry.cumulative_gpa
      ),
      raw: entry,
    }))
    .filter((entry) => entry.sy && entry.term !== null);
};

const OCRS_CODE_KEYS = [...COURSE_CODE_KEYS];
const OCRS_SECTION_KEYS = ['section', 'section_code', 'sectionName'];
const OCRS_CATEGORY_KEYS = ['category', 'assessment_type', 'type', 'grade_category'];
const OCRS_NUMBER_KEYS = ['number', 'assessment_number', 'activity_number', 'item_number'];
const OCRS_SCORE_KEYS = ['score', 'points_scored', 'grade', 'points_earned'];
const OCRS_TOTAL_KEYS = ['total_items', 'totalItems', 'max_points', 'max_score', 'total_points'];

export const normalizeOcrsGrades = (rawOcrsGrades) => {
  const flattened = flattenApiPayload(rawOcrsGrades);
  const normalized = ensureArray(flattened)
    .filter((entry) => entry && typeof entry === 'object')
    .map((entry) => ({
      id_number: entry.id_number || entry.student_number || entry.studentId || null,
      courseCode:
        resolveField(entry, OCRS_CODE_KEYS) ||
        entry.courseCode ||
        entry.course_code ||
        entry.subject_code ||
        '',
      section: resolveField(entry, OCRS_SECTION_KEYS) || entry.section || null,
      term: normalizeTermNumber(entry.term),
      sy: normalizeSchoolYearDigits(entry.sy),
      category: resolveField(entry, OCRS_CATEGORY_KEYS) || entry.category || null,
      number: resolveField(entry, OCRS_NUMBER_KEYS) ?? entry.number ?? null,
      score: parseNumericValue(resolveField(entry, OCRS_SCORE_KEYS) ?? entry.score ?? entry.grade),
      totalItems: parseNumericValue(resolveField(entry, OCRS_TOTAL_KEYS) ?? entry.total_items ?? entry.max_score),
      raw: entry,
    }))
    .filter((entry) => entry.sy && entry.term !== null);
  
  console.log(`📊 OCRS normalization: ${flattened.length} raw entries -> ${normalized.length} normalized entries`);
  return normalized;
};

const ATTENDANCE_DATE_KEYS = ['date_of_class', 'date', 'class_date', 'attendance_date'];
const ATTENDANCE_STATUS_KEYS = ['attendance_status', 'status', 'attendance', 'record_status'];

export const normalizeAttendance = (rawAttendance, context = {}) => {
  const flattened = flattenApiPayload(rawAttendance);
  // Extract sy and term from context (they're query parameters, not in response)
  const contextSy = context.sy || context.schoolYear || null;
  const contextTerm = context.term || null;
  
  const normalized = ensureArray(flattened)
    .filter((entry) => entry && typeof entry === 'object')
    .map((entry) => ({
      id_number: entry.id_number || entry.student_number || entry.studentId || null,
      courseCode:
        resolveField(entry, OCRS_CODE_KEYS) ||
        entry.courseCode ||
        entry.course_code ||
        entry.subject_code ||
        '',
      dateOfClass: resolveField(entry, ATTENDANCE_DATE_KEYS) || entry.date_of_class || null,
      attendanceStatus: resolveField(entry, ATTENDANCE_STATUS_KEYS) || entry.attendance_status || null,
      // Use context sy/term if not in entry (API response doesn't include them)
      term: normalizeTermNumber(entry.term || contextTerm),
      sy: normalizeSchoolYearDigits(entry.sy || contextSy),
      raw: entry,
    }))
    // Only filter by dateOfClass - sy and term come from context
    .filter((entry) => entry.dateOfClass);
  
  console.log(`📊 Attendance normalization: ${flattened.length} raw entries -> ${normalized.length} normalized entries (context: sy=${contextSy}, term=${contextTerm})`);
  return normalized;
};

export const formatStudentInfoSummary = (studentInfo) => {
  if (!isObject(studentInfo)) return null;
  const {
    name = '',
    complete_name,
    first_name,
    fname,
    last_name,
    lname,
    degree_name,
    degree,
    program_name,
    course,
    year_level,
    year,
    status,
    enrollment_status,
    section,
  } = studentInfo;

  const fullName =
    complete_name ||
    name ||
    [first_name || fname, last_name || lname].filter(Boolean).join(' ').trim() ||
    null;
  const program = degree_name || degree || program_name || course || null;
  const yearLevel = year_level || year || null;
  const enrollmentStatus = status || enrollment_status || null;

  const details = [
    fullName ? `Name: ${fullName}` : null,
    program ? `Program: ${program}` : null,
    yearLevel ? `Year Level: ${yearLevel}` : null,
    section ? `Section: ${section}` : null,
    enrollmentStatus ? `Status: ${enrollmentStatus}` : null,
  ].filter(Boolean);

  if (details.length === 0) return null;
  return details.join(' • ');
};

const parseNumericGrade = (value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const normalized = String(value).replace(',', '.').trim();
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : null;
};

const parseUnits = (value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const parsed = Number.parseFloat(String(value).trim());
  return Number.isFinite(parsed) ? parsed : null;
};

export const computeGpaMetrics = (courses) => {
  const metrics = {
    totalUnits: 0,
    gradedUnits: 0,
    weightedGradeSum: 0,
    latestTerm: null,
    latestSchoolYear: null,
    hasIncomplete: false,
    hasFailing: false,
    dataPoints: 0,
    termAverages: [],
  };

  if (!Array.isArray(courses) || courses.length === 0) return metrics;

  const termAggregates = new Map();

  const termSorter = (course) => ({
    term: course.term || course.term_number || course.term_name || '',
    sy: course.sy || course.school_year || '',
  });

  let latestTermKey = null;
  let currentYear = null;
  let currentTerm = null;

  courses.forEach((course) => {
    if (!course) return;
    const grade = parseNumericGrade(
      course.grade ??
        course.final_grade ??
        course.final ??
        course.grade_final
    );
    const units = parseUnits(course.units || course.credit || course.credit_units);
    const gradeRemarks = (course.remarks || course.remark || '').toString().toLowerCase();
    const isIncomplete =
      grade === 9 ||
      grade === 9.0 ||
      gradeRemarks.includes('inc') ||
      gradeRemarks.includes('incomplete');
    const isFailing =
      grade === 0 ||
      grade === 0.0 ||
      grade === 0.5 ||
      gradeRemarks.includes('fail');

    if (isIncomplete) metrics.hasIncomplete = true;
    if (isFailing) metrics.hasFailing = true;

    if (units && grade && grade <= 4 && grade >= 0) {
      metrics.weightedGradeSum += grade * units;
      metrics.gradedUnits += units;
      metrics.dataPoints += 1;

      const { term, sy } = termSorter(course);
      const normalizedTerm = (term || '').toString();
      const normalizedSy = (sy || '').toString();
      const termKey = `${normalizedSy || 'Unknown SY'}|${normalizedTerm || 'Unknown Term'}`;
      if (!termAggregates.has(termKey)) {
        termAggregates.set(termKey, {
          term: normalizedTerm || null,
          schoolYear: normalizedSy || null,
          totalUnits: 0,
          gradedUnits: 0,
          weightedGradeSum: 0,
          dataPoints: 0,
        });
      }
      const termStats = termAggregates.get(termKey);
      termStats.weightedGradeSum += grade * units;
      termStats.gradedUnits += units;
      termStats.dataPoints += 1;
      termStats.totalUnits += units;
    }
    if (units) {
      metrics.totalUnits += units;

      if (grade === null || grade === undefined || grade > 4 || grade < 0) {
        const { term, sy } = termSorter(course);
        const normalizedTerm = (term || '').toString();
        const normalizedSy = (sy || '').toString();
        const termKey = `${normalizedSy || 'Unknown SY'}|${normalizedTerm || 'Unknown Term'}`;
        if (!termAggregates.has(termKey)) {
          termAggregates.set(termKey, {
            term: normalizedTerm || null,
            schoolYear: normalizedSy || null,
            totalUnits: 0,
            gradedUnits: 0,
            weightedGradeSum: 0,
            dataPoints: 0,
          });
        }
        const termStats = termAggregates.get(termKey);
        termStats.totalUnits += units;
      }
    }

    const { term, sy } = termSorter(course);
    if (term || sy) {
      const termKey = `${sy || '0000'}-${term || '0'}`;
      const currentKey = metrics.latestSchoolYear && metrics.latestTerm
        ? `${metrics.latestSchoolYear}-${metrics.latestTerm}`
        : null;
      if (!currentKey || termKey > currentKey) {
        if (term) metrics.latestTerm = term;
        if (sy) metrics.latestSchoolYear = sy;
      }
    }
  });

  metrics.cumulativeGpa =
    metrics.gradedUnits > 0 ? Number((metrics.weightedGradeSum / metrics.gradedUnits).toFixed(4)) : null;

  if (termAggregates.size > 0) {
    metrics.termAverages = Array.from(termAggregates.values())
      .map((stats) => ({
        term: stats.term,
        schoolYear: stats.schoolYear,
        totalUnits: Number.isFinite(stats.totalUnits) ? Number(stats.totalUnits.toFixed(4)) : 0,
        gradedUnits: Number.isFinite(stats.gradedUnits) ? Number(stats.gradedUnits.toFixed(4)) : 0,
        weightedGradeSum: Number.isFinite(stats.weightedGradeSum) ? Number(stats.weightedGradeSum.toFixed(4)) : 0,
        dataPoints: stats.dataPoints,
        gwa: stats.gradedUnits > 0 ? Number((stats.weightedGradeSum / stats.gradedUnits).toFixed(4)) : null,
      }))
      .sort((a, b) => {
        const syA = a.schoolYear || '';
        const syB = b.schoolYear || '';
        if (syA !== syB) return syB.localeCompare(syA);
        const termNumA = Number.parseFloat(a.term) || 0;
        const termNumB = Number.parseFloat(b.term) || 0;
        return termNumB - termNumA;
      });

    metrics.currentYear = currentYear;
    metrics.currentTerm = currentTerm;
  }

  if (metrics.cumulativeGpa !== null) {
    metrics.cumLaudeEligible =
      metrics.cumulativeGpa >= 3.4 &&
      metrics.cumulativeGpa <= 3.59 &&
      !metrics.hasIncomplete &&
      !metrics.hasFailing;
    metrics.magnumCumLaudeEligible =
      metrics.cumulativeGpa >= 3.6 &&
      metrics.cumulativeGpa <= 3.79 &&
      !metrics.hasIncomplete &&
      !metrics.hasFailing;
    metrics.summaCumLaudeEligible =
      metrics.cumulativeGpa >= 3.8 &&
      metrics.cumulativeGpa <= 4.0 &&
      !metrics.hasIncomplete &&
      !metrics.hasFailing;
  }

  return metrics;
};

const groupByTermAndSy = (entries) => {
  const groups = {};
  entries.forEach((entry) => {
    if (!entry) return;
    const term = entry.term || entry.term_number || entry.term_name || 'Unknown Term';
    const sy = entry.sy || entry.school_year || 'Unknown SY';
    const key = `${sy} | Term ${term}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(entry);
  });
  return groups;
};

export const formatCurriculumSummary = (courses) => {
  const validCourses = Array.isArray(courses) ? courses : [];
  if (validCourses.length === 0) return null;
  const groups = groupByTermAndSy(validCourses);
  const orderedKeys = Object.keys(groups).sort().reverse();

  const summaries = orderedKeys.slice(0, 3).map((key) => {
    const [sy, termLabel] = key.split(' | ');
    const courseCount = groups[key].length;
    const passedCount = groups[key].filter((course) => {
      const grade = parseNumericGrade(course.grade || course.final_grade || course.final);
      return grade !== null && grade >= 1 && grade <= 4;
    }).length;
    return `${termLabel.trim()} • SY ${sy} • Subjects: ${courseCount} • Passed: ${passedCount}`;
  });

  if (summaries.length === 0) return null;
  return summaries.join('\n');
};

export const formatScheduleSummary = (schedule) => {
  const validSchedule = Array.isArray(schedule) ? schedule : [];
  if (validSchedule.length === 0) return null;
  const groups = groupByTermAndSy(validSchedule);
  const orderedKeys = Object.keys(groups).sort().reverse();

  const lines = orderedKeys.slice(0, 3).map((key) => {
    const [sy, termLabel] = key.split(' | ');
    const entries = groups[key];
    const days = new Set(entries.map((entry) => entry.day || entry.day_of_week).filter(Boolean));
    return `${termLabel.trim()} • SY ${sy} • Classes: ${entries.length} • Days: ${Array.from(days).join(', ') || 'N/A'}`;
  });

  if (lines.length === 0) return null;
  return lines.join('\n');
};

export const buildStudentMetricsContext = ({ studentInfo, curriculum, schedule }) => {
  const infoSummary = formatStudentInfoSummary(studentInfo);
  const curriculumSummary = formatCurriculumSummary(curriculum);
  const scheduleSummary = formatScheduleSummary(schedule);
  const gpaMetrics = computeGpaMetrics(curriculum);

  const sections = [];
  if (infoSummary) {
    sections.push(`👤 STUDENT SNAPSHOT: ${infoSummary}`);
  }
  if (gpaMetrics.cumulativeGpa !== null) {
    const statusFlags = [];
    if (gpaMetrics.hasIncomplete) statusFlags.push('Incomplete grades present');
    if (gpaMetrics.hasFailing) statusFlags.push('Failing grades present');
    const honors = [];
    if (gpaMetrics.summaCumLaudeEligible) honors.push('Summa');
    if (gpaMetrics.magnumCumLaudeEligible) honors.push('Magna');
    if (gpaMetrics.cumLaudeEligible) honors.push('Cum');
    const honorsText = honors.length > 0 ? `Eligible Honors: ${honors.join(', ')}.` : 'No Latin honors eligibility yet.';
    sections.push(
      `📊 GPA SNAPSHOT: Cumulative GPA ${gpaMetrics.cumulativeGpa.toFixed(2)} • Units Counted ${gpaMetrics.gradedUnits}/${gpaMetrics.totalUnits}${
        statusFlags.length ? ` • Alerts: ${statusFlags.join(', ')}` : ''
      }. ${honorsText}`
    );
    if (Array.isArray(gpaMetrics.termAverages) && gpaMetrics.termAverages.length > 0) {
      const termLines = gpaMetrics.termAverages
        .filter((term) => term.gwa !== null)
        .map((term) => {
          const termLabel = term.term ? `Term ${term.term}` : 'Term —';
          const syLabel = term.schoolYear ? `SY ${term.schoolYear}` : 'SY —';
          const gwaLabel = term.gwa !== null ? term.gwa.toFixed(2) : 'N/A';
          return `• ${termLabel} (${syLabel}) → GWA ${gwaLabel} (Units Counted ${term.gradedUnits}/${term.totalUnits})`;
        });
      if (termLines.length > 0) {
        sections.push(`📈 TERM GWA BREAKDOWN:\n${termLines.join('\n')}`);
      }
    }
  }
  if (curriculumSummary) {
    sections.push(`📚 CURRICULUM OVERVIEW:\n${curriculumSummary}`);
  }
  if (scheduleSummary) {
    sections.push(`🗓️ SCHEDULE OVERVIEW:\n${scheduleSummary}`);
  }

  return sections.length > 0 ? `\n\n=== 📌 STUDENT METRICS SUMMARY ===\n${sections.join('\n')}` : '';
};


export const normalizeTermNumber = (value) => {
  if (value === null || value === undefined) return null;
  const str = String(value).toLowerCase().trim();
  if (/first|1st/.test(str)) return 1;
  if (/second|2nd/.test(str)) return 2;
  if (/third|3rd/.test(str)) return 3;
  const numericMatch = str.match(/([1-3])/);
  return numericMatch ? Number.parseInt(numericMatch[1], 10) : Number.parseInt(str, 10) || null;
};

export const normalizeSchoolYearDigits = (value) => {
  if (!value) return null;
  const digits = String(value).replace(/[^0-9]/g, '');
  if (digits.length === 8) return digits;
  if (digits.length === 4) return digits;
  return digits || null;
};

const deriveCourseStatus = (grade, remarksText = '') => {
  const remarks = (remarksText || '').toLowerCase();
  if (grade === null || grade === undefined) {
    if (remarks.includes('progress')) return 'ONGOING';
    if (remarks.includes('drop')) return 'DROPPED';
    if (remarks.includes('inc')) return 'INCOMPLETE';
    return 'UNKNOWN';
  }
  if (grade === 0 || grade === 0.0 || grade === 0.5) return 'FAILED';
  if (grade >= 1 && grade <= 4) return 'PASSED';
  return 'UNKNOWN';
};

export const mapCoursesToGradeEntries = (courses = [], options = {}) => {
  const list = Array.isArray(courses) ? courses : [];
  const currentTerm = normalizeTermNumber(options.currentTerm);
  const currentSy = normalizeSchoolYearDigits(options.currentSy);

  return list
    .filter(Boolean)
    .map((course) => {
      const courseCode =
        course.course_code ||
        course.code ||
        course.subject_code ||
        course.courseCode ||
        course.subjectCode ||
        'N/A';
      const courseName =
        course.course_title ||
        course.course_name ||
        course.name ||
        course.CourseName ||
        'N/A';
      const rawGrade =
        course.grade ??
        course.final_grade ??
        course.final ??
        course.grade_final ??
        course.gradeStatus ??
        null;
      const grade = parseNumericGrade(rawGrade);
      const gradeStatusRaw = resolveGradeStatus(course);
      const sy =
        normalizeSchoolYearDigits(course.sy || course.school_year || course.schoolYear) || 'Unknown';
      const term = normalizeTermNumber(course.term || course.term_number || course.term_name);
      const units = parseUnits(course.course_units ?? course.units ?? course.credit ?? course.credit_units);
      const remarks = course.status || course.remarks || course.remark || '';
      const status = deriveCourseStatus(grade, remarks);

      return {
        courseCode,
        courseName,
        section: course.section || null,
        sy,
        term,
        units,
        grade,
        status,
        gradeStatus: gradeStatusRaw || null,
        isCurrentTerm:
          currentTerm !== null &&
          currentSy !== null &&
          term === currentTerm &&
          normalizeSchoolYearDigits(sy) === currentSy,
      };
    });
};

export const groupGradesByTermSy = (gradesFlat = []) => {
  const byTerm = {};
  const entries = Array.isArray(gradesFlat) ? gradesFlat : [];
  entries.forEach((gradeEntry) => {
    if (!gradeEntry) return;
    const label = `SY ${gradeEntry.sy || 'Unknown'} • Term ${gradeEntry.term ?? '—'}`;
    if (!byTerm[label]) {
      byTerm[label] = [];
    }
    byTerm[label].push(gradeEntry);
  });
  return byTerm;
};

export const findRetakeSubjects = (source = []) => {
  const entries = Array.isArray(source) && source.length > 0 && source[0]?.courseCode
    ? source
    : mapCoursesToGradeEntries(source);

  return entries
    .filter((entry) => entry && (entry.status === 'FAILED' || entry.grade === 0 || entry.grade === 0.5))
    .map((entry) => ({
      courseCode: entry.courseCode,
      courseName: entry.courseName,
      sy: entry.sy,
      term: entry.term,
      lastGrade: entry.grade,
      units: entry.units ?? null,
    }));
};

const toShortTime = (value) => {
  if (value === null || value === undefined) return null;
  const str = value.toString();
  return str.length >= 5 ? str.slice(0, 5) : str;
};

const formatScheduleTime = (entry = {}) => {
  const timeStart = entry.time_start || entry.start_time;
  const timeEnd = entry.time_end || entry.end_time;
  if (timeStart && timeEnd) {
    const start = toShortTime(timeStart);
    const end = toShortTime(timeEnd);
    return `${start} - ${end}`;
  }
  if (entry.time) {
    return entry.time;
  }
  return null;
};

const lowerIncludes = (value, token) =>
  typeof value === 'string' && value.toLowerCase().includes(token);

const isPassingEntry = (entry = {}) => {
  const grade = entry.grade;
  const status = (entry.gradeStatus || '').toLowerCase();
  if (status.includes('pass') || status.includes('credit') || status.includes('completed')) {
    return true;
  }
  if (grade === null || grade === undefined) return false;
  return grade >= 1;
};

const isFailingEntry = (entry = {}) => {
  const status = (entry.gradeStatus || '').toLowerCase();
  if (status.includes('fail')) return true;
  const grade = entry.grade;
  if (grade === null || grade === undefined) return false;
  return grade <= 0.5;
};

const termSyCompare = (syA, termA, syB, termB) => {
  const normalizedSyA = normalizeSchoolYearDigits(syA) || '';
  const normalizedSyB = normalizeSchoolYearDigits(syB) || '';
  if (normalizedSyA !== normalizedSyB) {
    return normalizedSyA.localeCompare(normalizedSyB);
  }
  const normalizedTermA = normalizeTermNumber(termA) || 0;
  const normalizedTermB = normalizeTermNumber(termB) || 0;
  return normalizedTermA - normalizedTermB;
};

const normalizeDayToken = (value) => {
  if (!value) return null;
  const normalized = value.toString().trim().toLowerCase();
  const map = {
    monday: 'M',
    mon: 'M',
    lunes: 'M',
    tuesday: 'T',
    tue: 'T',
    tues: 'T',
    martes: 'T',
    wednesday: 'W',
    wed: 'W',
    miyerkules: 'W',
    thursday: 'TH',
    thu: 'TH',
    thurs: 'TH',
    th: 'TH',
    huwebes: 'TH',
    friday: 'F',
    fri: 'F',
    biyernes: 'F',
    saturday: 'S',
    sat: 'S',
    sabado: 'S',
    sunday: 'SU',
    sun: 'SU',
    linggo: 'SU',
  };
  return map[normalized] || null;
};

const buildCourseMap = (gradesFlat = []) => {
  const map = new Map();
  gradesFlat.forEach((entry) => {
    if (entry?.courseCode) {
      map.set(entry.courseCode, entry);
    }
  });
  return map;
};

const matchesSyTerm = (entrySy, entryTerm, targetSy, targetTerm) => {
  const normalizedSy = normalizeSchoolYearDigits(entrySy);
  const normalizedTerm = normalizeTermNumber(entryTerm);
  return normalizedSy === targetSy && normalizedTerm === targetTerm;
};

const getStatusToken = (entry) => resolveStatusToken(entry?.gradeStatus || '');

const pickMostFrequent = (values = []) => {
  const counter = new Map();
  values
    .map((value) => (value === undefined || value === null ? null : value))
    .filter((value) => value !== null && value !== '')
    .forEach((value) => {
      const key = typeof value === 'string' ? value : JSON.stringify(value);
      counter.set(key, (counter.get(key) || 0) + 1);
    });
  if (counter.size === 0) return null;
  let maxKey = null;
  let maxCount = -1;
  for (const [key, count] of counter.entries()) {
    if (count > maxCount) {
      maxKey = key;
      maxCount = count;
    }
  }
  try {
    return JSON.parse(maxKey);
  } catch (error) {
    return maxKey;
  }
};

const normalizeCourseCode = (value) =>
  value ? value.toString().trim().toUpperCase() : '';

const buildCourseSectionKey = (code, section) =>
  `${normalizeCourseCode(code)}__${(section || '').toString().trim().toUpperCase()}`;

const resolveStatusToken = (value) => {
  if (value === undefined || value === null) return '';
  const token = value.toString().trim().toLowerCase();
  if (!token) return '';
  if (token.includes('active') || token.includes('currently enrolled')) return 'active';
  if (token.includes('future') || token.includes('planned') || token.includes('upcoming')) return 'future';
  if (token.includes('pass')) return 'passed';
  if (token.includes('fail') || token.includes('repeat')) return 'failed';
  if (token.includes('inc')) return 'incomplete';
  if (token.includes('pending')) return 'pending';
  if (token.includes('inactive')) return 'inactive';
  return token;
};

const resolveGradeStatus = (course = {}) => {
  const candidates = [
    course.grade_status,
    course.gradeStatus,
    course.status,
    course.course_status,
    course.grade_status_desc,
    course.gradeStatusDesc,
    course.enrollment_status,
    course.enrollmentStatus,
  ];
  for (const candidate of candidates) {
    if (candidate !== undefined && candidate !== null && candidate !== '') {
      return resolveStatusToken(candidate);
    }
  }
  return '';
};

const resolveCourseCode = (item = {}) => resolveField(item, COURSE_CODE_KEYS) || '';

const resolveCourseTitle = (item = {}) =>
  item.course_title ||
  item.course_name ||
  item.CourseName ||
  item.subject_name ||
  item.subjectName ||
  '';

const hasCourseIdentifier = (item = {}) => {
  const code = resolveCourseCode(item);
  const title = resolveCourseTitle(item);
  return Boolean((code && code.trim()) || (title && title.trim()));
};

export const getActiveCurriculumRows = (curriculumRows = []) => {
  const list = Array.isArray(curriculumRows) ? curriculumRows : [];
  return list.filter(
    (row) => hasCourseIdentifier(row) && resolveGradeStatus(row) === 'active'
  );
};

const mapActiveRowToSubject = (row) => {
  if (!row) return null;
  const courseCode = resolveCourseCode(row) || 'N/A';
  const courseTitle =
    resolveCourseTitle(row) ||
    'N/A';
  const units =
    parseUnits(row.course_units ?? row.units ?? row.credit ?? row.credit_units) ??
    null;
  const section = row.section || row.class_section || row.classSection || null;
  const sy = normalizeSchoolYearDigits(row.sy || row.school_year || row.schoolYear || null);
  const term = normalizeTermNumber(row.term || row.term_number || row.term_name || null);

  return {
    courseCode,
    courseName: courseTitle,
    section,
    units,
    sy,
    term,
    status: (row.grade_status || row.gradeStatus || 'active').toString().trim().toLowerCase(),
  };
};

export const getCurrentActiveSubjects = (dashboardData) => {
  if (!dashboardData) return [];
  const activeRows = getActiveCurriculumRows(dashboardData.curriculum);
  if (activeRows.length > 0) {
    return activeRows.map((row) => mapActiveRowToSubject(row)).filter(Boolean);
  }

  // Fallback to gradesFlat if curriculum data is unavailable
  const gradesFlat = Array.isArray(dashboardData.gradesFlat) ? dashboardData.gradesFlat : [];
  const activeEntries = gradesFlat.filter((entry) => getStatusToken(entry) === 'active');
  if (activeEntries.length === 0) return [];

  const targetSy =
    normalizeSchoolYearDigits(pickMostFrequent(activeEntries.map((entry) => entry.sy))) ||
    normalizeSchoolYearDigits(dashboardData?.meta?.currentSy);
  const targetTerm =
    normalizeTermNumber(pickMostFrequent(activeEntries.map((entry) => entry.term))) ??
    normalizeTermNumber(dashboardData?.meta?.currentTerm);

  const normalizedActive = activeEntries
    .filter((entry) => {
      if (!hasCourseIdentifier(entry)) return false;
      if (targetSy && targetTerm !== null) {
        return matchesSyTerm(entry.sy, entry.term, targetSy, targetTerm);
      }
      return true;
    })
    .map((entry) => ({
      courseCode: entry.courseCode,
      courseName: entry.courseName,
      section: entry.section,
      units: entry.units,
      sy: entry.sy,
      term: entry.term,
      status: entry.gradeStatus || 'active',
    }));

  if (normalizedActive.length > 0) {
    return normalizedActive;
  }

  // Final fallback: derive from schedule if still empty
  return deriveSubjectsFromSchedule(dashboardData);
};

const deriveSubjectsFromSchedule = (dashboardData) => {
  if (!dashboardData) return [];
  const scheduleEntries = getCurrentScheduleEntries(dashboardData);
  if (scheduleEntries.length === 0) return [];
  const gradesFlat = Array.isArray(dashboardData.gradesFlat) ? dashboardData.gradesFlat : [];
  const subjectsByCode = new Map();

  scheduleEntries.forEach((entry) => {
    const normalizedCode = normalizeCourseCode(entry.courseCode);
    if (!normalizedCode && !entry.courseName) return;
    if (subjectsByCode.has(normalizedCode || entry.courseName)) return;
    const curriculumMatch = normalizedCode
      ? gradesFlat.find(
          (grade) => normalizeCourseCode(grade.courseCode) === normalizedCode
        )
      : null;
    subjectsByCode.set(normalizedCode || entry.courseName, {
      courseCode: normalizedCode || curriculumMatch?.courseCode || entry.courseCode || 'N/A',
      courseName: entry.courseName || curriculumMatch?.courseName || 'N/A',
      section: entry.section || curriculumMatch?.section || null,
      units: curriculumMatch?.units ?? entry.units ?? null,
      sy: entry.sy,
      term: entry.term,
      status: curriculumMatch?.gradeStatus || 'active',
    });
  });

  return Array.from(subjectsByCode.values());
};

const dedupeSchedule = (entries = []) => {
  const seen = new Set();
  return entries.filter((entry) => {
    const key = [
      entry.courseCode || '',
      entry.section || '',
      entry.day || '',
      entry.timeStart || '',
      entry.timeEnd || '',
      entry.room || '',
    ].join('|');
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
};

export const getCurrentScheduleEntries = (dashboardData, options = {}) => {
  if (!dashboardData) return [];
  const scheduleEntries = Array.isArray(dashboardData.schedule) ? dashboardData.schedule : [];

  let currentSyDigits = normalizeSchoolYearDigits(dashboardData?.meta?.currentSy);
  let currentTermNumber = normalizeTermNumber(dashboardData?.meta?.currentTerm);

  if (!currentSyDigits || currentTermNumber === null) {
    const latestContext = findMostRecentTermAndYear(scheduleEntries);
    if (latestContext) {
      currentSyDigits =
        normalizeSchoolYearDigits(latestContext.schoolYear) || latestContext.schoolYear || null;
      currentTermNumber =
        normalizeTermNumber(latestContext.term) !== null
          ? normalizeTermNumber(latestContext.term)
          : currentTermNumber;
    }
  }

  if (!currentSyDigits || currentTermNumber === null) return [];

  const normalizedDayFilter = options.day
    ? normalizeDayToken(options.day) || options.day.toString().trim().toUpperCase()
    : null;
  const gradesFlat = Array.isArray(dashboardData.gradesFlat) ? dashboardData.gradesFlat : [];
  const courseMap = buildCourseMap(gradesFlat);

  const filtered = scheduleEntries
    .filter((entry) => {
      const entrySy = normalizeSchoolYearDigits(entry.sy || entry.school_year || entry.schoolYear);
      const entryTerm = normalizeTermNumber(entry.term || entry.term_number || entry.term_name);
      if (!matchesSyTerm(entrySy, entryTerm, currentSyDigits, currentTermNumber)) return false;
      const courseCode =
        entry.course_code ||
        entry.code ||
        entry.subject_code ||
        entry.courseCode ||
        entry.subjectCode ||
        'N/A';
      if (normalizedDayFilter) {
        const entryDay =
          normalizeDayToken(entry.day || entry.day_of_week || entry.dayOfWeek) ||
          (entry.day || '').toString().trim().toUpperCase();
        return entryDay === normalizedDayFilter;
      }
      return true;
    })
    .map((entry) => {
      const courseCode =
        entry.course_code ||
        entry.code ||
        entry.subject_code ||
        entry.courseCode ||
        entry.subjectCode ||
        'N/A';
      const meta = courseMap.get(courseCode) || {};
      const rawStart = entry.time_start || entry.start_time || null;
      const rawEnd = entry.time_end || entry.end_time || null;
      return {
        courseCode,
        courseName: entry.course_title || entry.course_name || meta.courseName || 'N/A',
        section: entry.section || meta.section || null,
        units: meta.units ?? parseUnits(entry.units),
        day: entry.day || entry.day_of_week || entry.dayOfWeek || null,
        timeStart: rawStart,
        timeEnd: rawEnd,
        timeDisplay: formatScheduleTime(entry),
        room: entry.room || entry.classroom || null,
        instructor: entry.instructor || entry.professor || entry.faculty || null,
        sy: currentSyDigits,
        term: currentTermNumber,
      };
    });

  return dedupeSchedule(filtered);
};

export const getSubjectsWithGrade = (dashboardData, targetGrade) => {
  if (!dashboardData) return [];
  const normalizedTarget = Number.parseFloat(targetGrade);
  if (Number.isNaN(normalizedTarget)) return [];
  const gradesFlat = Array.isArray(dashboardData.gradesFlat) ? dashboardData.gradesFlat : [];
  return gradesFlat.filter((entry) => {
    if (entry.grade === null || entry.grade === undefined) return false;
    if (Number(entry.grade).toFixed(2) !== normalizedTarget.toFixed(2)) return false;
    const status = (entry.gradeStatus || '').toLowerCase();
    return status === 'passed' || status === 'credited' || entry.status === 'PASSED';
  });
};

export const getFailedSubjectsNeedingRetake = (dashboardData) => {
  if (!dashboardData) return [];
  const gradesFlat = Array.isArray(dashboardData.gradesFlat) ? dashboardData.gradesFlat : [];
  if (gradesFlat.length === 0) return [];
  const passedEntries = gradesFlat.filter((entry) => isPassingEntry(entry));

  const isRetaken = (failedEntry) => {
    return passedEntries.some(
      (entry) =>
        entry.courseCode === failedEntry.courseCode &&
        termSyCompare(entry.sy, entry.term, failedEntry.sy, failedEntry.term) > 0
    );
  };

  return gradesFlat
    .filter((entry) => isFailingEntry(entry) && entry.courseCode)
    .map((entry) => {
      const alreadyRetaken = isRetaken(entry);
      return {
        courseCode: entry.courseCode,
        courseName: entry.courseName,
        sy: entry.sy,
        term: entry.term,
        grade: entry.grade,
        units: entry.units,
        status: alreadyRetaken ? 'retaken' : 'needs_retake',
        needsRetake: !alreadyRetaken,
      };
    });
};

export const getTermGwaFromTgpa = (dashboardData, sy, term) => {
  if (!dashboardData) return null;
  const syDigits = normalizeSchoolYearDigits(sy);
  const termNumber = normalizeTermNumber(term);
  if (!syDigits || termNumber === null) return null;
  const tgpaEntries = Array.isArray(dashboardData.termGpaRecords)
    ? dashboardData.termGpaRecords
    : [];
  const tgpaMatch = tgpaEntries.find(
    (entry) => entry.sy === syDigits && entry.term === termNumber
  );
  if (tgpaMatch) {
    const gwaValue = tgpaMatch.termGpa ?? null;
    const unitLoadValue = tgpaMatch.unitLoad ?? null;
    const cumulativeGwaValue = tgpaMatch.cumulativeGpa ?? null;
    const cumulativeUnitsValue = tgpaMatch.cumulativeUnitLoad ?? null;

    return {
      sy: syDigits,
      term: termNumber,
      gwa: gwaValue,
      termGpa: gwaValue,
      term_gpa: gwaValue,
      unitLoad: unitLoadValue,
      unit_load: unitLoadValue,
      cumulativeGwa: cumulativeGwaValue,
      cumulative_gwa: cumulativeGwaValue,
      cumulativeUnits: cumulativeUnitsValue,
      cumulative_unit_load: cumulativeUnitsValue,
      cumulativeUnitLoad: cumulativeUnitsValue,
      source: 'sis_tgpa',
    };
  }
  const terms = Array.isArray(dashboardData.gwaByTermDetails)
    ? dashboardData.gwaByTermDetails
    : [];
  const match = terms.find(
    (entry) =>
      normalizeSchoolYearDigits(entry.schoolYear || entry.sy) === syDigits &&
      normalizeTermNumber(entry.term) === termNumber
  );
  if (!match) return null;
  const gwaValue = match.gwa ?? match.termGpa ?? match.term_gpa ?? null;
  const unitLoadValue =
    match.gradedUnits ?? match.totalUnits ?? match.unit_load ?? match.unitLoad ?? null;
  const cumulativeGwaValue =
    match.cumulativeGpa ?? match.cumulative_gpa ?? match.cumulativeGwa ?? null;
  const cumulativeUnitsValue =
    match.cumulativeUnitLoad ??
    match.cumulative_unit_load ??
    match.gradedUnits ??
    match.graded_units ??
    null;

  return {
    sy: syDigits,
    term: termNumber,
    gwa: gwaValue,
    termGpa: gwaValue,
    term_gpa: gwaValue,
    unitLoad: unitLoadValue,
    unit_load: unitLoadValue,
    cumulativeGwa: cumulativeGwaValue,
    cumulative_gwa: cumulativeGwaValue,
    cumulativeUnits: cumulativeUnitsValue,
    cumulative_unit_load: cumulativeUnitsValue,
    cumulativeUnitLoad: cumulativeUnitsValue,
    source: 'computed_from_curriculum',
  };
};

export const getCumulativeGwaSummary = (dashboardData) => {
  if (!dashboardData) return null;
  const metrics = dashboardData.metricsSummary || {};
  const cgpa = dashboardData.cgpa || null;
  const overall =
    (cgpa && cgpa.value !== undefined ? cgpa.value : null) ??
    metrics.cumulativeGpa ??
    dashboardData.gwaOverall ??
    metrics.cumulative_gpa ??
    null;
  const units =
    (cgpa && cgpa.units !== undefined ? cgpa.units : null) ??
    metrics.gradedUnits ??
    metrics.cumulativeUnitLoad ??
    null;
  if (overall === null && units === null) return null;
  return {
    cumulativeGwa: overall,
    cumulative_gwa: overall,
    cumulativeUnits: units,
    cumulative_unit_load: units,
    source:
      (cgpa && cgpa.source) ||
      (cgpa && cgpa.value !== undefined ? 'sis_endpoint' : null) ||
      (metrics ? 'computed_from_curriculum' : null),
    sisValue: cgpa?.sisValue ?? null,
    computedValue: cgpa?.computedValue ?? metrics?.cumulativeGpa ?? null,
  };
};

const filterGradesByStatusSyTerm = (dashboardData, { status, sy, term }) => {
  if (!dashboardData) return [];
  const gradesFlat = Array.isArray(dashboardData.gradesFlat) ? dashboardData.gradesFlat : [];
  const statusToken = status ? status.toLowerCase() : null;
  const syDigits = normalizeSchoolYearDigits(sy);
  const termNumber = normalizeTermNumber(term);

  return gradesFlat.filter((entry) => {
    if (!entry) return false;
    if (statusToken && getStatusToken(entry) !== statusToken) return false;
    if (syDigits && normalizeSchoolYearDigits(entry.sy) !== syDigits) return false;
    if (termNumber !== null && normalizeTermNumber(entry.term) !== termNumber) return false;
    return true;
  });
};

export const getTermSubjectsByStatus = (dashboardData, { sy, term, status = 'passed' }) => {
  const rows = filterGradesByStatusSyTerm(dashboardData, { sy, term, status });
  return rows.map((entry) => ({
    courseCode: entry.courseCode,
    courseName: entry.courseName,
    section: entry.section,
    units: entry.units,
    sy: entry.sy,
    term: entry.term,
    status: entry.gradeStatus || status,
  }));
};

export const getTermSubjectsWithGrades = (dashboardData, { sy, term } = {}) => {
  if (!dashboardData) return [];
  const gradesFlat = Array.isArray(dashboardData.gradesFlat) ? dashboardData.gradesFlat : [];
  const targetSy = normalizeSchoolYearDigits(sy);
  const targetTerm = normalizeTermNumber(term);
  if (!targetSy || targetTerm === null) return [];

  return gradesFlat
    .filter((entry) => entry && matchesSyTerm(entry.sy, entry.term, targetSy, targetTerm))
    .map((entry) => {
      const gradeValue = parseNumericGrade(entry.grade ?? entry.finalGrade ?? entry.gradeFinal);
      const rawGrade =
        entry.grade ?? entry.finalGrade ?? entry.gradeFinal ?? entry.grade_display ?? null;

      return {
        courseCode: entry.courseCode || entry.course_code || null,
        courseName: entry.courseName || entry.course_name || null,
        section: entry.section || null,
        units: entry.units ?? null,
        sy: targetSy,
        term: targetTerm,
        grade: gradeValue,
        gradeText: rawGrade !== null ? rawGrade : gradeValue !== null ? gradeValue.toString() : null,
        status: entry.gradeStatus || entry.status || null,
      };
    })
    .filter((entry) => entry.grade !== null)
    .sort((a, b) => a.grade - b.grade);
};

const matchesTermRange = (sy, term, range) => {
  if (!range) return true;
  const { startSchoolYear, startTerm, endSchoolYear, endTerm } = range;
  if (startSchoolYear && startTerm !== undefined && startTerm !== null) {
    const startCompare = termSyCompare(startSchoolYear, startTerm, sy, term);
    if (startCompare > 0) return false;
  }
  if (endSchoolYear && endTerm !== undefined && endTerm !== null) {
    const endCompare = termSyCompare(sy, term, endSchoolYear, endTerm);
    if (endCompare > 0) return false;
  }
  return true;
};

export const getFinalGradesForContext = (
  dashboardData,
  { sy, term, range, limit = 50 } = {}
) => {
  if (!dashboardData) return [];
  const entries = Array.isArray(dashboardData.finalGrades)
    ? dashboardData.finalGrades
    : [];
  if (entries.length === 0) return [];

  const targetSy = normalizeSchoolYearDigits(sy);
  const targetTerm =
    term !== undefined && term !== null ? normalizeTermNumber(term) : null;

  const filtered = entries.filter((entry) => {
    const entrySy = normalizeSchoolYearDigits(entry.sy);
    const entryTerm = normalizeTermNumber(entry.term);
    if (range && (!entrySy || entryTerm === null)) return false;
    if (range && !matchesTermRange(entrySy, entryTerm, range)) return false;
    if (targetSy && entrySy !== targetSy) return false;
    if (targetTerm !== null && entryTerm !== targetTerm) return false;
    return true;
  });

  const sorted = filtered.sort((a, b) =>
    termSyCompare(a.sy, a.term, b.sy, b.term)
  );

  return sorted.slice(0, limit).map((entry) => ({
    courseCode: entry.course_code,
    section: entry.section,
    grade: entry.grade,
    term: normalizeTermNumber(entry.term),
    sy: normalizeSchoolYearDigits(entry.sy),
  }));
};

export const getTermGradeExtremes = (dashboardData, { sy, term } = {}) => {
  if (!dashboardData) return null;
  const gradesFlat = Array.isArray(dashboardData.gradesFlat) ? dashboardData.gradesFlat : [];
  const targetSy = normalizeSchoolYearDigits(sy);
  const targetTerm = normalizeTermNumber(term);
  if (!targetSy || targetTerm === null) return null;

  const numericEntries = gradesFlat
    .filter((entry) => entry && matchesSyTerm(entry.sy, entry.term, targetSy, targetTerm))
    .map((entry) => {
      const gradeValue = parseNumericGrade(entry.grade ?? entry.finalGrade ?? entry.gradeFinal);
      return {
        courseCode: entry.courseCode || entry.course_code || null,
        courseName: entry.courseName || entry.course_name || null,
        section: entry.section || null,
        grade: gradeValue,
        gradeDisplay:
          entry.grade !== undefined && entry.grade !== null
            ? entry.grade
            : gradeValue !== null
            ? gradeValue.toString()
            : null,
        units: entry.units ?? null,
        remarks: entry.gradeRemarks || entry.remarks || null,
        sy: targetSy,
        term: targetTerm,
      };
    })
    .filter((entry) => entry.grade !== null);

  if (numericEntries.length === 0) return null;

  const sorted = [...numericEntries].sort((a, b) => a.grade - b.grade);
  const lowest = sorted[0];
  const highest = sorted[sorted.length - 1];

  return {
    lowest,
    highest,
    totalSubjects: numericEntries.length,
    sy: targetSy,
    term: targetTerm,
  };
};

export const getOverallTermGpaExtremes = (dashboardData) => {
  if (!dashboardData) return null;
  const rawEntries = Array.isArray(dashboardData.termGpaRecords)
    ? dashboardData.termGpaRecords
    : Array.isArray(dashboardData.gwaByTermDetails)
    ? dashboardData.gwaByTermDetails
    : [];
  if (rawEntries.length === 0) return null;

  const normalized = rawEntries
    .map((entry) => {
      const sy = normalizeSchoolYearDigits(entry.sy || entry.schoolYear);
      const term = normalizeTermNumber(entry.term);
      const termGpa = parseNumericValue(entry.termGpa ?? entry.term_gpa ?? entry.gwa ?? null);
      if (!sy || term === null || termGpa === null) return null;
      return {
        sy,
        term,
        termGpa,
        source: entry.source || null,
      };
    })
    .filter(Boolean);

  if (normalized.length === 0) return null;

  const sorted = [...normalized].sort((a, b) => a.termGpa - b.termGpa);
  return {
    lowest: sorted[0],
    highest: sorted[sorted.length - 1],
    totalTerms: normalized.length,
  };
};

export const getTermGpaRecordsForContext = (
  dashboardData,
  { sy, term, range, limit = 20 } = {}
) => {
  if (!dashboardData) return [];
  const entries = Array.isArray(dashboardData.termGpaRecords)
    ? dashboardData.termGpaRecords
    : [];
  if (entries.length === 0) return [];

  const targetSy = normalizeSchoolYearDigits(sy);
  const targetTerm =
    term !== undefined && term !== null ? normalizeTermNumber(term) : null;

  const filtered = entries.filter((entry) => {
    const entrySy = normalizeSchoolYearDigits(entry.sy);
    const entryTerm = normalizeTermNumber(entry.term);
    if (range && (!entrySy || entryTerm === null)) return false;
    if (range && !matchesTermRange(entrySy, entryTerm, range)) return false;
    if (targetSy && entrySy !== targetSy) return false;
    if (targetTerm !== null && entryTerm !== targetTerm) return false;
    return true;
  });

  const sorted = filtered.sort((a, b) => termSyCompare(a.sy, a.term, b.sy, b.term));

  return sorted.slice(0, limit).map((entry) => {
    const syDigits = normalizeSchoolYearDigits(entry.sy);
    const termNumber = normalizeTermNumber(entry.term);
    const termGpaValue = entry.termGpa ?? null;
    const unitLoadValue = entry.unitLoad ?? null;
    const cumulativeUnitLoadValue = entry.cumulativeUnitLoad ?? null;
    const cumulativeGpaValue = entry.cumulativeGpa ?? null;

    return {
      sy: syDigits,
      term: termNumber,
      termGpa: termGpaValue,
      term_gpa: termGpaValue,
      unitLoad: unitLoadValue,
      unit_load: unitLoadValue,
      cumulativeUnitLoad: cumulativeUnitLoadValue,
      cumulative_unit_load: cumulativeUnitLoadValue,
      cumulativeGpa: cumulativeGpaValue,
      cumulative_gpa: cumulativeGpaValue,
    };
  });
};

export const getScheduleForTerm = (
  dashboardData,
  { sy, term, day, allowedStatuses = ['passed', 'active'] } = {}
) => {
  if (!dashboardData) return [];
  const syDigits = normalizeSchoolYearDigits(sy);
  const termNumber = normalizeTermNumber(term);
  if (!syDigits || termNumber === null) return [];

  const allowed = new Set((allowedStatuses || []).map((s) => s.toLowerCase()));
  const gradesFlat = Array.isArray(dashboardData.gradesFlat) ? dashboardData.gradesFlat : [];
  const scheduleEntries = Array.isArray(dashboardData.schedule) ? dashboardData.schedule : [];
  const courseMap = buildCourseMap(gradesFlat);
  const allowedExactKeys = new Set();
  const allowedCodeOnly = new Set();

  gradesFlat
    .filter(
      (entry) =>
        entry &&
        matchesSyTerm(entry.sy, entry.term, syDigits, termNumber) &&
        (allowed.size === 0 || allowed.has(getStatusToken(entry)))
    )
    .forEach((entry) => {
      allowedExactKeys.add(buildCourseSectionKey(entry.courseCode, entry.section));
      allowedCodeOnly.add(normalizeCourseCode(entry.courseCode));
    });

  const dayFilter = day
    ? normalizeDayToken(day) || day.toString().trim().toUpperCase()
    : null;

  const filtered = scheduleEntries
    .filter((entry) => {
      const entrySy = normalizeSchoolYearDigits(entry.sy || entry.school_year || entry.schoolYear);
      const entryTerm = normalizeTermNumber(entry.term || entry.term_number || entry.term_name);
      if (!matchesSyTerm(entrySy, entryTerm, syDigits, termNumber)) return false;
      const courseCode =
        entry.course_code ||
        entry.code ||
        entry.subject_code ||
        entry.courseCode ||
        entry.subjectCode ||
        'N/A';
      const exactKey = buildCourseSectionKey(courseCode, entry.section);
      const codeOnly = normalizeCourseCode(courseCode);
      if (allowedExactKeys.size > 0 && !allowedExactKeys.has(exactKey) && !allowedCodeOnly.has(codeOnly)) {
        return false;
      }
      if (dayFilter) {
        const entryDay =
          normalizeDayToken(entry.day || entry.day_of_week || entry.dayOfWeek) ||
          (entry.day || '').toString().trim().toUpperCase();
        return entryDay === dayFilter;
      }
      return true;
    })
    .map((entry) => {
      const courseCode =
        entry.course_code ||
        entry.code ||
        entry.subject_code ||
        entry.courseCode ||
        entry.subjectCode ||
        'N/A';
      const meta = courseMap.get(courseCode) || {};
      const rawStart = entry.time_start || entry.start_time || null;
      const rawEnd = entry.time_end || entry.end_time || null;
      return {
        courseCode,
        courseName: entry.course_title || entry.course_name || meta.courseName || 'N/A',
        section: entry.section || meta.section || null,
        units: meta.units ?? parseUnits(entry.units),
        day: entry.day || entry.day_of_week || entry.dayOfWeek || null,
        timeStart: rawStart,
        timeEnd: rawEnd,
        timeDisplay: formatScheduleTime(entry),
        room: entry.room || entry.classroom || null,
        instructor: entry.instructor || entry.professor || entry.faculty || null,
        sy: syDigits,
        term: termNumber,
      };
    });

  return dedupeSchedule(filtered);
};

export const getFutureSubjectsNextTerm = (dashboardData) => {
  if (!dashboardData) return [];
  const currentSyDigits = normalizeSchoolYearDigits(dashboardData?.meta?.currentSy);
  const currentTermNumber = normalizeTermNumber(dashboardData?.meta?.currentTerm);
  if (!currentSyDigits || currentTermNumber === null) return [];

  const gradesFlat = Array.isArray(dashboardData.gradesFlat) ? dashboardData.gradesFlat : [];
  const futureEntries = gradesFlat.filter((entry) => getStatusToken(entry) === 'future');
  if (futureEntries.length === 0) return [];

  const sorted = [...futureEntries].sort((a, b) =>
    termSyCompare(a.sy, a.term, b.sy, b.term)
  );
  const nextGroup = sorted.find(
    (entry) =>
      termSyCompare(entry.sy, entry.term, currentSyDigits, currentTermNumber) > 0
  );
  if (!nextGroup) return [];

  const nextSy = nextGroup.sy;
  const nextTerm = nextGroup.term;

  return sorted
    .filter((entry) => entry.sy === nextSy && entry.term === nextTerm)
    .map((entry) => ({
      courseCode: entry.courseCode,
      courseName: entry.courseName,
      sy: entry.sy,
      term: entry.term,
      units: entry.units,
      status: entry.gradeStatus || 'future',
    }));
};

export const deriveCurrentAcademicPeriod = ({
  studentInfo,
  scheduleData,
  fallbackSy,
  fallbackTerm,
} = {}) => {
  const baseSy =
    normalizeSchoolYearDigits(
      studentInfo?.last_sy_attended ||
        studentInfo?.current_sy ||
        studentInfo?.school_year ||
        fallbackSy
    ) || null;
  const baseTerm =
    normalizeTermNumber(
      studentInfo?.last_term_attended ||
        studentInfo?.current_term ||
        studentInfo?.term ||
        fallbackTerm
    );

  let currentSy = baseSy;
  let currentTerm = baseTerm;

  if (!currentSy || currentTerm === null) {
    const scheduleEntries = Array.isArray(scheduleData) ? scheduleData : [];
    const sorted = [...scheduleEntries]
      .map((entry) => ({
        sy: normalizeSchoolYearDigits(entry.sy || entry.school_year || entry.schoolYear || null),
        term: normalizeTermNumber(entry.term || entry.term_number || entry.term_name || null),
      }))
      .filter((entry) => entry.sy && entry.term !== null)
      .sort((a, b) => {
        if (a.sy !== b.sy) return b.sy.localeCompare(a.sy);
        return b.term - a.term;
      });
    if (sorted.length > 0) {
      currentSy = currentSy || sorted[0].sy;
      currentTerm = currentTerm === null ? sorted[0].term : currentTerm;
    }
  }

  return {
    currentSy: currentSy || fallbackSy || null,
    currentTerm: currentTerm !== null ? currentTerm : fallbackTerm || null,
  };
};



