import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import {
  cancelBookingHandler,
  listMyBookingsHandler,
} from './bookings.controller';

export const bookingsRouter = Router();

bookingsRouter.use(authenticate);

bookingsRouter.get('/me', listMyBookingsHandler);
bookingsRouter.post('/:id/cancel', cancelBookingHandler);
