import type { NextFunction, Request, Response } from 'express';
import {
  createEvent,
  listUpcomingEvents,
  searchEvents,
} from './events.service';
import {
  createEventSchema,
  searchEventsSchema,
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
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const events = await listUpcomingEvents();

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
