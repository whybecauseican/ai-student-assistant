// services/excel-export-service.js
// Service to generate Excel files from student data

import * as XLSX from 'xlsx';

/**
 * Generate Excel file from student curriculum data
 * @param {Array} curriculumData - Array of curriculum records with grades
 * @param {Object} studentInfo - Student information object
 * @returns {Buffer} - Excel file buffer
 */
export const generateCurriculumExcel = (curriculumData, studentInfo = {}) => {
  try {
    // Create a new workbook
    const workbook = XLSX.utils.book_new();

    // Prepare data for the main curriculum sheet
    const worksheetData = [];

    // Add student info header if available
    if (studentInfo && Object.keys(studentInfo).length > 0) {
      worksheetData.push(['Student Information']);
      if (studentInfo.full_name) {
        worksheetData.push(['Name:', studentInfo.full_name]);
      }
      if (studentInfo.id_number) {
        worksheetData.push(['ID Number:', studentInfo.id_number]);
      }
      if (studentInfo.program) {
        worksheetData.push(['Program:', studentInfo.program]);
      }
      worksheetData.push([]);
    }
    
    // Add header row
    worksheetData.push(['Term', 'Course Code', 'Course Name', 'Section', 'Units', 'Grade', 'Prerequisite']);

    // Process curriculum data
    if (Array.isArray(curriculumData) && curriculumData.length > 0) {
      curriculumData.forEach(course => {
        // Match the exact field names used in the chatbot for consistency
        const courseName = course.course_title || course.course_name || course.Course_Name || course.Course_Title || course['Course Name'] || course.name || '';
        const preReq = course.pre_req || course.prerequisite || course.Prerequisite || course.Pre_Req || course.prereq || '';
        
        const row = [
          course.term || course.Term || '',
          course.course_code || course.Course_Code || course['Course Code'] || course.code || '',
          courseName,
          course.section || course.Section || '',
          course.units || course.Units || course.course_units || '',
          course.grade || course.Grade || course.final_grade || '',
          preReq
        ];
        worksheetData.push(row);
      });
    }

    // Create worksheet from data
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    // Set column widths for better readability
    worksheet['!cols'] = [
      { wch: 8 },   // Term
      { wch: 12 },  // Course Code
      { wch: 40 },  // Course Name
      { wch: 10 },  // Section
      { wch: 8 },   // Units
      { wch: 8 },   // Grade
      { wch: 30 }   // Prerequisite
    ];

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Curriculum');

    // Generate Excel file buffer
    const excelBuffer = XLSX.write(workbook, { 
      type: 'buffer', 
      bookType: 'xlsx',
      cellStyles: true
    });

    return excelBuffer;
  } catch (error) {
    console.error('❌ Error generating Excel file:', error);
    throw new Error(`Failed to generate Excel file: ${error.message}`);
  }
};

/**
 * Generate Excel file with multiple sheets (Curriculum, Schedule, Info)
 * @param {Array} curriculumData - Array of curriculum records
 * @param {Array} scheduleData - Array of schedule records
 * @param {Object} studentInfo - Student information object
 * @returns {Buffer} - Excel file buffer
 */
