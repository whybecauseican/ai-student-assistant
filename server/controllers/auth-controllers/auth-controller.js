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

  // const loginURL = `${PARENT_LOGIN_URL}?redirect_uri=${encodeURIComponent(redirect_uri)}`;
  const loginURL = `${PARENT_LOGIN_URL}`;

  res.redirect(loginURL);
};

// callback to handle creation of session in AIDA server
export const handleCallback = async (req, res) => {
  try {
    // const { token, email, redirect_uri } = req.query;
    const { token, email } = req.query;

    //hardcoded for now; redirect uri for website
    const redirect_uri = 'http://172.31.6.49:3000';
    if (!token || !email || !redirect_uri) {
      return res.status(400).send('Missing token, email, or redirect_uri');
    }

    // Optional: validate redirect_uri against a whitelist
    const allowedRedirects = [
      'http://localhost:3000',
      'http://172.31.6.49:3000',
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

    res.redirect(redirect_uri);
  } catch (error) {
    console.error('Callback error:', error);
    res.status(500).send('Internal server error');
  }
};

//for testing unifiedLogin
export const unifiedLogin = async (req, res) => {
  const { redirect_uri, token, email } = req.query;

  //hardcoded redirect_uri for testing
  // redirect_uri = 'http://172.31.6.49:5000';
  if (!redirect_uri) return res.status(400).send('Missing redirect_uri');

  // If token and email exist, you're in callback mode
  if (token && email) {
    try {
      const allowedRedirects = [
        'http://localhost:5173',
        'http://localhost:5174',
        'http://172.31.6.49:5000',
        // 'https://feutech-client.com'
      ];

      if (!allowedRedirects.some(uri => redirect_uri.startsWith(uri))) {
        return res.status(400).send('Invalid redirect_uri');
      }

      let session = await Session.findOne({ email });
      if (!session) {
        session = await Session.create({ email, token });
      }

      let user = await User.findOne({ email });
      if (!user) {
        const response = await fetch(`https://edith.feutech.edu.ph/api/v1/account/user?access_token=${token}&identification=${email}`);
        const userData = await response.json();

        user = await User.create({
          email,
          name: userData.complete_name || '',
          course: userData.degree || ''
        });
      }

      const jwtPayload = { sessionId: session._id };
      const jwtToken = jwt.sign(jwtPayload, JWT_SECRET, { expiresIn: '1h' });

      res.cookie('auth_token', jwtToken, {
        httpOnly: true,
        secure: false,
        sameSite: 'Lax',
        maxAge: 24 * 60 * 60 * 1000,
      });

      return res.redirect(redirect_uri);
    } catch (error) {
      console.error('Login callback failed:', error);
      return res.status(500).send('Internal server error');
    }
  }

  // Otherwise, redirect to parent login URL
  const loginURL = `${PARENT_LOGIN_URL}?redirect_uri=${encodeURIComponent(req.originalUrl)}`;
  // const loginURL = `${PARENT_LOGIN_URL}`;

  return res.redirect(loginURL);
};

export const getMe = (req, res) => {
  const { email, name } = req.user;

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

// export const logoutUser = async (req, res) => {
//   try {
//     // Remove session from DB
//     const sessionId = req.session._id; // or req.session.id
//     await Session.deleteOne({ _id: sessionId });

//     res.clearCookie('auth_token', {
//       httpOnly: true,
//       secure: false, // set to true in production
//       sameSite: 'Lax', //not sure about this
//     });

//     const logoutUrl = "https://login.microsoftonline.com/common/oauth2/v2.0/logout?post_logout_redirect_uri=http://172.31.6.49:3000/";
//     return res.redirect(logoutUrl);
//   } catch (error) {
//     console.error('Logout failed:', error);
//     res.status(500).json({ message: 'Logout failed' });
//   }
// };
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
          name: user.name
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
