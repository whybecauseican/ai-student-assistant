# 🏗️ AI Student Assistant - System Architecture Documentation

This document provides a detailed overview of the AI Student Assistant system architecture, design patterns, and technical decisions.

## Table of Contents

- [System Overview](#system-overview)
- [Architecture Patterns](#architecture-patterns)
- [Component Architecture](#component-architecture)
- [Data Flow](#data-flow)
- [Technology Stack](#technology-stack)
- [Design Decisions](#design-decisions)
- [Scalability Considerations](#scalability-considerations)

## System Overview

The AI Student Assistant is built using a **full-stack architecture** with clear separation between frontend and backend, following modern web development best practices.

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   React UI   │  │  React Router │  │  State Mgmt   │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            │ HTTPS
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      Application Layer                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Express    │  │  Middleware   │  │   Routes      │     │
│  │    Server    │  │    Chain     │  │  Handlers     │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
        ▼                   ▼                   ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  Controllers │  │   Services    │  │   Models     │
└──────────────┘  └──────────────┘  └──────────────┘
        │                   │                   │
        └───────────────────┼───────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
        ▼                   ▼                   ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│   MongoDB    │  │  External    │  │    OpenAI    │
│  Database    │  │  SIS APIs    │  │     API      │
└──────────────┘  └──────────────┘  └──────────────┘
```

## Architecture Patterns

### 1. MVC (Model-View-Controller) Pattern

**Backend Structure:**
- **Models**: Database schemas and data structures (`server/models/`)
- **Views**: API responses (JSON)
- **Controllers**: Request handlers (`server/controllers/`)

**Benefits:**
- Clear separation of concerns
- Easy to test and maintain
- Scalable structure

### 2. Service Layer Pattern

**Services** (`server/services/`) handle business logic:
- `external-api-service.js` - External API communication
- `student-dashboard-orchestrator.js` - Data aggregation
- `llm-student-orchestrated.js` - LLM integration
- `student-data-cache.js` - Caching layer

**Benefits:**
- Reusable business logic
- Centralized data processing
- Easy to mock for testing

### 3. Orchestration Pattern

The **Orchestrator** (`student-dashboard-orchestrator.js`) coordinates multiple API calls:

```javascript
// Parallel API calls
const [infoRes, curriculumRes, scheduleRes, cgpaRes] = await Promise.allSettled([
  callExternalStudentAPI(SIS_ENDPOINTS.info, id_number),
  callExternalStudentAPI(SIS_ENDPOINTS.curriculum, id_number),
  callExternalStudentAPI(SIS_ENDPOINTS.schedule, id_number),
  callExternalStudentAPI(SIS_ENDPOINTS.cgpa, id_number),
]);
```

**Benefits:**
- Improved performance (parallel execution)
- Centralized error handling
- Consistent data structure

### 4. Middleware Chain Pattern

Express middleware handles cross-cutting concerns:

```javascript
// Authentication middleware
app.use('/api/students', verifyAuth, studentRoutes);

// Admin middleware
app.use('/api/admin', verifyAuth, requireAdmin, adminRoutes);
```

**Middleware Stack:**
1. CORS middleware
2. Body parser
3. Cookie parser
4. Authentication middleware
5. Route handlers

## Component Architecture

### Frontend Architecture

#### Component Hierarchy
```
App
├── AuthProvider (Context)
├── Router
│   ├── LandingPage (Public)
│   └── ProtectedRoutes
│       ├── MainLayout
│       │   ├── HomePage
│       │   ├── ChatbotPage
│       │   │   ├── ChatWindow
│       │   │   └── ChatInput
│       │   ├── ChatHistoryPage
│       │   └── BookmarksPage
│       └── AdminPage
```

#### State Management
- **Context API**: Global authentication state
- **Custom Hooks**: Feature-specific state (`useChat`, `useAuth`)
- **Local State**: Component-level state with `useState`

### Backend Architecture

#### Request Flow
```
HTTP Request
    │
    ▼
Express App
    │
    ▼
CORS Middleware
    │
    ▼
Body Parser
    │
    ▼
Cookie Parser
    │
    ▼
Authentication Middleware (verifyAuth)
    │
    ▼
Route Handler
    │
    ▼
Controller
    │
    ▼
Service Layer
    │
    ├──► Cache Check
    │       │
    │       ├──► Cache Hit → Return Cached Data
    │       └──► Cache Miss → Continue
    │
    ├──► External API Calls (Orchestrator)
    │       │
    │       ├──► Student Info API
    │       ├──► Curriculum API
    │       ├──► Schedule API
    │       └──► CGPA API
    │
    ├──► Data Normalization
    │
    ├──► LLM Processing (if needed)
    │
    └──► Cache Update
            │
            ▼
        Response
```

## Data Flow

### Chat Request Flow

```
1. User Input
   │
   ▼
2. Frontend: Submit message via useChat hook
   │
   ▼
3. POST /api/chat/stream
   │
   ▼
4. Authentication Middleware (verifyAuth)
   │
   ▼
5. Chat Controller (handleChatStream)
   │
   ├──► Fetch Dashboard Data (Orchestrator)
   │       │
   │       ├──► Check Cache
   │       │       ├──► Hit: Return cached
   │       │       └──► Miss: Fetch from APIs
   │       │
   │       └──► Normalize & Process Data
   │
   ├──► Intent Extraction (LLM)
   │
   ├──► Main LLM Call (callLlmWithDashboard)
   │       │
   │       ├──► Build Context
   │       ├──► Call OpenAI API
   │       └──► Stream Response (SSE)
   │
   └──► Save Conversation to Database
           │
           ▼
        Client receives streamed response
```

### Student Data Fetching Flow

```
1. Request: GET /api/students/curriculum
   │
   ▼
2. Authentication Middleware
   │
   ▼
3. Student Controller
   │
   ▼
4. External API Service
   │
   ├──► Build Request URL
   ├──► Add Authentication Headers
   └──► Fetch from External API
           │
           ▼
        Normalize Response
           │
           ▼
        Return to Controller
           │
           ▼
        Send JSON Response
```

## Technology Stack

### Frontend Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **UI Framework** | React 19 | Component-based UI |
| **Build Tool** | Vite | Fast development & build |
| **Routing** | React Router | Client-side routing |
| **Styling** | Tailwind CSS | Utility-first CSS |
| **State Management** | Context API + Hooks | Global & local state |
| **HTTP Client** | Fetch API | API communication |
| **Markdown** | React Markdown | Rich text rendering |

### Backend Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Runtime** | Node.js | JavaScript runtime |
| **Framework** | Express.js | Web application framework |
| **Database** | MongoDB | NoSQL database |
| **ODM** | Mongoose | MongoDB object modeling |
| **Authentication** | JWT | Token-based auth |
| **LLM** | OpenAI GPT-4o-mini | Language model |
| **Orchestration** | LangChain | LLM framework |

## Design Decisions

### 1. Server-Sent Events (SSE) vs WebSockets

**Decision**: Use SSE for streaming responses

**Rationale**:
- Simpler implementation
- One-way communication sufficient
- Better HTTP/2 compatibility
- Easier to debug

**Trade-offs**:
- No bidirectional communication
- Limited browser support (but sufficient)

### 2. Caching Strategy

**Decision**: In-memory caching with 5-minute TTL

**Rationale**:
- Reduces external API calls
- Improves response time
- Balances freshness and performance

**Implementation**:
```javascript
// Cache per user._id
// TTL: 5 minutes
// Key: `dashboard:${user._id}`
```

### 3. Data Normalization

**Decision**: Normalize all external API responses

**Rationale**:
- External APIs return inconsistent formats
- Ensures consistent data structure
- Easier to work with in frontend

**Example**:
```javascript
// Normalize curriculum data
const normalized = curriculumData.map(row => ({
  course_code: row.course_code || row.courseCode,
  course_title: row.course_title || row.courseTitle,
  // ... consistent structure
}));
```

### 4. Intent Extraction

**Decision**: Separate LLM call for intent classification

**Rationale**:
- Better query routing
- More accurate responses
- Can optimize based on intent

**Flow**:
```
User Query → Intent Extraction → Route Decision → Main LLM Call
```

## Scalability Considerations

### Current Limitations

1. **In-Memory Caching**: Not shared across instances
2. **Single Database**: No read replicas
3. **Synchronous Processing**: Some operations block

### Future Improvements

1. **Redis Caching**: Distributed cache
2. **Database Replication**: Read replicas for scaling
3. **Message Queue**: Async processing for heavy operations
4. **Load Balancing**: Multiple server instances
5. **CDN**: Static asset delivery

### Performance Optimizations

1. **Parallel API Calls**: Using `Promise.allSettled()`
2. **Caching**: 5-minute TTL reduces API calls
3. **Streaming**: SSE for instant user feedback
4. **Lazy Loading**: Code splitting in frontend
5. **Database Indexing**: Optimized queries

## Security Architecture

### Authentication Flow

```
1. User Login
   │
   ▼
2. External Auth Service (OAuth)
   │
   ▼
3. Receive Token
   │
   ▼
4. Create Session (MongoDB)
   │
   ▼
5. Generate JWT Token
   │
   ▼
6. Set HttpOnly Cookie
   │
   ▼
7. Redirect to Frontend
```

### Security Layers

1. **Network**: HTTPS only
2. **Authentication**: JWT tokens
3. **Authorization**: Role-based access (admin/student)
4. **Input Validation**: Sanitize all inputs
5. **CORS**: Restricted origins
6. **Environment Variables**: Sensitive data in `.env`

## Monitoring & Logging

### Logging Strategy

- **Request Logging**: All API requests logged
- **Error Logging**: Comprehensive error tracking
- **Performance Logging**: Response time tracking
- **Debug Logging**: Development mode only

### Metrics to Track

1. API response times
2. Cache hit rates
3. Error rates
4. User activity
5. LLM token usage

---

For more details, see:
- [README.md](README.md) - Project overview
- [EXAMPLES.md](EXAMPLES.md) - Usage examples
- [CONTRIBUTING.md](CONTRIBUTING.md) - Development guidelines

