# 📚 AI Student Assistant - Usage Examples & API Documentation

This document provides real-world examples of how to use the AI Student Assistant, including API requests, responses, and common use cases.

## Table of Contents

- [Example Queries](#example-queries)
- [API Request Examples](#api-request-examples)
- [API Response Examples](#api-response-examples)
- [Frontend Integration](#frontend-integration)
- [Error Handling](#error-handling)

## Example Queries

### Academic Information Queries

#### 1. GPA Inquiry
```
User: "What's my GPA?"
Assistant: "Your overall CGPA is 3.75. Here's a breakdown by term:
        - Term 1 (2023-2024): 3.80
        - Term 2 (2023-2024): 3.70
        - Term 3 (2024-2025): 3.75"
```

#### 2. Schedule Request
```
User: "Show me my schedule for this week"
Assistant: "Here's your schedule for this week:
        Monday:
        - 8:00 AM - 9:30 AM: CS101 - Computer Science (Room 201)
        - 10:00 AM - 11:30 AM: MATH201 - Calculus (Room 305)
        ..."
```

#### 3. Grade Inquiry
```
User: "What are my grades in Math subjects?"
Assistant: "Here are your Math subject grades:
        - MATH101: 3.5 (Passed)
        - MATH201: 2.5 (Passed)
        - MATH301: 0.0 (Failed - Retake required)"
```

#### 4. Failing Subjects
```
User: "What subjects am I failing?"
Assistant: "You have 2 failing subjects:
        1. MATH301 - Advanced Calculus (Grade: 0.0)
        2. CS205 - Data Structures (Grade: 0.0)
        
        These subjects require retaking."
```

### Natural Language Queries (Tagalog/Taglish)

#### 5. Tagalog Query
```
User: "Ano ang grades ko sa Math?"
Assistant: "Ang iyong grades sa Math subjects ay:
        - MATH101: 3.5 (Passed)
        - MATH201: 2.5 (Passed)
        - MATH301: 0.0 (Failed)"
```

#### 6. Taglish Query
```
User: "Kailan ang exam ko?"
Assistant: "Based on your schedule, your upcoming exams are:
        - CS101 Midterm: November 15, 2024
        - MATH201 Final: December 10, 2024"
```

## API Request Examples

### Authentication

#### Login Request
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "student@university.edu",
  "password": "password123"
}
```

#### Verify Token
```bash
GET /api/auth/verify
Headers:
  Cookie: auth_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Chat API

#### Stream Chat Request
```bash
POST /api/chat/stream
Content-Type: application/json
Headers:
  Cookie: auth_token=...

{
  "message": "What's my GPA?",
  "conversationId": "conv_123456789"
}
```

**Response (SSE Stream):**
```
data: {"type":"token","content":"Your"}
data: {"type":"token","content":" overall"}
data: {"type":"token","content":" CGPA"}
data: {"type":"token","content":" is"}
data: {"type":"token","content":" 3.75"}
data: {"type":"complete","conversationId":"conv_123456789"}
```

### Student Data API

#### Get Student Information
```bash
GET /api/students/info
Headers:
  Cookie: auth_token=...
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id_number": "202311207",
    "name": "Juan Dela Cruz",
    "program": "Bachelor of Science in Computer Science",
    "year_level": "3",
    "section": "A",
    "status": "Regular"
  }
}
```

#### Get Curriculum with Grades
```bash
GET /api/students/curriculum
Headers:
  Cookie: auth_token=...
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "course_code": "CS101",
      "course_title": "Introduction to Computer Science",
      "units": 3,
      "term": 1,
      "sy": "2023-2024",
      "grade": 3.5,
      "grade_status": "Passed",
      "status": "Completed"
    },
    {
      "course_code": "MATH201",
      "course_title": "Calculus I",
      "units": 4,
      "term": 1,
      "sy": "2023-2024",
      "grade": 2.5,
      "grade_status": "Passed",
      "status": "Completed"
    }
  ]
}
```

#### Get Schedule
```bash
GET /api/students/schedule
Headers:
  Cookie: auth_token=...
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "course_code": "CS101",
      "course_title": "Introduction to Computer Science",
      "day": "Monday",
      "time_start": "08:00",
      "time_end": "09:30",
      "room": "Room 201",
      "instructor": "Dr. Smith"
    },
    {
      "course_code": "MATH201",
      "course_title": "Calculus I",
      "day": "Monday",
      "time_start": "10:00",
      "time_end": "11:30",
      "room": "Room 305",
      "instructor": "Prof. Johnson"
    }
  ]
}
```

#### Get CGPA
```bash
GET /api/students/cgpa
Headers:
  Cookie: auth_token=...
```

**Response:**
```json
{
  "success": true,
  "data": {
    "cgpa": 3.75,
    "total_units": 120,
    "total_grade_points": 450.0,
    "computation_date": "2024-11-25"
  }
}
```

## API Response Examples

### Student Dashboard Orchestrator Response

```json
{
  "id_number": "202311207",
  "meta": {
    "hasStudentInfo": true,
    "hasCurriculum": true,
    "hasSchedule": true,
    "hasFinalGrades": true,
    "hasTermGpa": true,
    "currentSy": "2024-2025",
    "currentTerm": 1,
    "fetchStatus": {
      "studentInfo": { "status": "fulfilled", "count": 1 },
      "curriculum": { "status": "fulfilled", "count": 45 },
      "schedule": { "status": "fulfilled", "count": 8 }
    }
  },
  "studentInfo": {
    "id_number": "202311207",
    "name": "Juan Dela Cruz",
    "program": "Bachelor of Science in Computer Science",
    "year_level": "3",
    "section": "A"
  },
  "gwaOverall": 3.75,
  "gwaByTerm": {
    "2023-2024 Term 1": 3.80,
    "2023-2024 Term 2": 3.70,
    "2024-2025 Term 1": 3.75
  },
  "cgpa": {
    "value": 3.75,
    "total_units": 120,
    "total_grade_points": 450.0
  },
  "gradesByTerm": {
    "2023-2024 Term 1": [
      {
        "course_code": "CS101",
        "course_title": "Introduction to Computer Science",
        "grade": 3.5,
        "units": 3
      }
    ]
  },
  "retakes": [
    {
      "course_code": "MATH301",
      "course_title": "Advanced Calculus",
      "original_grade": 0.0,
      "retake_grade": null,
      "status": "Retake Required"
    }
  ],
  "schedule": [
    {
      "course_code": "CS101",
      "day": "Monday",
      "time_start": "08:00",
      "time_end": "09:30",
      "room": "Room 201"
    }
  ]
}
```

## Frontend Integration

### React Hook Example

```javascript
import { useChat } from '../features/chatbot/hooks/useChat';

function ChatComponent() {
  const {
    messages,
    isLoading,
    submitInput,
    currentConvoId
  } = useChat();

  const handleSendMessage = async (message) => {
    await submitInput(message);
  };

  return (
    <div>
      {messages.map((msg, idx) => (
        <div key={idx}>
          <strong>{msg.sender}:</strong> {msg.text}
        </div>
      ))}
      <input 
        onKeyPress={(e) => {
          if (e.key === 'Enter') {
            handleSendMessage(e.target.value);
          }
        }}
        disabled={isLoading}
      />
    </div>
  );
}
```

### Fetch API Example

```javascript
// Get student information
async function getStudentInfo() {
  const response = await fetch('/api/students/info', {
    credentials: 'include' // Include cookies for authentication
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch student info');
  }
  
  const data = await response.json();
  return data;
}

// Stream chat response
async function streamChat(message, conversationId) {
  const response = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({
      message,
      conversationId
    })
  });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = JSON.parse(line.slice(6));
        if (data.type === 'token') {
          console.log(data.content);
        }
      }
    }
  }
}
```

## Error Handling

### Common Error Responses

#### 401 Unauthorized
```json
{
  "error": "Unauthorized",
  "message": "Authentication required",
  "statusCode": 401
}
```

#### 404 Not Found
```json
{
  "error": "Not Found",
  "message": "Student data not found",
  "statusCode": 404
}
```

#### 503 Service Unavailable
```json
{
  "error": "Service Unavailable",
  "message": "External API connection failed",
  "statusCode": 503
}
```

### Error Handling Example

```javascript
async function fetchStudentData() {
  try {
    const response = await fetch('/api/students/info', {
      credentials: 'include'
    });

    if (!response.ok) {
      if (response.status === 401) {
        // Redirect to login
        window.location.href = '/login';
        return;
      }
      
      const error = await response.json();
      throw new Error(error.message);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching student data:', error);
    // Show user-friendly error message
    alert('Failed to load student information. Please try again.');
  }
}
```

## Real-World Use Cases

### Use Case 1: Grade Inquiry
**Scenario**: Student wants to check their grades for a specific subject.

**Query**: "What's my grade in CS101?"

**System Flow**:
1. User sends query via chat interface
2. System authenticates user
3. Intent extraction identifies "grade inquiry"
4. System fetches curriculum data
5. Filters for CS101 course
6. Returns formatted response with grade

### Use Case 2: Schedule Planning
**Scenario**: Student wants to know their schedule for next week.

**Query**: "Show me my schedule for next week"

**System Flow**:
1. User sends query
2. System fetches schedule data
3. Filters by date range (next week)
4. Formats schedule by day
5. Returns organized schedule

### Use Case 3: Academic Performance Analysis
**Scenario**: Student wants to understand their academic performance.

**Query**: "How am I doing academically?"

**System Flow**:
1. System fetches comprehensive dashboard data
2. Calculates GPA, identifies trends
3. Identifies failing subjects
4. Provides summary and recommendations
5. Returns formatted analysis

---

For more examples and detailed API documentation, refer to the main [README.md](README.md) and [ARCHITECTURE.md](ARCHITECTURE.md).

