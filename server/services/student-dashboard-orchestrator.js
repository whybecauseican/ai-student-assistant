import { callExternalStudentAPI } from "./external-api-service.js";
import {
  normalizeStudentInfo,
  normalizeCurriculum,
  normalizeSchedule,
  normalizeFinalGrades,
  normalizeTermGpaEntries,
  computeGpaMetrics,
  mapCoursesToGradeEntries,
  groupGradesByTermSy,
  findRetakeSubjects,
  deriveCurrentAcademicPeriod,
  normalizeSchoolYearDigits,
  normalizeTermNumber,
  getActiveCurriculumRows,
  normalizeCgpaPayload,
} from "./student-data-helpers.js";

const SIS_ENDPOINTS = {
  info: "stud_info_ai",
  curriculum: "students_curriculum_with_grades_ai",
  schedule: "schedule_ai",
  cgpa: "get_cgpa_ai",
  finalGrades: "get_grades_ai",
  termGpa: "get_tgpa_ai",
};

const describeValue = (result) => {
  if (!result) return null;
  if (result.status === "fulfilled") {
    const value = result.value;
    if (Array.isArray(value)) return { status: "fulfilled", count: value.length };
    return { status: "fulfilled", count: value ? 1 : 0 };
  }
  return {
    status: "rejected",
    error: result.reason?.message || String(result.reason),
  };
};

