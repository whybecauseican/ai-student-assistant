import dotenv from "dotenv";
//Load env file
dotenv.config();

import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";

import chatStreamRoutes from "./routes/chat-routes.js"
import authRoutes from './routes/auth-routes.js';

//for testing; delete later
// import testAuth from './routes/test-auth.js'
import { testHandleCallback, unifiedLogin } from "./routes/test-auth.js";


//Create instance of Express application
const app = express();

//Apply Middleware

const allowedOrigins = [
  'http://172.31.6.49:3000',
  'https://edith.feutech.edu.ph'
];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true); // allow requests from allowedOrigins or no origin (like curl, Postman)
    } else {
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
  console.log("✅ MongoDB Connected Successfully");
}).catch((err) => {
  console.error("❌ MongoDB Connection Error:", err);
  process.exit(1);
});

//api routes
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatStreamRoutes);

//for testing; delete later
app.get('/', unifiedLogin);

//Start Server
app.listen(process.env.PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${process.env.PORT}`);
});