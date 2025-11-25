// controllers/export-controllers/export-controller.js
import { 
  getStudentCurriculum, 
  getStudentInfo, 
  getStudentSchedule 
} from '../../services/external-api-service.js';
import { 
  generateCurriculumExcel, 
  generateCompleteStudentExcel,
  generateScheduleOnlyExcel,
  generateInfoOnlyExcel
} from '../../services/excel-export-service.js';

/**
 * GET /api/export/excel
 * Export student curriculum to Excel file
 */
export const exportCurriculumToExcel = async (req, res) => {
  const startTime = Date.now();
  const userId = req.user._id;
  const userEmail = req.user.email;
  const id_number = req.user.id_number;
  const { includeSchedule, includeInfo, exportType, term, sy } = req.query;

  // console.log(`\n📊 [EXCEL EXPORT] Request started - User: ${userEmail} (${id_number || 'no id_number'})`);
  // console.log(`📋 Export parameters: exportType=${exportType}, includeSchedule=${includeSchedule}, includeInfo=${includeInfo}, term=${term}, sy=${sy}`);

  try {
    // Check if user has id_number
    if (!id_number) {
      // console.log(`❌ [EXCEL EXPORT] User ${userEmail} does not have an id_number`);
      return res.status(400).json({
        success: false,
        message: 'Student ID number not found. Please contact administrator.',
        error: 'Missing id_number'
      });
    }

    // Determine what to export based on exportType parameter
    // exportType can be: 'schedule', 'curriculum', 'info', or 'all' (default)
    const shouldExportSchedule = exportType === 'schedule' || includeSchedule === 'true';
    const shouldExportCurriculum = exportType === 'curriculum' || (!exportType && !shouldExportSchedule) || exportType === 'all';
    const shouldExportInfo = exportType === 'info' || includeInfo === 'true';

    // Fetch curriculum data only if needed
    let curriculumData = null;
    if (shouldExportCurriculum) {
      curriculumData = await getStudentCurriculum(id_number);
      
      // Handle nested arrays
      if (curriculumData) {
        let dataToProcess = curriculumData;
        while (Array.isArray(dataToProcess) && dataToProcess.length > 0 && Array.isArray(dataToProcess[0])) {
          dataToProcess = dataToProcess[0];
        }
        curriculumData = Array.isArray(dataToProcess) ? dataToProcess : [dataToProcess];
        
        // Filter by term if specified (to match what chatbot displayed)
        if (term) {
          curriculumData = curriculumData.filter(course => course.term === term || course.term === String(term));
          // console.log(`🔍 [EXCEL EXPORT] Filtered curriculum by term=${term}: ${curriculumData.length} course(s)`);
        }
        
        // Filter by school year if specified (to match what chatbot displayed)
        if (sy) {
          curriculumData = curriculumData.filter(course => course.sy === sy || course.school_year === sy);
          // console.log(`🔍 [EXCEL EXPORT] Filtered curriculum by sy=${sy}: ${curriculumData.length} course(s)`);
        }
      }
      
      // console.log(`✅ [EXCEL EXPORT] Curriculum data fetched: ${Array.isArray(curriculumData) ? curriculumData.length : 1} course(s)`);
    }

    // Fetch student info only if needed (for header or full info export)
    let studentInfo = null;
    if (shouldExportInfo || shouldExportCurriculum || shouldExportSchedule) {
      try {
        let rawStudentInfo = await getStudentInfo(id_number);
      
      // Handle nested arrays (API might return [[{...}]])
      if (rawStudentInfo) {
        let dataToProcess = rawStudentInfo;
        while (Array.isArray(dataToProcess) && dataToProcess.length > 0 && Array.isArray(dataToProcess[0])) {
          dataToProcess = dataToProcess[0];
        }
        
        // Extract the actual student info object
        if (Array.isArray(dataToProcess) && dataToProcess.length > 0) {
          studentInfo = dataToProcess[0];
        } else if (typeof dataToProcess === 'object' && dataToProcess !== null) {
          studentInfo = dataToProcess;
        }
      }
      
      // Extract only essential fields for basic export (when NOT exporting info-only)
      // If exportType is 'info', keep ALL fields. Otherwise, use minimal fields for header
      if (studentInfo && exportType !== 'info' && includeInfo !== 'true') {
        const firstName = studentInfo.first_name || studentInfo.fname || studentInfo.firstName || '';
        const middleName = studentInfo.middle_name || studentInfo.mname || studentInfo.middleName || '';
        const lastName = studentInfo.last_name || studentInfo.lname || studentInfo.lastName || '';
        const suffix = studentInfo.suffix || '';
        const fullName = `${firstName} ${middleName} ${lastName} ${suffix}`.trim();
        const programName = studentInfo.degree_name || studentInfo.degree || studentInfo.program_name || studentInfo.course || '';
        
        studentInfo = {
          full_name: fullName,
          id_number: studentInfo.id_number || studentInfo.student_id || id_number,
          program: programName
        };
      } else if (studentInfo && (exportType === 'info' || includeInfo === 'true')) {
        // For info-only export, ensure we have all fields properly formatted
        // Add full_name if not present
        if (!studentInfo.full_name) {
          const firstName = studentInfo.first_name || studentInfo.fname || studentInfo.firstName || '';
          const middleName = studentInfo.middle_name || studentInfo.mname || studentInfo.middleName || '';
          const lastName = studentInfo.last_name || studentInfo.lname || studentInfo.lastName || '';
          const suffix = studentInfo.suffix || '';
          studentInfo.full_name = `${firstName} ${middleName} ${lastName} ${suffix}`.trim();
        }
        // Ensure id_number is present
        if (!studentInfo.id_number && !studentInfo.student_id) {
          studentInfo.id_number = id_number;
        }
      }
      
        // if (studentInfo) {
        //   console.log(`✅ [EXCEL EXPORT] Student info fetched successfully`);
        // }
      } catch (error) {
        console.warn(`⚠️ [EXCEL EXPORT] Could not fetch student info: ${error.message}`);
      }
    }

    // Fetch schedule data only if needed
    let scheduleData = null;
    if (shouldExportSchedule) {
      try {
        scheduleData = await getStudentSchedule(id_number);
        // Handle nested arrays (API might return [[{...}]])
        if (scheduleData) {
          let dataToProcess = scheduleData;
          while (Array.isArray(dataToProcess) && dataToProcess.length > 0 && Array.isArray(dataToProcess[0])) {
            dataToProcess = dataToProcess[0];
          }
          scheduleData = dataToProcess;
          
          // Filter by term if specified (to match what chatbot displayed)
          if (term) {
            scheduleData = Array.isArray(scheduleData) 
              ? scheduleData.filter(sched => sched.term === term || sched.term === String(term))
              : scheduleData;
            // console.log(`🔍 [EXCEL EXPORT] Filtered schedule by term=${term}: ${Array.isArray(scheduleData) ? scheduleData.length : 1} entry/ies`);
          }
          
          // Filter by school year if specified (to match what chatbot displayed)
          if (sy) {
            scheduleData = Array.isArray(scheduleData)
              ? scheduleData.filter(sched => sched.sy === sy || sched.school_year === sy)
              : scheduleData;
            // console.log(`🔍 [EXCEL EXPORT] Filtered schedule by sy=${sy}: ${Array.isArray(scheduleData) ? scheduleData.length : 1} entry/ies`);
          }
          
          // Remove duplicates - same course_code, day, time, room, and section
          if (Array.isArray(scheduleData)) {
            const seen = new Set();
            const beforeDedup = scheduleData.length;
            scheduleData = scheduleData.filter(sched => {
              const courseCode = sched.course_code || sched.code || '';
              const day = sched.day || sched.day_of_week || '';
              const timeStart = sched.time_start || sched.start_time || '';
              const timeEnd = sched.time_end || sched.end_time || '';
              const room = sched.room || sched.classroom || '';
              const section = sched.section || '';
              
              // Create unique key for deduplication
              const uniqueKey = `${courseCode}|${day}|${timeStart}|${timeEnd}|${room}|${section}`;
              
              if (seen.has(uniqueKey)) {
                return false; // Duplicate, skip
              }
              seen.add(uniqueKey);
              return true; // First occurrence, keep
            });
            // console.log(`🔍 [EXCEL EXPORT] Removed ${beforeDedup - scheduleData.length} duplicate schedule entries (${beforeDedup} → ${scheduleData.length})`);
          }
        }
        // console.log(`✅ [EXCEL EXPORT] Schedule data fetched: ${Array.isArray(scheduleData) ? scheduleData.length : 1} entry/ies`);
      } catch (error) {
        console.warn(`⚠️ [EXCEL EXPORT] Could not fetch schedule: ${error.message}`);
      }
    }

    // Generate Excel file based on what's being exported
    let excelBuffer;
    let filename;
    const timestamp = new Date().toISOString().split('T')[0];
    
    if (exportType === 'schedule' && !shouldExportCurriculum && !shouldExportInfo) {
      // Schedule only export
      excelBuffer = generateScheduleOnlyExcel(scheduleData, studentInfo);
      filename = `schedule_${id_number}_${timestamp}.xlsx`;
    } else if (exportType === 'info' && !shouldExportCurriculum && !shouldExportSchedule) {
      // Info only export
      excelBuffer = generateInfoOnlyExcel(studentInfo);
      filename = `student_info_${id_number}_${timestamp}.xlsx`;
    } else if (shouldExportSchedule || shouldExportInfo || exportType === 'all') {
      // Multiple sheets export
      excelBuffer = generateCompleteStudentExcel(curriculumData, scheduleData, studentInfo);
      filename = `student_data_${id_number}_${timestamp}.xlsx`;
    } else {
      // Curriculum only (default)
      excelBuffer = generateCurriculumExcel(curriculumData, studentInfo);
      filename = `curriculum_${id_number}_${timestamp}.xlsx`;
    }

    // Set response headers for file download
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', excelBuffer.length);

    const duration = Date.now() - startTime;
    // console.log(`✅ [EXCEL EXPORT] Request completed in ${duration}ms - User: ${userEmail}, File: ${filename}`);

    // Send the Excel file
    res.send(excelBuffer);

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ [EXCEL EXPORT] Error after ${duration}ms:`, error.message);
    
    // Determine error type and provide appropriate message
    let statusCode = 500;
    let errorMessage = 'Failed to generate Excel file';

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

