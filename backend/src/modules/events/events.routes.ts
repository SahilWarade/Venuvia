import { Role } from '@prisma/client';
import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware';
import {
  createEventHandler,
  listEventsHandler,
  searchEventsHandler,
} from './events.controller';

export const eventsRouter = Router();

eventsRouter.use(authenticate);

eventsRouter.get('/', listEventsHandler);
eventsRouter.get('/search', searchEventsHandler);
eventsRouter.post('/', requireRole(Role.ADMIN), createEventHandler);
