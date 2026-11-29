import jwt from 'jsonwebtoken';
import User from '../models/User.js';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const cookieName = 'campussphere_token';
const tokenLifetime = (process.env.JWT_EXPIRES_IN || '7d');
function cookieOptions(includeMaxAge = true) {
    const options = {
        httpOnly: true,
        secure: process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
    };
    if (includeMaxAge)
        options.maxAge = 7 * 24 * 60 * 60 * 1000;
    return options;
}
function issueSession(user, response) {
    const secret = process.env.JWT_SECRET;
    if (!secret)
        throw new Error('JWT_SECRET is required before issuing a session');
    const token = jwt.sign({ sub: user._id.toString(), role: user.role }, secret, { expiresIn: tokenLifetime });
    response.cookie(cookieName, token, cookieOptions());
}
function validString(value, min, max) {
    return typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;
}
function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function hasErrorCode(error, code) {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === code;
}
export async function register(request, response, next) {
    try {
        if (!isRecord(request.body)) {
            return response.status(400).json({ success: false, message: 'A JSON object is required' });
        }
        const { name, email, password } = request.body;
        if (!validString(name, 2, 80) || !validString(email, 3, 254) || !emailPattern.test(email.trim())) {
            return response.status(400).json({ success: false, message: 'Enter a valid name and email address' });
        }
        if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
            return response.status(400).json({ success: false, message: 'Password must be at least 8 characters and no more than 72 UTF-8 bytes' });
        }
        const normalizedEmail = email.trim().toLowerCase();
        const exists = await User.exists({ email: normalizedEmail });
        if (exists) {
            return response.status(409).json({ success: false, message: 'An account with this email already exists' });
        }
        const user = await User.create({ name: name.trim(), email: normalizedEmail, password });
        issueSession(user, response);
        return response.status(201).json({ success: true, user: user.toSafeJSON() });
    }
    catch (error) {
        if (hasErrorCode(error, 11000)) {
            return response.status(409).json({ success: false, message: 'An account with this email already exists' });
        }
        return next(error);
    }
}
export async function login(request, response, next) {
    try {
        if (!isRecord(request.body)) {
            return response.status(400).json({ success: false, message: 'A JSON object is required' });
        }
        const { email, password } = request.body;
        if (typeof email !== 'string'
            || !emailPattern.test(email.trim())
            || typeof password !== 'string'
            || password.length === 0
            || Buffer.byteLength(password, 'utf8') > 72) {
            return response.status(400).json({ success: false, message: 'Enter a valid email address and password' });
        }
        const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
        if (!user || !(await user.comparePassword(password))) {
            return response.status(401).json({ success: false, message: 'Email or password is incorrect' });
        }
        issueSession(user, response);
        return response.json({ success: true, user: user.toSafeJSON() });
    }
    catch (error) {
        return next(error);
    }
}
export function logout(_request, response) {
    response.clearCookie(cookieName, cookieOptions(false));
    return response.json({ success: true, message: 'You have been signed out' });
}
export function currentUser(request, response) {
    if (!request.user) {
        return response.status(401).json({ success: false, message: 'Authentication required' });
    }
    return response.json({ success: true, user: request.user.toSafeJSON() });
}
export async function updateProfile(request, response, next) {
    try {
        const user = request.user;
        if (!user) {
            return response.status(401).json({ success: false, message: 'Authentication required' });
        }
        if (!isRecord(request.body)) {
            return response.status(400).json({ success: false, message: 'A JSON object is required' });
        }
        const allowedFields = [
            'name', 'university', 'major', 'semester', 'bio',
            'avatarPreset',
            'coverImageUrl', 'dashboardTitle', 'accentColor', 'showUpcomingTasks', 'showCampusEvents',
        ];
        const updates = {};
        for (const field of allowedFields) {
            if (Object.hasOwn(request.body, field))
                updates[field] = request.body[field];
        }
        if (Object.keys(updates).length === 0) {
            return response.status(400).json({ success: false, message: 'Provide at least one supported profile field' });
        }
        const limits = {
            name: 80, university: 120, major: 120, semester: 40, bio: 500,
            coverImageUrl: 2048, dashboardTitle: 80,
        };
        for (const [field, value] of Object.entries(updates)) {
            if (field === 'showUpcomingTasks' || field === 'showCampusEvents') {
                if (typeof value !== 'boolean') {
                    return response.status(400).json({ success: false, message: `Invalid ${field} value` });
                }
                continue;
            }
            if (typeof value !== 'string' || value.trim().length > limits[field]) {
                return response.status(400).json({ success: false, message: `Invalid ${field} value` });
            }
            updates[field] = value.trim();
        }
        if (typeof updates.name === 'string' && updates.name.length < 2) {
            return response.status(400).json({ success: false, message: 'Name must be at least 2 characters' });
        }
        const allowedAvatarPresets = new Set([
            'student-01', 'student-02', 'student-03', 'student-04', 'student-06', 'student-07', 'student-08',
            'campus-owl', 'student-explorer', 'global-scholar',
            'lion', 'aurora-guardian', 'solar-mech',
            'luna', 'noah', 'zara', 'kai', 'aria', 'leo', 'mira', 'eli', 'ivy',
            'neon-ronin', 'glitch-idol', 'oni-protocol', 'chrome-ghost',
            'starblade', 'cyber-viper', 'night-racer', 'nova-zero', 'crimson-byte',
            'cosmos', 'alien', 'robot', 'wizard', 'ninja', 'astronaut',
            'demon', 'cyborg', 'fairy', 'pirate', 'gamer', 'phoenix',
            'coral', 'mint', 'violet', 'sunset', 'sky',
        ]);
        if (Object.hasOwn(updates, 'avatarPreset')
            && (typeof updates.avatarPreset !== 'string' || !allowedAvatarPresets.has(updates.avatarPreset))) {
            return response.status(400).json({ success: false, message: 'Choose a supported student avatar' });
        }
        if (typeof updates.coverImageUrl === 'string'
            && updates.coverImageUrl
            && !/^https?:\/\/\S+$/i.test(updates.coverImageUrl)) {
            return response.status(400).json({ success: false, message: 'Cover image must be a valid HTTP or HTTPS URL' });
        }
        if (typeof updates.dashboardTitle === 'string' && updates.dashboardTitle.length < 2) {
            return response.status(400).json({ success: false, message: 'Dashboard title must be at least 2 characters' });
        }
        const accentColors = new Set(['violet', 'blue', 'cyan', 'emerald']);
        if (Object.hasOwn(updates, 'accentColor')
            && (typeof updates.accentColor !== 'string' || !accentColors.has(updates.accentColor))) {
            return response.status(400).json({ success: false, message: 'Choose a supported accent color' });
        }
        Object.assign(user, updates);
        await user.save();
        return response.json({ success: true, user: user.toSafeJSON() });
    }
    catch (error) {
        return next(error);
    }
}
