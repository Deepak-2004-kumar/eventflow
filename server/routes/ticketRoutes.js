import { Router } from 'express';
import * as ticketCtrl from '../controllers/ticketController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/my-tickets', ticketCtrl.getMyTickets);
router.get('/:id', ticketCtrl.getTicketById);
router.get('/:id/qr', ticketCtrl.getTicketQr);

export default router;
