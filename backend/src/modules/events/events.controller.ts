import { Role } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import {
  addSeatsToEvent,
  createEvent,
  deleteEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
} from './events.service';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from './events.validation';

export async function createEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = createEventSchema.parse(req.body);
    const event = await createEvent(input);

    res.status(201).json({
      success: true,
      data: { event },
    });
  } catch (err) {
    next(err);
  }
}

export async function listEventsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const includePast =
      req.user?.role === Role.ADMIN && req.query.includePast === 'true';
    const events = await listUpcomingEvents({ includePast });

    res.status(200).json({
      success: true,
      data: { events },
    });
  } catch (err) {
    next(err);
  }
}

export async function searchEventsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filters = searchEventsSchema.parse(req.query);
    const events = await searchEvents(filters);

    res.status(200).json({
      success: true,
      data: { events },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = updateEventSchema.parse(req.body);
    const event = await updateEvent(req.params.id, input);

    res.status(200).json({
      success: true,
      data: { event },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await deleteEvent(req.params.id);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function addSeatsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = addSeatsSchema.parse(req.body);
    const event = await addSeatsToEvent(req.params.id, input.seats);

    res.status(200).json({
      success: true,
      data: { event },
    });
  } catch (err) {
    next(err);
  }
}
