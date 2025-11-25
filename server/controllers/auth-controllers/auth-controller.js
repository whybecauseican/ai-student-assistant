// controllers/authController.js
import jwt from 'jsonwebtoken';
// import fetch from 'node-fetch'; // if not using native fetch (Node <18)
import Session from '../../models/session.js'; // adjust path as needed
import User from '../../models/user.js';
import { isAdminEmail } from '../../utils/admin-utils.js';

const PARENT_LOGIN_URL = process.env.PARENT_LOGIN_URL || '';
const EDITH_API_BASE_URL = process.env.EDITH_API_BASE_URL || '';
const FRONTEND_REDIRECT_URI = process.env.FRONTEND_REDIRECT_URI || 'http://localhost:3000';
const JWT_SECRET = process.env.JWT_SECRET;

if (!PARENT_LOGIN_URL) {
  throw new Error('PARENT_LOGIN_URL is not configured. Set it in the environment.');
}

if (!EDITH_API_BASE_URL) {
  throw new Error('EDITH_API_BASE_URL is not configured. Set it in the environment.');
}

// redirect to EdITH Login Page
export const startLogin = (req, res) => {
  const { redirect_uri } = req.query;

  if (!redirect_uri) return res.status(400).send('Missing redirect_uri');

  // const loginURL = `${PARENT_LOGIN_URL}?redirect_uri=${encodeURIComponent(redirect_uri)}`;
  const loginURL = `${PARENT_LOGIN_URL}`;

  res.redirect(loginURL);
};

// callback to handle creation of session in AIDA server
export const handleCallback = async (req, res) => {
  try {
    // const { token, email, redirect_uri } = req.query;
    const { token, email } = req.query;

    // Use environment variable for redirect URI, with fallback
    const redirect_uri = req.query.redirect_uri || FRONTEND_REDIRECT_URI;
    if (!token || !email || !redirect_uri) {
      return res.status(400).send('Missing token, email, or redirect_uri');
    }

    // Optional: validate redirect_uri against a whitelist from environment
    const allowedRedirectsEnv = process.env.ALLOWED_REDIRECT_URIS || '';
    const allowedRedirects = allowedRedirectsEnv
      ? allowedRedirectsEnv.split(',').map(uri => uri.trim())
      : ['http://localhost:3000', FRONTEND_REDIRECT_URI].filter(Boolean);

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
    
    // TODO: Remove dummy account mapping when real login API supplies id_number
    // Map dummy accounts to id_numbers (actual API id vs display alias)
    const dummyAccountMapping = {
      'ttdummy2@fit.edu.ph': { apiId: '202311207', displayId: '202311207' },
      'ttdummy@fit.edu.ph': { apiId: '202411635', displayId: '202411635' },
    };
    
    const mappingEntry = dummyAccountMapping[email] || null;
    const id_number = mappingEntry?.apiId || null;
    const display_id_number = mappingEntry?.displayId || id_number;
    const isAdmin = isAdminEmail(email);

    if (!user) {
      // Fetch user data from parent system
      const response = await fetch(`${EDITH_API_BASE_URL}/api/v1/account/user?access_token=${token}&identification=${email}`);
      const userData = await response.json();

      const name = userData.complete_name || '';

      user = await User.create({
        email,
        name,
        course: userData.degree || '',
        id_number: id_number, // Set id_number for dummy accounts
        display_id_number: display_id_number || id_number,
        // Add more fields if you want: e.g. canvas_id, specialization, etc.
      });
      // console.log(`✅ New user created: ${email} with id_number: ${id_number || 'N/A'}`);
    } else {
      // Always update id_number for dummy accounts (force update)
      if (mappingEntry) {
        const currentIdNumber = user.id_number || '';
        const currentDisplayId = user.display_id_number || '';
        // Force update id_number/display_id_number for dummy accounts - always set them
        user.id_number = id_number;
        user.display_id_number = display_id_number || id_number;
        await user.save();
        if (currentIdNumber !== id_number || currentDisplayId !== user.display_id_number) {
          // console.log(`✅ Updated IDs for ${email}: id_number ${currentIdNumber || 'NOT SET'} → ${id_number}, display ${currentDisplayId || 'NOT SET'} → ${user.display_id_number}`);
        }
      } else {
        // console.log(`⚠️ No id_number mapping found for ${email}`);
      }
    }
    // Do we need this: ?
    // window.history.replaceState({}, document.title, window.location.pathname);

    const jwtPayload = { sessionId: session._id };
    const jwtToken = jwt.sign(jwtPayload, JWT_SECRET, { expiresIn: '1d' });

    res.cookie('auth_token', jwtToken, {
      httpOnly: true,
      secure: false, // true in production
      sameSite: 'Lax', // 'None' for cross-domain with HTTPS or Strict
      maxAge: 24 * 60 * 60 * 1000,
    });

    console.log(`🔐 Login successful: ${email} | role: ${isAdmin ? 'admin' : 'student'}`);

    res.redirect(redirect_uri);
  } catch (error) {
    console.error('Callback error:', error);
    res.status(500).send('Internal server error');
  }
};

export const getMe = (req, res) => {
  const { email, name } = req.user;

  try {
    res.json({
      message: 'Authenticated successfully',
      email: email,
      name: name,
      isAdmin: isAdminEmail(email),
    });

  } catch (error) {
    console.error('Error in getMe controller:', error);
    res.status(500).json({
      message: 'Internal server error',
    });
  }
};

export const logoutUser = async (req, res) => {
  try {
    // Remove session
    const sessionId = req.session?._id;
    if (sessionId) {
      await Session.deleteOne({ _id: sessionId });
    }

    // Clear cookie
    res.clearCookie('auth_token', {
      httpOnly: true,
      secure: false, // true in production
      sameSite: 'Lax',
    });

    // ✅ Don't redirect — just send success
    return res.sendStatus(204);
  } catch (error) {
    console.error('Logout failed:', error);
    res.status(500).json({ message: 'Logout failed' });
  }
};


// NEW: Check authentication status without middleware
export const checkAuthStatus = async (req, res) => {
  try {
    const token = req.cookies.auth_token;

    if (!token) {
      return res.status(200).json({
        isAuthenticated: false,
        user: null
      });
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const sessionId = decoded.sessionId;

      if (!sessionId) {
        return res.status(200).json({
          isAuthenticated: false,
          user: null
        });
      }

      const session = await Session.findById(sessionId);
      if (!session) {
        return res.status(200).json({
          isAuthenticated: false,
          user: null
        });
      }

      const user = await User.findOne({ email: session.email });
      if (!user) {
        return res.status(200).json({
          isAuthenticated: false,
          user: null
        });
      }

      return res.status(200).json({
        isAuthenticated: true,
        user: {
          email: user.email,
          name: user.name,
          isAdmin: isAdminEmail(user.email),
        }
      });

    } catch (jwtError) {
      // Invalid or expired token
      return res.status(200).json({
        isAuthenticated: false,
        user: null
      });
    }

  } catch (error) {
    console.error('Auth status check error:', error);
    return res.status(500).json({
      message: 'Internal server error',
      isAuthenticated: false,
      user: null
    });
  }
};
