import { Router } from 'express';
import * as notifCtrl from '../controllers/notificationController.js';

const router = Router();

router.get('/stats', notifCtrl.getPublicStats);
router.post('/newsletter', notifCtrl.subscribeNewsletter);

export default router;
