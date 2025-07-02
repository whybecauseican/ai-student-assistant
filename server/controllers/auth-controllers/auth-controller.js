// controllers/authController.js
import jwt from 'jsonwebtoken';
// import fetch from 'node-fetch'; // if not using native fetch (Node <18)
import Session from '../../models/session.js'; // adjust path as needed
import User from '../../models/user.js';

const PARENT_LOGIN_URL = 'https://edith.feutech.edu.ph/api/v1/account/login-ext';
const JWT_SECRET = process.env.JWT_SECRET;

// redirect to EdITH Login Page
export const startLogin = (req, res) => {
  const { redirect_uri } = req.query;

  if (!redirect_uri) return res.status(400).send('Missing redirect_uri');

  const loginURL = `${PARENT_LOGIN_URL}?redirect_uri=${encodeURIComponent(redirect_uri)}`;
  res.redirect(loginURL);
};

// callback to handle creation of session in AIDA server
export const handleCallback = async (req, res) => {
  try {
    const { token, email, redirect_uri } = req.query;

    if (!token || !email || !redirect_uri) {
      return res.status(400).send('Missing token, email, or redirect_uri');
    }

    // Optional: validate redirect_uri against a whitelist
    const allowedRedirects = [
      'http://localhost:5173',
      'http://localhost:5174',
      'https://feutech-client.com'
    ];

    if (!allowedRedirects.some(uri => redirect_uri.startsWith(uri))) {
      return res.status(400).send('Invalid redirect_uri');
    }

    // Check for existing session
    let session = await Session.findOne({ email });

    if (!session) {
      session = await Session.create({ email, token });
    }

    // Check if user exists
    let user = await User.findOne({ email });
    if (!user) {
      // Fetch user data from parent system
      const response = await fetch(`https://edith.feutech.edu.ph/api/v1/account/user?access_token=${token}&identification=${email}`);
      const userData = await response.json();

      const name = userData.complete_name || '';

      user = await User.create({
        email,
        name,
        course: userData.degree || ''
        // Add more fields if you want: e.g. canvas_id, specialization, etc.
      });
    }

    const jwtPayload = { sessionId: session._id };
    const jwtToken = jwt.sign(jwtPayload, JWT_SECRET, { expiresIn: '1h' });

    res.cookie('auth_token', jwtToken, {
      httpOnly: true,
      secure: false, // true in production
      sameSite: 'Lax', // 'None' for cross-domain with HTTPS or Strict
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.redirect(redirect_uri);
  } catch (error) {
    console.error('Callback error:', error);
    res.status(500).send('Internal server error');
  }
};

export const getMe = (req, res) => {
  const { email,name } = req.user;

  try {
    res.json({
      message: 'Authenticated successfully',
      email: email,
      name: name
    });

  } catch (error) {
    console.error('Error in getMe controller:', error);
    res.status(500).json({
      message: 'Internal server error',
    });
  }
};

export const logoutUser = async(req, res) => {
  try {
    // Remove session from DB
    const sessionId = req.session._id; // or req.session.id

    await Session.deleteOne({ _id: sessionId });

    res.clearCookie('auth_token', {
      httpOnly: true,
      secure: false, // set to true in production
      sameSite: 'Strict',
    });

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout failed:', error);
    res.status(500).json({ message: 'Logout failed' });
  }
};

