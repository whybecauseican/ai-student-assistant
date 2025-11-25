import assert from 'node:assert/strict';

import {
  normalizeStudentInfo,
  normalizeCurriculum,
  normalizeSchedule,
  formatStudentInfoSummary,
  formatCurriculumSummary,
  formatScheduleSummary,
  computeGpaMetrics,
  buildStudentMetricsContext,
} from '../services/student-data-helpers.js';

const sampleStudentInfoNested = [[{
  first_name: 'Juan',
  last_name: 'Dela Cruz',
  degree_name: 'BS Information Technology',
  year_level: '3',
  section: 'IT31',
  status: 'Regular',
}]];

const sampleCurriculumNested = [[
  { course_code: 'CMSC101', course_title: 'Intro to Computing', term: '1', sy: '20242025', units: 3, grade: 3.5 },
  { course_code: 'MATH201', course_title: 'Advanced Math', term: '1', sy: '20242025', units: 3, grade: 3.0 },
  { course_code: 'PHYS101', course_title: 'Physics', term: '2', sy: '20242025', units: 3, grade: 2.5 },
  { course_code: 'ENG101', course_title: 'English', term: '2', sy: '20242025', units: 3, grade: 9.0 },
  { course_code: 'CHEM101', course_title: 'Chemistry', term: '2', sy: '20232024', units: 3, grade: 0.5 },
]];

const sampleScheduleNested = [[
  { course_code: 'CMSC101', day: 'M', term: '1', sy: '20242025', time_start: '08:00', time_end: '09:30' },
  { course_code: 'CMSC101', day: 'W', term: '1', sy: '20242025', time_start: '08:00', time_end: '09:30' },
  { course_code: 'MATH201', day: 'T', term: '1', sy: '20242025', time_start: '10:00', time_end: '11:30' },
  { course_code: 'PHYS101', day: 'F', term: '2', sy: '20242025', time_start: '13:00', time_end: '15:00' },
]];

(() => {
  const normalizedInfo = normalizeStudentInfo(sampleStudentInfoNested);
  assert.equal(normalizedInfo.first_name, 'Juan');
  assert.equal(normalizedInfo.section, 'IT31');

  const infoSummary = formatStudentInfoSummary(normalizedInfo);
  assert.ok(infoSummary.includes('Juan Dela Cruz'));
  assert.ok(infoSummary.includes('BS Information Technology'));

  const normalizedCurriculum = normalizeCurriculum(sampleCurriculumNested);
  assert.equal(normalizedCurriculum.length, 5);

  const curriculumSummary = formatCurriculumSummary(normalizedCurriculum);
  assert.ok(curriculumSummary.includes('Term 2'));

  const gpaMetrics = computeGpaMetrics(normalizedCurriculum);
  assert.equal(gpaMetrics.cumulativeGpa.toFixed(2), '2.38');
  assert.equal(gpaMetrics.hasIncomplete, true);
  assert.equal(gpaMetrics.hasFailing, true);
  assert.equal(gpaMetrics.cumLaudeEligible, false);
  assert.ok(Array.isArray(gpaMetrics.termAverages));
  const term1 = gpaMetrics.termAverages.find((term) => term.term === '1' && term.schoolYear === '20242025');
  assert.ok(term1, 'Term 1 SY 20242025 breakdown should exist');
  assert.equal(term1?.gwa?.toFixed(2), '3.25');
  const term2Current = gpaMetrics.termAverages.find((term) => term.term === '2' && term.schoolYear === '20242025');
  assert.ok(term2Current, 'Term 2 SY 20242025 breakdown should exist');
  assert.equal(term2Current?.gwa?.toFixed(2), '2.50');

  const normalizedSchedule = normalizeSchedule(sampleScheduleNested);
  assert.equal(normalizedSchedule.length, 4);

  const scheduleSummary = formatScheduleSummary(normalizedSchedule);
  assert.ok(scheduleSummary.includes('Term 2'));
  assert.ok(scheduleSummary.includes('Days: M, W, T'));

  const metricsContext = buildStudentMetricsContext({
    studentInfo: normalizedInfo,
    curriculum: normalizedCurriculum,
    schedule: normalizedSchedule,
  });
  assert.ok(metricsContext.includes('STUDENT METRICS SUMMARY'));
  assert.ok(metricsContext.includes('Cumulative GPA 2.38'));

  console.log('✅ student-data-helpers smoke test passed.');
})();

