import type { NextFunction, Request, Response } from 'express';
import { unauthorized } from '../../utils/errors';
import {
  bookTickets,
  cancelBooking,
  listUserBookings,
} from './bookings.service';
import { bookTicketsSchema } from './bookings.validation';

export async function bookEventTicketsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized();
    }

    const input = bookTicketsSchema.parse(req.body);
    const result = await bookTickets(
      req.user.id,
      req.params.id,
      input.tickets
    );

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function listMyBookingsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized();
    }

    const bookings = await listUserBookings(req.user.id);

    res.status(200).json({
      success: true,
      data: { bookings },
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized();
    }

    const result = await cancelBooking(req.user.id, req.params.id);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
