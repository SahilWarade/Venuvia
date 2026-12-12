import { Role } from '@prisma/client';
import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware';
import { createEventHandler } from './events.controller';

export const eventsRouter = Router();

eventsRouter.use(authenticate);

eventsRouter.post('/', requireRole(Role.ADMIN), createEventHandler);
