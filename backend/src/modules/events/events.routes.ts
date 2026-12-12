import { Role } from '@prisma/client';
import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware';
import {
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
eventsRouter.put('/:id', requireRole(Role.ADMIN), updateEventHandler);
eventsRouter.delete('/:id', requireRole(Role.ADMIN), deleteEventHandler);
