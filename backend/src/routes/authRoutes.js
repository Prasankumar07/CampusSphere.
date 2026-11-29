import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { currentUser, login, logout, register, updateProfile } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
const router = Router();
const authRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { success: false, message: 'Too many authentication attempts; try again later' },
});
router.post('/register', authRateLimit, register);
router.post('/login', authRateLimit, login);
router.post('/logout', logout);
router.get('/me', requireAuth, currentUser);
router.patch('/profile', requireAuth, updateProfile);
export default router;
