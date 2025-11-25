# 🤖 AI Student Assistant Chatbot

<div align="center">

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.18-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-6.0-47A248?logo=mongodb&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4o--mini-412991?logo=openai&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green.svg)

**A full-stack AI-powered chatbot application designed to assist university students with academic information, grades, schedules, and campus resources.**

[Features](#-key-features) • [Installation](#-getting-started) • [Documentation](#-documentation) • [Examples](#-examples) • [Architecture](#-architecture)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
- [Project Structure](#-project-structure)
- [API Documentation](#-api-documentation)
- [Architecture](#-architecture)
- [Examples](#-examples)
- [Security](#-security)
- [Contributing](#-contributing)
- [License](#-license)

## 🎯 Overview

**AI Student Assistant** is an intelligent chatbot that provides students with instant, conversational access to their academic information. Built with modern web technologies and powered by OpenAI's GPT models, it understands natural language queries and delivers personalized responses about grades, schedules, GPA, and campus resources.

### Problem Statement

University students often struggle to quickly access their academic information, requiring multiple logins to different systems and navigating complex interfaces. This AI Student Assistant solves this by providing a single, conversational interface that understands natural language and retrieves information instantly.

### Solution

The system integrates with student information systems, processes queries using advanced NLP, and delivers responses through a user-friendly chat interface. It supports multiple languages (English, Tagalog, Taglish) and provides real-time streaming responses.

## ✨ Key Features

### 🤖 **AI-Powered Chat Interface**
- **Natural Language Processing**: Understands student queries in multiple languages
- **Context-Aware Conversations**: Maintains conversation history for better context
- **Real-Time Streaming**: Server-Sent Events (SSE) for instant responses
- **Multi-Language Support**: English, Tagalog, and Taglish

### 📊 **Student Data Integration**
- **Academic Records**: Curriculum, grades, GPA, and transcripts
- **Schedule Management**: Class schedules and timetables
- **Grade Tracking**: CGPA, TGPA, and individual course grades
- **Attendance Records**: Track attendance and absences
- **Retake Analysis**: Identify and analyze retake subjects

### 🔐 **Authentication & Security**
- JWT-based authentication system
- Protected routes and API endpoints
- Secure session management
- Environment-based configuration for sensitive data

### 💾 **Additional Features**
- **Chat History**: Save and review past conversations
- **Bookmarks**: Save important messages and responses
- **Export Functionality**: Export conversations and data
- **Admin Dashboard**: Manage users and system settings
- **Caching System**: Optimized data retrieval (5-minute TTL)
- **Intent Extraction**: Smart query classification

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|------------|---------|
| **React 19** | Modern UI library with latest features |
| **Vite** | Fast build tool and dev server |
| **React Router** | Client-side routing |
| **Tailwind CSS** | Utility-first CSS framework |
| **React Markdown** | Markdown rendering for chat messages |
| **Lucide React** | Beautiful icon library |

### Backend
| Technology | Purpose |
|------------|---------|
| **Node.js** | JavaScript runtime environment |
| **Express.js** | Web application framework |
| **MongoDB** | NoSQL database (via Mongoose) |
| **JWT** | Secure authentication tokens |
| **OpenAI API** | LLM integration (GPT-4o-mini) |
| **LangChain** | LLM orchestration framework |

### Key Libraries
- `@langchain/openai` - OpenAI integration
- `@langchain/core` - Core LangChain functionality
- `mongoose` - MongoDB ODM
- `jsonwebtoken` - JWT handling
- `cookie-parser` - Cookie management

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v18 or higher)
- **MongoDB** (local or cloud instance like MongoDB Atlas)
- **npm** or **yarn**
- **OpenAI API Key** ([Get one here](https://platform.openai.com/api-keys))

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/ChatbotProject.git
   cd ChatbotProject
   ```

2. **Install backend dependencies**
   ```bash
   cd server
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../chatbot
   npm install
   ```

4. **Set up environment variables**

   Copy the example files and configure:
   ```bash
   # Backend
   cd ../server
   cp .env.example .env
   # Edit .env with your configuration
   
   # Frontend
   cd ../chatbot
   cp .env.example .env
   # Edit .env with your configuration
   ```

   See [Environment Variables](#environment-variables) section for details.

5. **Start the application**

   ```bash
   # Terminal 1: Start backend
   cd server
   npm start
   
   # Terminal 2: Start frontend
   cd chatbot
   npm run dev
   ```

6. **Access the application**
   - Open `http://localhost:3000` in your browser
   - Login with your credentials

### Environment Variables

**Backend (`server/.env`):**
```env
PORT=3001
MONGO_URI=mongodb://localhost:27017/your_database
JWT_SECRET=your_jwt_secret_key
OPENAI_API_KEY=sk-your_openai_api_key
EXTERNAL_API_BASE_URL=your_external_api_url
EXTERNAL_API_USERNAME=your_api_username
EXTERNAL_API_PASSWORD=your_api_password
PARENT_LOGIN_URL=your_auth_service_url
EDITH_API_BASE_URL=your_edith_api_url
FRONTEND_REDIRECT_URI=http://localhost:3000
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
ALLOWED_REDIRECT_URIS=http://localhost:3000
```

**Frontend (`chatbot/.env`):**
```env
VITE_API_URL=http://localhost:3001
VITE_FRONTEND_URL=http://localhost:3000
```

> ⚠️ **Important**: Never commit `.env` files. Use `.env.example` as a template.

## 📁 Project Structure

```
ChatbotProject/
├── chatbot/                    # Frontend React application
│   ├── src/
│   │   ├── pages/             # Page components (Home, Chatbot, etc.)
│   │   ├── features/          # Feature modules
│   │   │   ├── chatbot/       # Chat functionality
│   │   │   ├── auth/          # Authentication
│   │   │   └── bookmarks/     # Bookmark management
│   │   ├── components/        # Reusable UI components
│   │   ├── layouts/           # Layout components
│   │   └── config/            # Configuration files
│   ├── public/                # Static assets
│   └── package.json
│
├── server/                     # Backend Express application
│   ├── controllers/           # Request handlers
│   │   ├── auth-controllers/
│   │   ├── chat-controllers/
│   │   └── student-controllers/
│   ├── models/                # Database models (User, Session, etc.)
│   ├── routes/                # API route definitions
│   ├── services/              # Business logic
│   │   ├── external-api-service.js
│   │   ├── student-dashboard-orchestrator.js
│   │   └── llm-student-orchestrated.js
│   ├── middleware/            # Express middleware (auth, admin)
│   ├── utils/                 # Utility functions
│   ├── tests/                 # Test files
│   └── server.js              # Entry point
│
├── README.md                   # This file
├── ARCHITECTURE.md            # Detailed architecture documentation
├── EXAMPLES.md                # Usage examples and API samples
├── CONTRIBUTING.md            # Contribution guidelines
├── SECURITY_CHECKLIST.md      # Security best practices
└── LICENSE                     # MIT License
```

For detailed structure, see [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md).

## 📡 API Documentation

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/login` | User login |
| `POST` | `/api/auth/logout` | User logout |
| `GET` | `/api/auth/verify` | Verify authentication token |
| `GET` | `/api/auth/status` | Check authentication status |

### Chat Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/chat/stream` | Stream chat responses (SSE) |
| `POST` | `/api/chat` | Non-streaming chat endpoint |
| `GET` | `/api/chat/conversations` | Get user conversations |
| `GET` | `/api/chat/conversations/:id` | Get specific conversation |

### Student Data Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/students/info` | Get student information |
| `GET` | `/api/students/curriculum` | Get curriculum with grades |
| `GET` | `/api/students/schedule` | Get class schedule |
| `GET` | `/api/students/cgpa` | Get CGPA data |
| `GET` | `/api/students/tgpa` | Get term GPA records |
| `GET` | `/api/students/final-grades` | Get final grades (TOR) |
| `GET` | `/api/students/ocrs-grades` | Get OCRS assessment grades |

### Bookmarks Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/bookmarks` | Get user bookmarks |
| `POST` | `/api/bookmarks` | Create a bookmark |
| `DELETE` | `/api/bookmarks/:id` | Delete a bookmark |

For detailed API examples, see [EXAMPLES.md](EXAMPLES.md).

## 🏗️ Architecture

### System Architecture

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│   Client    │────────│   Express    │────────│   MongoDB   │
│  (React)    │         │   Server     │         │  Database   │
└─────────────┘         └──────────────┘         └─────────────┘
                              │
                              │
                    ┌─────────┴─────────┐
                    │                   │
            ┌───────▼──────┐    ┌───────▼──────┐
            │   OpenAI     │    │  External    │
            │     API      │    │  SIS APIs    │
            └─────────────┘    └──────────────┘
```

### Data Flow

1. **User Input** → Frontend receives user query
2. **Authentication** → JWT token validated
3. **Intent Extraction** → LLM classifies query intent
4. **Data Fetching** → Orchestrator fetches from SIS APIs
5. **Data Processing** → Normalization and computation
6. **LLM Processing** → Context-aware response generation
7. **Streaming Response** → SSE streams response to client

### Key Design Patterns

- **MVC Architecture**: Separation of concerns
- **Orchestration Pattern**: Centralized data aggregation
- **Caching Strategy**: 5-minute TTL for performance
- **Middleware Chain**: Authentication, validation, error handling

For detailed architecture documentation, see [ARCHITECTURE.md](ARCHITECTURE.md).

## 💡 Examples

### Example Queries

**Academic Information:**
```
User: "What's my GPA?"
Assistant: "Your overall CGPA is 3.75. Here's a breakdown by term..."

User: "Show me my schedule for this week"
Assistant: "Here's your schedule for this week: [Schedule details]"

User: "What subjects am I failing?"
Assistant: "You have 2 failing subjects: [Subject details]"
```

**Natural Language:**
```
User: "Ano ang grades ko sa Math?"
Assistant: "Your Math grades are: [Grade details]"

User: "Kailan ang exam ko?"
Assistant: "Based on your schedule, your exams are on: [Exam dates]"
```

For more examples and API response samples, see [EXAMPLES.md](EXAMPLES.md).

## 🔒 Security

### Security Features

- ✅ **JWT Authentication**: Secure token-based authentication
- ✅ **Environment Variables**: Sensitive data stored in `.env`
- ✅ **CORS Protection**: Configured allowed origins
- ✅ **Input Validation**: Sanitized user inputs
- ✅ **Secure Cookies**: HttpOnly, SameSite cookies
- ✅ **API Rate Limiting**: Prevents abuse

### Best Practices

- Never commit `.env` files
- Use strong JWT secrets
- Regularly update dependencies
- Monitor API usage
- Implement proper error handling

For security checklist, see [SECURITY_CHECKLIST.md](SECURITY_CHECKLIST.md).

## 🧪 Testing

Run backend tests:
```bash
cd server
npm test
```

## 📚 Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) - Detailed system architecture
- [EXAMPLES.md](EXAMPLES.md) - Usage examples and API samples
- [CONTRIBUTING.md](CONTRIBUTING.md) - Contribution guidelines
- [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) - Project organization
- [SECURITY_CHECKLIST.md](SECURITY_CHECKLIST.md) - Security best practices

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guidelines](CONTRIBUTING.md) first.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👤 Author

**John Rey Luis A. Dasmariñas**

- GitHub: [@yourusername](https://github.com/yourusername)
- LinkedIn: [Your LinkedIn](https://linkedin.com/in/yourprofile)
- Email: your.email@example.com

## 🙏 Acknowledgments

- **University** - For providing the project context and requirements
- **OpenAI** - For GPT API access and documentation
- **Open Source Community** - For the amazing libraries and tools
- **Contributors** - All those who helped improve this project

## 📸 Screenshots

_Add screenshots of your application here_

## 🔮 Future Enhancements

- [ ] Multi-language support expansion
- [ ] Voice input/output capabilities
- [ ] Mobile app version (React Native)
- [ ] Advanced analytics dashboard
- [ ] Integration with more external services
- [ ] Enhanced admin features
- [ ] Real-time notifications
- [ ] Offline mode support

---

<div align="center">

**Made with ❤️ by John Rey Luis A. Dasmariñas**

⭐ Star this repo if you find it helpful!

</div>
