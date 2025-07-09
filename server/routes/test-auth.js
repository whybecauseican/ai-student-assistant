// controllers/authController.js
import jwt from 'jsonwebtoken';
// import fetch from 'node-fetch'; // if not using native fetch (Node <18)
import Session from '../models/session.js'; // adjust path as needed
import User from '../models/user.js';

const PARENT_LOGIN_URL = 'https://edith.feutech.edu.ph/api/v1/account/login-ext';

const JWT_SECRET = process.env.JWT_SECRET;

// callback to handle creation of session in AIDA server
export const testHandleCallback = async (req, res) => {
    try {
        const { token, email, redirect_uri } = req.query;
        redirect_uri = 'http://172.31.6.49:5000';

        if (!token || !email || !redirect_uri) {
            return res.status(400).send('Missing token, email, or redirect_uri');
        }

        // Optional: validate redirect_uri against a whitelist
        const allowedRedirects = [
            'http://172.31.6.49:5000', // Add your server's IP
            'http://localhost:5173',
            'http://localhost:5174'
            // 'http://localhost:5174',
            // 'https://feutech-client.com'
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

export const unifiedLogin = async (req, res) => {
    // const { redirect_uri, token, email } = req.query;
    const { token, email } = req.query;

    //hardcoded redirect_uri for testing
    const redirect_uri = 'http://172.31.6.49:5000/';
    if (!redirect_uri) return res.status(400).send('Missing redirect_uri');

    // If token and email exist, you're in callback mode
    if (token && email) {
        try {
            const allowedRedirects = [
                'http://localhost:5173',
                'http://localhost:5174',
                'http://172.31.6.49:5000'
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
    // const loginURL = `${PARENT_LOGIN_URL}?redirect_uri=${encodeURIComponent(req.originalUrl)}`;
    const loginURL = `${PARENT_LOGIN_URL}`;

    return res.redirect(loginURL);
};
