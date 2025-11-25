// services/mcp-student-tools.js
// MCP Tools for Student API Endpoints
// This shows how MCP would wrap your existing API calls

import { getStudentInfo, getStudentCurriculum, getStudentSchedule } from './external-api-service.js';
import {
  normalizeStudentInfo,
  normalizeCurriculum,
  normalizeSchedule,
  formatStudentInfoSummary,
  formatCurriculumSummary,
  formatScheduleSummary,
  computeGpaMetrics,
} from './student-data-helpers.js';
import User from '../models/user.js';
import { StructuredTool } from "@langchain/core/tools";

/**
 * MCP Tool: Get Student Information
 * This tool wraps the stud_info_ai endpoint
 */
export const getStudentInfoTool = {
  name: "get_student_info",
  description: "Get student personal information including name, program, year level, section, and status. Use this when user asks 'who am i?', 'my information', 'my details', etc.",
  inputSchema: {
    type: "object",
    properties: {
      id_number: {
        type: "string",
        description: "Student ID number (required)"
      }
    },
    required: ["id_number"]
  },
  handler: async (args) => {
    try {
      const { id_number } = args;
      // console.log(`🔧 MCP Tool: get_student_info called with id_number: ${id_number}`);
      
      // Call your existing API service
      const data = await getStudentInfo(id_number);
      
      const studentInfo = normalizeStudentInfo(data);
      const summary = formatStudentInfoSummary(studentInfo);
      
      return {
        success: true,
        data: studentInfo,
        summary,
        message: "Student information retrieved successfully"
      };
    } catch (error) {
      console.error(`❌ MCP Tool Error (get_student_info):`, error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }
};

/**
 * MCP Tool: Get Student Curriculum with Grades
 * This tool wraps the students_curriculum_with_grades_ai endpoint
 */
export const getStudentCurriculumTool = {
  name: "get_student_curriculum",
  description: "Get student's curriculum with grades for all courses. Use this when user asks 'my grades', 'my curriculum', 'my subjects', 'list all my subjects', 'what courses am i taking', etc.",
  inputSchema: {
    type: "object",
    properties: {
      id_number: {
        type: "string",
        description: "Student ID number (required)"
      },
      term: {
        type: "string",
        description: "Optional: Filter by term (1, 2, or 3)"
      },
      sy: {
        type: "string",
        description: "Optional: Filter by school year (e.g., '20242025')"
      }
    },
    required: ["id_number"]
  },
  handler: async (args) => {
    try {
      const { id_number, term, sy } = args;
      // console.log(`🔧 MCP Tool: get_student_curriculum called with id_number: ${id_number}, term: ${term || 'all'}, sy: ${sy || 'all'}`);
      
      // Call your existing API service
      let rawData = await getStudentCurriculum(id_number);
      let courses = normalizeCurriculum(rawData);
      
      // Optional filtering by term and SY
      if (term) {
        courses = courses.filter(course => course.term === term || course.term === String(term));
      }
      if (sy) {
        courses = courses.filter(course => course.sy === sy || course.school_year === sy);
      }
      const overview = formatCurriculumSummary(courses);
      const gpaMetrics = computeGpaMetrics(courses);

      return {
        success: true,
        data: courses,
        count: courses.length,
        summary: {
          overview,
          gpa: gpaMetrics,
        },
        message: `Retrieved ${courses.length} course(s)`
      };
    } catch (error) {
      console.error(`❌ MCP Tool Error (get_student_curriculum):`, error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }
};

/**
 * MCP Tool: Get Student Schedule
 * This tool wraps the schedule_ai endpoint
 */
export const getStudentScheduleTool = {
  name: "get_student_schedule",
  description: "Get student's class schedule with day, time, room, and section. Use this when user asks 'my schedule', 'my classes', 'when is my class', 'what time is my class', 'what classes do i have', etc.",
  inputSchema: {
    type: "object",
    properties: {
      id_number: {
        type: "string",
        description: "Student ID number (required)"
      },
      term: {
        type: "string",
        description: "Optional: Filter by term (1, 2, or 3)"
      },
      sy: {
        type: "string",
        description: "Optional: Filter by school year (e.g., '20242025')"
      },
      day: {
        type: "string",
        description: "Optional: Filter by day (M, T, W, H, F, S)"
      }
    },
    required: ["id_number"]
  },
  handler: async (args) => {
    try {
      const { id_number, term, sy, day } = args;
      // console.log(`🔧 MCP Tool: get_student_schedule called with id_number: ${id_number}, term: ${term || 'all'}, sy: ${sy || 'all'}, day: ${day || 'all'}`);
      
      // Call your existing API service
      let rawData = await getStudentSchedule(id_number);
      let schedule = normalizeSchedule(rawData);
      
      // Optional filtering
      if (term) {
        schedule = schedule.filter(sched => sched.term === term || sched.term === String(term));
      }
      if (sy) {
        schedule = schedule.filter(sched => sched.sy === sy || sched.school_year === sy);
      }
      if (day) {
        schedule = schedule.filter(sched => sched.day === day || sched.day_of_week === day);
      }
      const summary = formatScheduleSummary(schedule);
      
      return {
        success: true,
        data: schedule,
        count: schedule.length,
        summary,
        message: `Retrieved ${schedule.length} schedule entry/ies`
      };
    } catch (error) {
      console.error(`❌ MCP Tool Error (get_student_schedule):`, error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }
};

/**
 * Helper function to get user's id_number from request
 * This would be used in the controller to get id_number for tool calls
 */
export const getUserIdNumber = async (userId) => {
  const user = await User.findById(userId);
  return user?.id_number || null;
};

/**
 * Convert tools to LangChain StructuredTool format
 * This is the recommended approach - no MCP server needed
 * Just use LangChain's tool binding directly
 */
class StudentInfoTool extends StructuredTool {
  name = "get_student_info";
  description = "Get student personal information including name, program, year level, section, and status. Use this when user asks 'who am i?', 'my information', 'my details', etc.";
  
  schema = {
    type: "object",
    properties: {
      id_number: {
        type: "string",
        description: "Student ID number"
      }
    },
    required: ["id_number"]
  };
  
  async _call(input) {
    return await getStudentInfoTool.handler(input);
  }
}

class StudentCurriculumTool extends StructuredTool {
  name = "get_student_curriculum";
  description = "Get student's curriculum with grades for all courses. Use this when user asks 'my grades', 'my curriculum', 'my subjects', 'list all my subjects', etc.";
  
  schema = {
    type: "object",
    properties: {
      id_number: {
        type: "string",
        description: "Student ID number"
      },
      term: {
        type: "string",
        description: "Optional: Filter by term (1, 2, or 3)"
      }
    },
    required: ["id_number"]
  };
  
  async _call(input) {
    return await getStudentCurriculumTool.handler(input);
  }
}

class StudentScheduleTool extends StructuredTool {
  name = "get_student_schedule";
  description = "Get student's class schedule with day, time, room, and section. Use this when user asks 'my schedule', 'my classes', 'when is my class', etc.";
  
  schema = {
    type: "object",
    properties: {
      id_number: {
        type: "string",
        description: "Student ID number"
      },
      term: {
        type: "string",
        description: "Optional: Filter by term"
      }
    },
    required: ["id_number"]
  };
  
  async _call(input) {
    return await getStudentScheduleTool.handler(input);
  }
}

/**
 * Create LangChain tools for student APIs
 * These can be bound directly to ChatOpenAI model
 */
export const createStudentTools = () => {
  return [
    new StudentInfoTool(),
    new StudentCurriculumTool(),
    new StudentScheduleTool()
  ];
};

/**
 * Convert MCP tools to LangChain format (alternative approach)
 * This wraps the tools so LangChain can use them
 * @deprecated - Use createStudentTools() instead
 */
export const createStudentMCPTools = (userId) => {
  // Get user's id_number (this would be passed from controller)
  // For now, we'll create tools that accept id_number as parameter
  
  return [
    {
      type: "function",
      function: {
        name: getStudentInfoTool.name,
        description: getStudentInfoTool.description,
        parameters: getStudentInfoTool.inputSchema
      }
    },
    {
      type: "function",
      function: {
        name: getStudentCurriculumTool.name,
        description: getStudentCurriculumTool.description,
        parameters: getStudentCurriculumTool.inputSchema
      }
    },
    {
      type: "function",
      function: {
        name: getStudentScheduleTool.name,
        description: getStudentScheduleTool.description,
        parameters: getStudentScheduleTool.inputSchema
      }
    }
  ];
};

/**
 * Tool executor - this runs when AI calls a tool
 */
export const executeStudentTool = async (toolName, args, userId) => {
  // Get user's id_number for tool calls
  const user = await User.findById(userId);
  const id_number = user?.id_number;
  
  if (!id_number) {
    return {
      success: false,
      error: "Student ID number not found. User may not be authenticated."
    };
  }
  
  // Add id_number to args if not provided
  if (!args.id_number) {
    args.id_number = id_number;
  }
  
  // Route to appropriate tool handler
  switch (toolName) {
    case getStudentInfoTool.name:
      return await getStudentInfoTool.handler(args);
    case getStudentCurriculumTool.name:
      return await getStudentCurriculumTool.handler(args);
    case getStudentScheduleTool.name:
      return await getStudentScheduleTool.handler(args);
    default:
      return {
        success: false,
        error: `Unknown tool: ${toolName}`
      };
  }
};

