import { Router } from 'express';
import * as adminCtrl from '../controllers/adminController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  approveEventSchema,
  categorySchema,
  reviewOrganizerAppSchema,
  updateUserStatusSchema,
} from '../validators/adminValidator.js';

const router = Router();

router.use(authenticate, requireRole('admin'));

router.get('/dashboard', adminCtrl.getAdminDashboard);
router.get('/users', adminCtrl.getAdminUsers);
router.patch('/users/:id/status', validate(updateUserStatusSchema), adminCtrl.updateUserStatus);
router.get('/events', adminCtrl.getAdminEvents);
router.patch('/events/:id/approve', validate(approveEventSchema), adminCtrl.approveOrModerateEvent);
router.get('/bookings', adminCtrl.getAdminBookings);

router.get('/categories', adminCtrl.getAdminCategories);
router.post('/categories', validate(categorySchema), adminCtrl.createCategory);
router.put('/categories/:id', validate(categorySchema.partial()), adminCtrl.updateCategory);
router.delete('/categories/:id', adminCtrl.deleteCategory);

router.get('/organizer-applications', adminCtrl.getOrganizerApplications);
router.patch(
  '/organizer-applications/:id',
  validate(reviewOrganizerAppSchema),
  adminCtrl.reviewOrganizerApplication
);

router.get('/audit-logs', adminCtrl.getAuditLogs);

export default router;
