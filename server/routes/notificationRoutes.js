import { Router } from 'express';
import * as notifCtrl from '../controllers/notificationController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', notifCtrl.getMyNotifications);
router.patch('/:id/read', notifCtrl.markNotificationRead);
router.post('/read-all', notifCtrl.markAllNotificationsRead);

export default router;
