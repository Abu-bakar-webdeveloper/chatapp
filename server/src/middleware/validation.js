import asyncHandler from '../utils/asyncHandler.js';

const validateSignup = asyncHandler(async (req, res, next) => {

    
    if (!req.body) {
        return res.status(400).json({ message: 'Request body is missing' });
    }


    const { name, email, password } = req.body;



    // Check if all required fields are present
    if (!name || !email || !password) {
        return res.status(400).json({ message: 'Please provide name, email, and password' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ message: 'Please provide a valid email' });
    }

    // Validate password length
    if (password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    next();
});

const validateLogin = asyncHandler(async (req, res, next) => {
    const { email, password } = req.body;

    // Check if all required fields are present
    if (!email || !password) {
        return res.status(400).json({ message: 'Please provide email and password' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ message: 'Please provide a valid email' });
    }

    next();
});

export { validateSignup, validateLogin };