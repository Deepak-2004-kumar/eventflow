import { Router } from 'express';
import * as orgCtrl from '../controllers/organizerController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { checkInSchema } from '../validators/bookingValidator.js';

const router = Router();

router.use(authenticate, requireRole('organizer', 'admin'));

router.get('/dashboard', orgCtrl.getOrganizerDashboard);
router.get('/events', orgCtrl.getOrganizerEvents);
router.patch('/events/:id/status', orgCtrl.toggleOrganizerEventStatus);
router.get('/analytics', orgCtrl.getOrganizerAnalytics);
router.get('/attendees', orgCtrl.getOrganizerAttendees);
router.post('/check-in', validate(checkInSchema), orgCtrl.checkInTicket);

export default router;
