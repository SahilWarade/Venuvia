import type { NextFunction, Request, Response } from 'express';
import { unauthorized } from '../../utils/errors';
import { bookTickets } from './bookings.service';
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
