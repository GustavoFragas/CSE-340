import bcrypt from 'bcrypt';
import { body, validationResult } from 'express-validator';
import { createUser, authenticateUser, getAllUsers } from '../models/users.js';
import { getVolunteeredProjects } from '../models/volunteers.js';

const userRegistrationValidation = [
    body('name')
        .isString().withMessage('Name is required').bail()
        .trim()
        .notEmpty().withMessage('Name is required').bail()
        .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
    body('email')
        .isString().withMessage('Please provide a valid email address').bail()
        .trim()
        .toLowerCase()
        .isLength({ max: 100 }).withMessage('Email cannot exceed 100 characters').bail()
        .isEmail().withMessage('Please provide a valid email address'),
    body('password')
        .isString().withMessage('Password is required').bail()
        .custom(value => value.trim().length > 0).withMessage('Password is required').bail()
        .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
        .withMessage('Password cannot exceed 72 bytes')
];

const showUserRegistrationForm = async (req, res) => {
    const title = 'Register';
    res.render('register', { title });
};

const processUserRegistrationForm = async (req, res) => {
    const results = validationResult(req);
    if (!results.isEmpty()) {
        results.array().forEach(error => req.flash('error', error.msg));
        return res.redirect('/register');
    }

    const { name, email, password } = req.body;

    try {
        const passwordHash = await bcrypt.hash(password, 10);
        const userId = await createUser(name, email, passwordHash);

        if (!userId) {
            req.flash('error', 'An account with this email already exists. Please use another email address.');
            return res.redirect('/register');
        }
    } catch {
        throw new Error('Unable to register your account. Please try again later.');
    }

    req.flash('success', 'Account registered successfully!');
    res.redirect('/');
};

const showLoginForm = (req, res) => {
    res.render('login', { title: 'Login' });
};

const processLoginForm = async (req, res, next) => {
    const { email, password } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const validInput = normalizedEmail.length > 0 && normalizedEmail.length <= 100
        && typeof password === 'string' && password.length > 0
        && Buffer.byteLength(password, 'utf8') <= 72;

    try {
        const user = validInput ? await authenticateUser(normalizedEmail, password) : null;
        if (!user) {
            req.flash('error', 'Invalid email or password. Please try again.');
            return req.session.save(error => {
                if (error) return next(error);
                res.redirect('/login');
            });
        }

        req.session.regenerate(error => {
            if (error) return next(error);

            req.session.user = user;
            req.flash('success', 'Login successful!');
            req.session.save(error => {
                if (error) return next(error);
                if (process.env.NODE_ENV === 'development') {
                    console.log('User logged in successfully.');
                }
                res.redirect('/dashboard');
            });
        });
    } catch (error) {
        next(error);
    }
};

const processLogout = (req, res, next) => {
    // Regenerate removes the authenticated session and lets the logout flash persist.
    req.session.regenerate(error => {
        if (error) return next(error);

        req.flash('success', 'Logout successful!');
        req.session.save(error => {
            if (error) return next(error);
            res.redirect('/login');
        });
    });
};

const requireLogin = (req, res, next) => {
    if (!req.session?.user) {
        req.flash('error', 'Please log in to access this page.');
        return res.redirect('/login');
    }

    next();
};

const showDashboard = async (req, res) => {
    const { user_id, name, email } = req.session.user;
    res.set('Cache-Control', 'no-store');
    const projects = await getVolunteeredProjects(user_id);
    res.render('dashboard', { title: 'Dashboard', name, email, projects });
};

const showUsersPage = async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const users = await getAllUsers();
    res.render('users', { title: 'Users', users });
};

const requireRole = (role, redirectTo = '/') => (req, res, next) => {
    const userRole = req.session?.user?.role_name;
    if (userRole && userRole === role) {
        return next();
    }

    req.flash('error', 'Access denied. Please log in with an account that has the required role or contact an administrator.');
    return res.redirect(redirectTo);
};

export { showUserRegistrationForm, processUserRegistrationForm, userRegistrationValidation, showLoginForm, processLoginForm, processLogout, requireLogin, showDashboard, showUsersPage, requireRole };
