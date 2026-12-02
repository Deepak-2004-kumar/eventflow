import { Router } from 'express';
import * as eventCtrl from '../controllers/eventController.js';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { bannerUpload } from '../middleware/upload.js';
import {
  createEventSchema,
  eventQuerySchema,
  reviewSchema,
  updateEventSchema,
} from '../validators/eventValidator.js';

const router = Router();

function parseMultipartEventBody(req, _res, next) {
  if (typeof req.body?.ticket_types === 'string') {
    try {
      req.body.ticket_types = JSON.parse(req.body.ticket_types);
    } catch {
      // Let Zod validation report the error
    }
  }
  next();
}

router.get('/categories', eventCtrl.getCategories);
router.get('/user/favorites', authenticate, eventCtrl.getMyFavorites);
router.get('/', optionalAuth, validate(eventQuerySchema, 'query'), eventCtrl.listEvents);
router.get('/:id', optionalAuth, eventCtrl.getEventById);

router.post(
  '/',
  authenticate,
  requireRole('organizer', 'admin'),
  bannerUpload.single('banner'),
  parseMultipartEventBody,
  validate(createEventSchema),
  eventCtrl.createEvent
);

router.put(
  '/:id',
  authenticate,
  requireRole('organizer', 'admin'),
  bannerUpload.single('banner'),
  parseMultipartEventBody,
  validate(updateEventSchema),
  eventCtrl.updateEvent
);

router.delete('/:id', authenticate, requireRole('organizer', 'admin'), eventCtrl.deleteEvent);

router.post('/:id/favorite', authenticate, eventCtrl.toggleFavorite);
router.post('/:id/reviews', authenticate, validate(reviewSchema), eventCtrl.addReview);

export default router;
