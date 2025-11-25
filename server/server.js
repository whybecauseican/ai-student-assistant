import dotenv from "dotenv";
//Load env file
dotenv.config();

import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";

import chatStreamRoutes from "./routes/chat-routes.js"
import authRoutes from './routes/auth-routes.js';
import userRoutes from './routes/user-routes.js';
import studentRoutes from './routes/student-routes.js';
import exportRoutes from './routes/export-routes.js';
import adminRoutes from './routes/admin-routes.js';
import bookmarkRoutes from './routes/bookmark-routes.js';

//Create instance of Express application
const app = express();

//Apply Middleware

// Get allowed origins from environment variable, with fallback for development
const allowedOriginsEnv = process.env.ALLOWED_ORIGINS || '';
const allowedOrigins = allowedOriginsEnv
  ? allowedOriginsEnv.split(',').map(origin => origin.trim())
  : ['http://localhost:3000', 'http://localhost:3001'];

const corsOptions = {
  origin: function (origin, callback) {
    // Log the origin for debugging
    // if (origin) {
    //   console.log(`🌐 CORS check - Request origin: ${origin}`);
    // }
    
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true); // allow requests from allowedOrigins or no origin (like curl, Postman)
    } else {
      console.error(`❌ CORS blocked - Origin: ${origin || 'undefined'} | Allowed: ${allowedOrigins.join(', ')}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Handle OPTIONS preflight requests
app.options('*', cors(corsOptions));

// app.use(cors());
app.use(express.json());
app.use(cookieParser());

//Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
  dbName: 'AIDA'
}).then(() => {
  // console.log("✅ MongoDB Connected Successfully");
}).catch((err) => {
  console.error("❌ MongoDB Connection Error:", err);
  process.exit(1);
});

//api routes
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatStreamRoutes);
app.use('/api/users', userRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/bookmarks', bookmarkRoutes);

// Set server timeout to 2 minutes for long-running requests (especially chat streaming)
const server = app.listen(process.env.PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${process.env.PORT}`);
  console.log('\n📋 Available Student API Endpoints:');
  console.log('   ✅ GET /api/students/curriculum - Get student curriculum with grades');
  console.log('   ✅ GET /api/students/info - Get student information');
  console.log('   ✅ GET /api/students/schedule - Get student schedule');
  console.log('   ✅ GET /api/students/cgpa - Get student CGPA');
  console.log('   ✅ GET /api/students/final-grades - Get final grades (TOR)');
  console.log('   ✅ GET /api/students/tgpa - Get term GPA (TGPA) records');
  console.log('   ✅ GET /api/students/ocrs-grades - Get OCRS assessment grades');
  console.log('   ✅ GET /api/students/attendance - Get attendance records (late/absent)');
  console.log('   💡 All endpoints require authentication\n');
});

// Set server timeout to 2 minutes (120000ms) for long-running requests
server.timeout = 120000;
server.keepAliveTimeout = 120000;
server.headersTimeout = 120000;