export const generateCompleteStudentExcel = (curriculumData, scheduleData = [], studentInfo = {}) => {
  try {
    const workbook = XLSX.utils.book_new();

    // Sheet 1: Student Information
    if (studentInfo && Object.keys(studentInfo).length > 0) {
      const infoData = [];
      Object.keys(studentInfo).forEach(key => {
        const value = studentInfo[key];
        if (value !== null && value !== undefined) {
          // Handle different value types properly
          let displayValue = value;
          if (typeof value === 'object') {
            // If it's an array, join it
            if (Array.isArray(value)) {
              displayValue = value.join(', ');
            } else {
              // If it's an object, stringify it (but try to get a meaningful value first)
              displayValue = JSON.stringify(value);
            }
          } else {
            displayValue = String(value);
          }
          const formattedKey = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
          infoData.push([formattedKey, displayValue]);
        }
      });
      const infoSheet = XLSX.utils.aoa_to_sheet(infoData);
      XLSX.utils.book_append_sheet(workbook, infoSheet, 'Student Info');
    }

    // Sheet 2: Curriculum
    if (Array.isArray(curriculumData) && curriculumData.length > 0) {
      const curriculumSheetData = [
        ['Term', 'Course Code', 'Course Name', 'Section', 'Units', 'Grade', 'Prerequisite']
      ];
      
      curriculumData.forEach(course => {
        // Match the exact field names used in the chatbot for consistency
        const courseName = course.course_title || course.course_name || course.Course_Name || course.Course_Title || course['Course Name'] || course.name || '';
        const preReq = course.pre_req || course.prerequisite || course.Prerequisite || course.Pre_Req || course.prereq || '';
        
        curriculumSheetData.push([
          course.term || course.Term || '',
          course.course_code || course.Course_Code || course['Course Code'] || course.code || '',
          courseName,
          course.section || course.Section || '',
          course.units || course.Units || course.course_units || '',
          course.grade || course.Grade || course.final_grade || '',
          preReq
        ]);
      });

      const curriculumSheet = XLSX.utils.aoa_to_sheet(curriculumSheetData);
      curriculumSheet['!cols'] = [
        { wch: 8 }, { wch: 12 }, { wch: 40 }, { wch: 10 }, { wch: 8 }, { wch: 8 }, { wch: 30 }
      ];
      XLSX.utils.book_append_sheet(workbook, curriculumSheet, 'Curriculum');
    }

    // Sheet 3: Schedule
    // Handle nested arrays (API might return [[{...}]])
    let scheduleToProcess = scheduleData;
    if (scheduleToProcess) {
      while (Array.isArray(scheduleToProcess) && scheduleToProcess.length > 0 && Array.isArray(scheduleToProcess[0])) {
        scheduleToProcess = scheduleToProcess[0];
      }
      
      // Ensure it's an array
      if (!Array.isArray(scheduleToProcess) && scheduleToProcess !== null) {
        scheduleToProcess = [scheduleToProcess];
      }
      
      if (Array.isArray(scheduleToProcess) && scheduleToProcess.length > 0) {
        // Filter out header objects (objects without course_code)
        const validSchedule = scheduleToProcess.filter(sched => sched.course_code || sched.code || sched.Course_Code);
        
        if (validSchedule.length > 0) {
          const scheduleSheetData = [
            ['Course Code', 'Course Name', 'Day', 'Time', 'Room', 'Section']
          ];
          
          validSchedule.forEach(schedule => {
            // Match the exact field names used in the chatbot for consistency
            const courseCode = schedule.course_code || schedule.Course_Code || schedule['Course Code'] || schedule.code || '';
            const courseName = schedule.course_title || schedule.course_name || schedule.Course_Name || schedule.Course_Title || schedule['Course Name'] || schedule.name || '';
            const day = schedule.day || schedule.Day || schedule.day_of_week || '';
            
            // Handle time - can be time_start/time_end or just time
            const timeStart = schedule.time_start || schedule.start_time || '';
            const timeEnd = schedule.time_end || schedule.end_time || '';
            let time = schedule.time || schedule.Time || '';
            if (timeStart && timeEnd) {
              // Format time as "HH:MM - HH:MM"
              time = `${String(timeStart).substring(0, 5)} - ${String(timeEnd).substring(0, 5)}`;
            }
            
            const room = schedule.room || schedule.Room || schedule.classroom || '';
            const section = schedule.section || schedule.Section || '';
            
            scheduleSheetData.push([
              courseCode,
              courseName,
              day,
              time,
              room,
              section
            ]);
          });

          const scheduleSheet = XLSX.utils.aoa_to_sheet(scheduleSheetData);
          scheduleSheet['!cols'] = [
            { wch: 12 }, { wch: 40 }, { wch: 10 }, { wch: 20 }, { wch: 10 }, { wch: 10 }
          ];
          XLSX.utils.book_append_sheet(workbook, scheduleSheet, 'Schedule');
        }
      }
    }

    // Generate Excel file buffer
    const excelBuffer = XLSX.write(workbook, { 
      type: 'buffer', 
      bookType: 'xlsx',
      cellStyles: true
    });

    return excelBuffer;
  } catch (error) {
    console.error('❌ Error generating complete Excel file:', error);
    throw new Error(`Failed to generate Excel file: ${error.message}`);
  }
};

/**
 * Generate Excel file with Schedule only
 * @param {Array} scheduleData - Array of schedule records
 * @param {Object} studentInfo - Student information object (optional)
 * @returns {Buffer} - Excel file buffer
 */
