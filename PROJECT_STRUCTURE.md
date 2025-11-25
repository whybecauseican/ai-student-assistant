# 📁 AI Student Assistant - Project Structure Documentation

This document provides a detailed breakdown of the project structure, explaining the purpose of each directory and key files.

## Table of Contents

- [Root Directory](#root-directory)
- [Frontend Structure](#frontend-structure)
- [Backend Structure](#backend-structure)
- [Key Files Explained](#key-files-explained)

## Root Directory

```
ChatbotProject/
├── chatbot/                    # Frontend React application
├── server/                     # Backend Express application
├── README.md                   # Main project documentation
├── ARCHITECTURE.md             # System architecture details
├── EXAMPLES.md                 # Usage examples and API samples
├── CONTRIBUTING.md             # Contribution guidelines
├── PROJECT_STRUCTURE.md         # This file
├── SECURITY_CHECKLIST.md       # Security best practices
├── LICENSE                     # MIT License
└── .gitignore                  # Git ignore rules
```

## Frontend Structure

### `chatbot/` Directory

```
chatbot/
├── src/                        # Source code
│   ├── pages/                  # Page components
│   │   ├── HomePage/          # Home page
│   │   ├── ChatWindowPage/    # Chat interface
│   │   ├── ChatHistoryPage/   # Chat history
│   │   ├── BookmarksPage/     # Saved bookmarks
│   │   ├── LandingPage/       # Login/landing page
│   │   └── AdminPage/         # Admin dashboard
│   │
│   ├── features/               # Feature modules
│   │   ├── chatbot/           # Chat functionality
│   │   │   ├── components/    # Chat components
│   │   │   ├── hooks/         # Custom hooks (useChat)
│   │   │   └── services/      # Chat API services
│   │   │
│   │   ├── auth/              # Authentication
│   │   │   ├── components/   # Auth components
│   │   │   ├── hooks/         # useAuth hook
│   │   │   └── services/      # Auth API services
│   │   │
│   │   └── bookmarks/         # Bookmark management
│   │       ├── components/    # Bookmark components
│   │       ├── services/       # Bookmark API services
│   │       └── utils/         # Bookmark utilities
│   │
│   ├── components/             # Shared/reusable components
│   │   ├── LoadingScreen/     # Loading indicator
│   │   ├── ErrorBoundary/     # Error handling
│   │   └── ...                # Other shared components
│   │
│   ├── layouts/                # Layout components
│   │   ├── MainLayout/        # Main app layout
│   │   └── AuthLayout/        # Auth pages layout
│   │
│   ├── config/                 # Configuration files
│   │   └── api.js             # API configuration
│   │
│   ├── assets/                 # Static assets
│   │   ├── images/            # Image files
│   │   └── icons/             # Icon files
│   │
│   ├── App.jsx                # Main app component
│   ├── main.jsx               # Entry point
│   └── index.css              # Global styles
│
├── public/                     # Public static files
│   ├── favicon.ico            # Site icon
│   └── ...                    # Other public assets
│
├── .env.example                # Environment variables template
├── .gitignore                  # Git ignore rules
├── package.json               # Dependencies and scripts
├── vite.config.js             # Vite configuration
└── eslint.config.js           # ESLint configuration
```

### Key Frontend Files

#### `src/App.jsx`
- Main application component
- Sets up routing and providers
- Handles route protection

#### `src/features/chatbot/hooks/useChat.js`
- Custom hook for chat functionality
- Manages chat state and API calls
- Handles SSE streaming

#### `src/features/auth/services/authService.js`
- Authentication API calls
- Login/logout functionality
- Auth status checking

## Backend Structure

### `server/` Directory

```
server/
├── controllers/                # Request handlers
│   ├── auth-controllers/      # Authentication controllers
│   │   └── auth-controller.js
│   │
│   ├── chat-controllers/      # Chat controllers
│   │   └── chat-stream-controller.js
│   │
│   ├── student-controllers/   # Student data controllers
│   │   └── student-controller.js
│   │
│   ├── user-controllers/       # User management
│   └── admin-controllers/      # Admin operations
│
├── models/                     # Database models
│   ├── user.js                # User model
│   ├── session.js             # Session model
│   ├── conversation.js        # Conversation model
│   └── bookmark.js            # Bookmark model
│
├── routes/                     # Route definitions
│   ├── auth-routes.js         # Auth routes
│   ├── chat-routes.js         # Chat routes
│   ├── student-routes.js      # Student data routes
│   ├── user-routes.js         # User routes
│   ├── admin-routes.js        # Admin routes
│   └── bookmark-routes.js     # Bookmark routes
│
├── services/                   # Business logic services
│   ├── external-api-service.js        # External API calls
│   ├── student-dashboard-orchestrator.js  # Data orchestration
│   ├── student-data-helpers.js          # Data normalization
│   ├── student-data-cache.js            # Caching layer
│   ├── llm-student-orchestrated.js      # LLM integration
│   └── mcp-student-tools.js             # MCP tools
│
├── middleware/                 # Express middleware
│   ├── verify-auth.js         # Authentication middleware
│   └── require-admin.js      # Admin authorization
│
├── utils/                      # Utility functions
│   ├── admin-utils.js         # Admin utilities
│   └── ...                    # Other utilities
│
├── tests/                      # Test files
│   └── student-data-helpers.spec.mjs
│
├── builds/                     # Build artifacts (if any)
│
├── .env.example               # Environment variables template
├── .gitignore                 # Git ignore rules
├── package.json               # Dependencies and scripts
├── server.js                  # Application entry point
└── STUDENT_API_IMPLEMENTATION.md  # API documentation
```

### Key Backend Files

#### `server.js`
- Application entry point
- Express app setup
- Middleware configuration
- Route registration
- Server startup

#### `services/external-api-service.js`
- Handles all external API calls
- Manages authentication
- Error handling
- Response normalization

#### `services/student-dashboard-orchestrator.js`
- Orchestrates multiple API calls
- Parallel data fetching
- Data aggregation
- Computes metrics (GPA, retakes)

#### `controllers/chat-controllers/chat-stream-controller.js`
- Handles chat requests
- Manages SSE streaming
- Integrates with LLM
- Conversation management

#### `middleware/verify-auth.js`
- JWT token verification
- User authentication
- Session validation

## Key Files Explained

### Configuration Files

#### `.env.example`
Template for environment variables. Contains:
- Database connection strings
- API keys
- Service URLs
- CORS configuration

#### `package.json`
- Dependencies list
- Scripts (start, test, etc.)
- Project metadata

### Documentation Files

#### `README.md`
- Project overview
- Installation instructions
- Quick start guide
- Feature list

#### `ARCHITECTURE.md`
- System architecture
- Design patterns
- Technology decisions
- Scalability considerations

#### `EXAMPLES.md`
- Usage examples
- API request/response samples
- Code snippets
- Real-world use cases

#### `CONTRIBUTING.md`
- Contribution guidelines
- Coding standards
- PR process
- Testing requirements

## File Naming Conventions

### Frontend
- **Components**: PascalCase (`ChatWindow.jsx`)
- **Hooks**: camelCase starting with `use` (`useChat.js`)
- **Services**: camelCase (`authService.js`)
- **Utils**: camelCase (`bookmarkUtils.js`)

### Backend
- **Controllers**: kebab-case (`auth-controller.js`)
- **Models**: camelCase (`user.js`)
- **Services**: kebab-case (`external-api-service.js`)
- **Middleware**: kebab-case (`verify-auth.js`)
- **Routes**: kebab-case (`auth-routes.js`)

## Directory Purposes

### `controllers/`
Handles HTTP requests and responses. Each controller:
- Validates input
- Calls appropriate services
- Formats responses
- Handles errors

### `services/`
Contains business logic. Services:
- Process data
- Call external APIs
- Perform calculations
- Manage caching

### `models/`
Database schemas and models. Each model:
- Defines data structure
- Validates data
- Provides database operations

### `middleware/`
Express middleware functions:
- Authentication
- Authorization
- Error handling
- Request logging

### `routes/`
Route definitions that:
- Map URLs to controllers
- Apply middleware
- Define HTTP methods

## Import/Export Patterns

### Frontend
```javascript
// Named exports for components
export function ChatWindow() { ... }

// Default exports for pages
export default function HomePage() { ... }

// Barrel exports from features
export { useChat } from './hooks/useChat';
```

### Backend
```javascript
// Named exports for functions
export const handleChatStream = async (req, res) => { ... }

// Default exports for models
export default mongoose.model('User', userSchema);
```

## Best Practices

1. **Keep files focused**: One responsibility per file
2. **Use consistent naming**: Follow conventions
3. **Organize by feature**: Group related files
4. **Separate concerns**: Controllers, services, models
5. **Document complex logic**: Add comments where needed

---

For more information, see:
- [README.md](README.md) - Project overview
- [ARCHITECTURE.md](ARCHITECTURE.md) - Technical architecture
- [CONTRIBUTING.md](CONTRIBUTING.md) - Development guidelines

