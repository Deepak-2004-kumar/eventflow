import { Router } from 'express';
import * as bookingCtrl from '../controllers/bookingController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sensitiveLimiter } from '../middleware/rateLimiter.js';
import { confirmPaymentSchema, createBookingSchema } from '../validators/bookingValidator.js';

const router = Router();

router.use(authenticate);

router.post('/', sensitiveLimiter, validate(createBookingSchema), bookingCtrl.createBooking);
router.get('/my-bookings', bookingCtrl.getMyBookings);
router.get('/:id', bookingCtrl.getBookingById);
router.post(
  '/:id/confirm-payment',
  sensitiveLimiter,
  validate(confirmPaymentSchema),
  bookingCtrl.confirmBookingPayment
);
router.post('/:id/cancel', bookingCtrl.cancelBooking);

export default router;