export async function getStudentDashboardOrchestrator(id_number) {
  if (!id_number) return null;

  const [infoRes, curriculumRes, scheduleRes, cgpaRes, finalGradesRes, termGpaRes] = await Promise.allSettled([
    callExternalStudentAPI(SIS_ENDPOINTS.info, id_number),
    callExternalStudentAPI(SIS_ENDPOINTS.curriculum, id_number),
    callExternalStudentAPI(SIS_ENDPOINTS.schedule, id_number),
    callExternalStudentAPI(SIS_ENDPOINTS.cgpa, id_number),
    callExternalStudentAPI(SIS_ENDPOINTS.finalGrades, id_number),
    callExternalStudentAPI(SIS_ENDPOINTS.termGpa, id_number),
  ]);

  const studentInfo =
    infoRes.status === "fulfilled" ? normalizeStudentInfo(infoRes.value) : null;
  const curriculumData =
    curriculumRes.status === "fulfilled" ? normalizeCurriculum(curriculumRes.value) : [];
  const scheduleData =
    scheduleRes.status === "fulfilled" ? normalizeSchedule(scheduleRes.value) : [];

  const finalGradesData =
    finalGradesRes.status === "fulfilled"
      ? normalizeFinalGrades(finalGradesRes.value)
      : [];

  const termGpaRecords =
    termGpaRes.status === "fulfilled"
      ? normalizeTermGpaEntries(termGpaRes.value)
      : [];

  const cgpaNormalized =
    cgpaRes.status === "fulfilled" ? normalizeCgpaPayload(cgpaRes.value) : null;

  const metrics =
    Array.isArray(curriculumData) && curriculumData.length > 0
      ? computeGpaMetrics(curriculumData)
      : null;

  const computedCumulativeGpa = metrics?.cumulativeGpa ?? null;
  const sisCgpaValue =
    cgpaNormalized && cgpaNormalized.value !== undefined && cgpaNormalized.value !== null
      ? cgpaNormalized.value
      : null;
  const gwaOverall = sisCgpaValue ?? computedCumulativeGpa ?? null;
  const gwaByTerm = {};
  const gwaByTermDetails = [];
  const seenTermKeys = new Set();
  const hasSisTermGpa = termGpaRecords.length > 0;

  termGpaRecords.forEach((record) => {
    const key = `${record.sy || "Unknown"}-T${record.term ?? "?"}`;
    seenTermKeys.add(key);
    gwaByTerm[key] = record.termGpa ?? null;
    gwaByTermDetails.push({
      schoolYear: record.sy,
      term: record.term,
      gwa: record.termGpa ?? null,
      gradedUnits: record.unitLoad ?? null,
      cumulativeGpa: record.cumulativeGpa ?? null,
      cumulativeUnitLoad: record.cumulativeUnitLoad ?? null,
      source: "sis_tgpa",
    });
  });

  if (!hasSisTermGpa && metrics?.termAverages) {
    metrics.termAverages.forEach((term) => {
      const key = `${term.schoolYear || "Unknown"}-T${term.term || "?"}`;
      if (!seenTermKeys.has(key)) {
        gwaByTerm[key] = term.gwa ?? null;
        gwaByTermDetails.push({
          schoolYear: term.schoolYear || "Unknown",
          term: term.term,
          gwa: term.gwa ?? null,
          gradedUnits: term.gradedUnits ?? null,
          cumulativeGpa: term.cumulativeGpa ?? null,
          cumulativeUnitLoad: term.cumulativeUnitLoad ?? null,
          source: "computed_from_curriculum",
        });
      }
    });
  }

  let academicContext = deriveCurrentAcademicPeriod({
    studentInfo,
    scheduleData,
    fallbackSy: metrics?.latestSchoolYear || null,
    fallbackTerm: metrics?.latestTerm || null,
  });
  let currentSy = academicContext.currentSy;
  let currentTerm = academicContext.currentTerm;

  const activeCurriculumRows = getActiveCurriculumRows(curriculumData);
  if (activeCurriculumRows.length > 0) {
    const activeSy = normalizeSchoolYearDigits(
      activeCurriculumRows[0].sy || activeCurriculumRows[0].school_year
    );
    const activeTerm = normalizeTermNumber(activeCurriculumRows[0].term);
    if (activeSy) currentSy = activeSy;
    if (activeTerm !== null) currentTerm = activeTerm;
  }

  let gradesFlat = mapCoursesToGradeEntries(curriculumData, {
    currentSy,
    currentTerm,
  });

  const activeEntries = gradesFlat.filter(
    (entry) => (entry?.gradeStatus || "").toLowerCase() === "active"
  );
  if (activeEntries.length > 0) {
    const activeSy = normalizeSchoolYearDigits(activeEntries[0].sy);
    const activeTerm = normalizeTermNumber(activeEntries[0].term);
    const shouldOverrideSy = activeSy && activeSy !== currentSy;
    const shouldOverrideTerm = activeTerm !== null && activeTerm !== currentTerm;
    if (shouldOverrideSy || shouldOverrideTerm) {
      currentSy = activeSy || currentSy;
      currentTerm = activeTerm ?? currentTerm;
      gradesFlat = mapCoursesToGradeEntries(curriculumData, {
        currentSy,
        currentTerm,
      });
    }
  }
  const gradesByTerm = groupGradesByTermSy(gradesFlat);
  const retakes = findRetakeSubjects(gradesFlat);
  const metricsSummary =
    metrics || cgpaNormalized
      ? {
          cumulativeGpa: sisCgpaValue ?? computedCumulativeGpa ?? null,
          gradedUnits: metrics?.gradedUnits ?? null,
          totalUnits: metrics?.totalUnits ?? null,
          cumulativeUnitLoad: metrics?.gradedUnits ?? null,
          source: sisCgpaValue !== null
            ? "sis_endpoint"
            : metrics
            ? "computed_from_curriculum"
            : null,
        }
      : null;

  const cgpa = cgpaNormalized || computedCumulativeGpa !== null
    ? {
        value: sisCgpaValue ?? computedCumulativeGpa ?? null,
        sisValue: sisCgpaValue,
        computedValue: computedCumulativeGpa ?? null,
        text: cgpaNormalized?.text ?? null,
        source: sisCgpaValue !== null
          ? "sis_endpoint"
          : computedCumulativeGpa !== null
          ? "computed_from_curriculum"
          : null,
        payload: cgpaNormalized?.payload ?? null,
      }
    : null;

  return {
    id_number,
    meta: {
      hasStudentInfo: !!studentInfo,
      hasCurriculum: Array.isArray(curriculumData) && curriculumData.length > 0,
      hasSchedule: Array.isArray(scheduleData) && scheduleData.length > 0,
      hasFinalGrades: Array.isArray(finalGradesData) && finalGradesData.length > 0,
      hasTermGpa: Array.isArray(termGpaRecords) && termGpaRecords.length > 0,
      currentSy: currentSy || null,
      currentTerm: currentTerm || null,
      fetchStatus: {
        studentInfo: describeValue(infoRes),
        curriculum: describeValue(curriculumRes),
        schedule: describeValue(scheduleRes),
        cgpa: describeValue(cgpaRes),
        finalGrades: describeValue(finalGradesRes),
        termGpa: describeValue(termGpaRes),
      },
    },
    studentInfo,
    curriculum: curriculumData,
    schedule: scheduleData,
    finalGrades: finalGradesData,
    termGpaRecords,
    gwaOverall,
    gwaByTerm,
    gwaByTermDetails,
    metricsSummary,
    gradesByTerm,
    retakes,
    gradesFlat,
    cgpa,
  };
}


