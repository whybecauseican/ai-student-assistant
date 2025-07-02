import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

export const verifyAuth = async (req, res, next) => {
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

    req.user = user; // Attach full user document to request
    req.session = session;
    next();
  } catch (err) {
    console.error('Auth verification error:', err);
    return res.status(403).json({ message: 'Invalid or expired token' });
  }
};
