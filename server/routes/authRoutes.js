import { Router } from 'express';
import * as authCtrl from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter, sensitiveLimiter } from '../middleware/rateLimiter.js';
import {
  forgotPasswordSchema,
  loginSchema,
  organizerApplicationSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../validators/authValidator.js';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), authCtrl.register);
router.post('/login', authLimiter, validate(loginSchema), authCtrl.login);
router.post('/logout', authCtrl.logout);
router.post('/refresh', authLimiter, authCtrl.refresh);
router.post('/forgot-password', sensitiveLimiter, validate(forgotPasswordSchema), authCtrl.forgotPassword);
router.post('/reset-password', sensitiveLimiter, validate(resetPasswordSchema), authCtrl.resetPassword);

router.get('/me', authenticate, authCtrl.getMe);
router.put('/profile', authenticate, validate(updateProfileSchema), authCtrl.updateProfile);
router.post(
  '/organizer-application',
  authenticate,
  validate(organizerApplicationSchema),
  authCtrl.submitOrganizerApplication
);
router.get('/organizer-application', authenticate, authCtrl.getMyOrganizerApplication);

export default router;