export const generateScheduleOnlyExcel = (scheduleData = [], studentInfo = {}) => {
  try {
    const workbook = XLSX.utils.book_new();
    const worksheetData = [];

    // Add student info header if available
    if (studentInfo && Object.keys(studentInfo).length > 0) {
      worksheetData.push(['Student Information']);
      if (studentInfo.full_name) {
        worksheetData.push(['Name:', studentInfo.full_name]);
      }
      if (studentInfo.id_number) {
        worksheetData.push(['ID Number:', studentInfo.id_number]);
      }
      if (studentInfo.program) {
        worksheetData.push(['Program:', studentInfo.program]);
      }
      worksheetData.push([]);
    }

    // Add header row
    worksheetData.push(['Course Code', 'Course Name', 'Day', 'Time', 'Room', 'Section']);

    // Handle nested arrays (API might return [[{...}]])
    let scheduleToProcess = scheduleData;
    if (scheduleToProcess) {
      while (Array.isArray(scheduleToProcess) && scheduleToProcess.length > 0 && Array.isArray(scheduleToProcess[0])) {
        scheduleToProcess = scheduleToProcess[0];
      }
      
      // Ensure it's an array
      if (!Array.isArray(scheduleToProcess) && scheduleToProcess !== null) {
        scheduleToProcess = [scheduleToProcess];
      }
      
      if (Array.isArray(scheduleToProcess) && scheduleToProcess.length > 0) {
        // Filter out header objects (objects without course_code)
        const validSchedule = scheduleToProcess.filter(sched => sched.course_code || sched.code || sched.Course_Code);
        
        validSchedule.forEach(schedule => {
          // Match the exact field names used in the chatbot for consistency
          const courseCode = schedule.course_code || schedule.Course_Code || schedule['Course Code'] || schedule.code || '';
          const courseName = schedule.course_title || schedule.course_name || schedule.Course_Name || schedule.Course_Title || schedule['Course Name'] || schedule.name || '';
          const day = schedule.day || schedule.Day || schedule.day_of_week || '';
          
          // Handle time - can be time_start/time_end or just time
          const timeStart = schedule.time_start || schedule.start_time || '';
          const timeEnd = schedule.time_end || schedule.end_time || '';
          let time = schedule.time || schedule.Time || '';
          if (timeStart && timeEnd) {
            // Format time as "HH:MM - HH:MM"
            time = `${String(timeStart).substring(0, 5)} - ${String(timeEnd).substring(0, 5)}`;
          }
          
          const room = schedule.room || schedule.Room || schedule.classroom || '';
          const section = schedule.section || schedule.Section || '';
          
          worksheetData.push([
            courseCode,
            courseName,
            day,
            time,
            room,
            section
          ]);
        });
      }
    }

    // Create worksheet from data
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    // Set column widths for better readability
    worksheet['!cols'] = [
      { wch: 12 },  // Course Code
      { wch: 40 },  // Course Name
      { wch: 10 },  // Day
      { wch: 20 },  // Time
      { wch: 10 },  // Room
      { wch: 10 }   // Section
    ];

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Schedule');

    // Generate Excel file buffer
    const excelBuffer = XLSX.write(workbook, { 
      type: 'buffer', 
      bookType: 'xlsx',
      cellStyles: true
    });

    return excelBuffer;
  } catch (error) {
    console.error('❌ Error generating schedule-only Excel file:', error);
    throw new Error(`Failed to generate Excel file: ${error.message}`);
  }
};

/**
 * Generate Excel file with Student Info only
 * @param {Object} studentInfo - Student information object
 * @returns {Buffer} - Excel file buffer
 */
export const generateInfoOnlyExcel = (studentInfo = {}) => {
  try {
    const workbook = XLSX.utils.book_new();
    const infoData = [];

    if (studentInfo && Object.keys(studentInfo).length > 0) {
      Object.keys(studentInfo).forEach(key => {
        const value = studentInfo[key];
        if (value !== null && value !== undefined) {
          // Handle different value types properly
          let displayValue = value;
          if (typeof value === 'object') {
            // If it's an array, join it
            if (Array.isArray(value)) {
              displayValue = value.join(', ');
            } else {
              // If it's an object, stringify it
              displayValue = JSON.stringify(value);
            }
          } else {
            displayValue = String(value);
          }
          const formattedKey = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
          infoData.push([formattedKey, displayValue]);
        }
      });
    }

    const infoSheet = XLSX.utils.aoa_to_sheet(infoData);
    XLSX.utils.book_append_sheet(workbook, infoSheet, 'Student Info');

    // Generate Excel file buffer
    const excelBuffer = XLSX.write(workbook, { 
      type: 'buffer', 
      bookType: 'xlsx',
      cellStyles: true
    });

    return excelBuffer;
  } catch (error) {
    console.error('❌ Error generating info-only Excel file:', error);
    throw new Error(`Failed to generate Excel file: ${error.message}`);
  }
};

