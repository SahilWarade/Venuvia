import { Role } from '@prisma/client';
import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware';
import { bookEventTicketsHandler } from '../bookings/bookings.controller';
import {
  addSeatsHandler,
  createEventHandler,
  deleteEventHandler,
  listEventsHandler,
  searchEventsHandler,
  updateEventHandler,
} from './events.controller';

export const eventsRouter = Router();

eventsRouter.use(authenticate);

eventsRouter.get('/', listEventsHandler);
eventsRouter.get('/search', searchEventsHandler);
eventsRouter.post('/', requireRole(Role.ADMIN), createEventHandler);
eventsRouter.post('/:id/book', bookEventTicketsHandler);
eventsRouter.post('/:id/add-seats', requireRole(Role.ADMIN), addSeatsHandler);
eventsRouter.put('/:id', requireRole(Role.ADMIN), updateEventHandler);
eventsRouter.delete('/:id', requireRole(Role.ADMIN), deleteEventHandler);
