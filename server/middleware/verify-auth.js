import jwt from 'jsonwebtoken';
import Session from '../models/session.js';
import User from '../models/user.js';
import { isAdminEmail } from '../utils/admin-utils.js';

const JWT_SECRET = process.env.JWT_SECRET;

export const verifyAuth = async (req, res, next) => {
  //change so that token will be from the header instead of accessing the cookies 
  const token = req.cookies.auth_token;

  if (!token) {
    return res.status(401).json({ message: 'Not authenticated' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const sessionId = decoded.sessionId;

    if (!sessionId) {
      return res.status(401).json({ message: 'Invalid session' });
    }

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(401).json({ message: 'Session not found' });
    }

    const user = await User.findOne({ email: session.email });
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    const isAdmin = isAdminEmail(user.email);
    user.isAdmin = isAdmin;

    req.user = user; // Attach full user document to request
    req.session = session;
    req.isAdmin = isAdmin;
    next();
  } catch (err) {
    console.error('Auth verification error:', err);
    return res.status(403).json({ message: 'Invalid or expired token' });
  }
};
