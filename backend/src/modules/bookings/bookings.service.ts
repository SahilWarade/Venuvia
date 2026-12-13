import { BookingStatus, Prisma, type Booking } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { getNow } from '../../utils/clock';
import { conflict, forbidden, notFound } from '../../utils/errors';
import { paiseToInr } from '../../utils/money';
import { toEventDto, type EventDto } from '../events/events.service';

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt: string | null;
}

export function toBookingDto(booking: Booking): BookingDto {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPrice: paiseToInr(booking.totalPricePaise),
    bookedAt: booking.bookedAt.toISOString(),
    status: booking.status,
    cancelledAt: booking.cancelledAt ? booking.cancelledAt.toISOString() : null,
  };
}

function isRetryableTransactionError(error: unknown): boolean {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error.code === 'P2034' || error.code === 'P2028')
  ) {
    return true;
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes('sqlite_busy') ||
      msg.includes('database is locked') ||
      msg.includes('unable to start a transaction')
    );
  }
  return false;
}

export async function runWithSqliteRetry<T>(
  operation: () => Promise<T>,
  maxAttempts = 10
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await operation();
    } catch (error) {
      attempt += 1;
      if (!isRetryableTransactionError(error) || attempt >= maxAttempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 25 * attempt));
    }
  }
}

export interface CreateBookingResult {
  booking: BookingDto;
  event: EventDto;
}

export async function bookTickets(
  userId: string,
  eventId: string,
  tickets: number
): Promise<CreateBookingResult> {
  const now = getNow();

  return runWithSqliteRetry(() =>
    prisma.$transaction(
      async (tx) => {
      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          deletedAt: null,
          dateTime: { gt: now },
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (updated.count === 0) {
        const event = await tx.event.findUnique({
          where: { id: eventId },
        });

        if (!event || event.deletedAt !== null) {
          throw notFound('Event not found.', 'EVENT_NOT_FOUND');
        }

        if (event.dateTime <= now) {
          throw conflict(
            'This event has already started and cannot be booked.',
            'EVENT_ALREADY_STARTED'
          );
        }

        const seatMessage =
          event.seatsAvailable === 0
            ? 'This event is sold out.'
            : `Only ${event.seatsAvailable} tickets are currently available.`;
        throw conflict(seatMessage, 'INSUFFICIENT_SEATS');
      }

      const event = await tx.event.findUniqueOrThrow({
        where: { id: eventId },
      });

      const totalPricePaise = event.ticketPricePaise * tickets;

      const booking = await tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPricePaise,
          bookedAt: now,
          status: BookingStatus.CONFIRMED,
        },
      });

      return {
        booking: toBookingDto(booking),
        event: toEventDto(event),
      };
    },
    { maxWait: 5000, timeout: 10000 }
    )
  );
}

export interface BookingWithEventDto extends BookingDto {
  event: EventDto;
}

export async function listUserBookings(
  userId: string
): Promise<BookingWithEventDto[]> {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });

  return bookings.map((booking) => ({
    ...toBookingDto(booking),
    event: toEventDto(booking.event),
  }));
}

export interface CancelBookingResult {
  booking: BookingDto;
  event: EventDto;
}

export async function cancelBooking(
  userId: string,
  bookingId: string
): Promise<CancelBookingResult> {
  const now = getNow();

  return runWithSqliteRetry(() =>
    prisma.$transaction(
      async (tx) => {
      const existing = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!existing) {
        throw notFound('Booking not found.', 'BOOKING_NOT_FOUND');
      }

      if (existing.userId !== userId) {
        throw forbidden(
          'You can only cancel your own bookings.',
          'FORBIDDEN'
        );
      }

      if (existing.status === BookingStatus.CANCELLED) {
        throw conflict(
          'This booking has already been cancelled.',
          'BOOKING_ALREADY_CANCELLED'
        );
      }

      if (existing.event.dateTime <= now) {
        throw conflict(
          'Bookings cannot be cancelled once the event has started.',
          'EVENT_ALREADY_STARTED'
        );
      }

      const transitioned = await tx.booking.updateMany({
        where: {
          id: bookingId,
          userId,
          status: BookingStatus.CONFIRMED,
        },
        data: {
          status: BookingStatus.CANCELLED,
          cancelledAt: now,
        },
      });

      if (transitioned.count === 0) {
        throw conflict(
          'This booking has already been cancelled.',
          'BOOKING_ALREADY_CANCELLED'
        );
      }

      const updatedEvent = await tx.event.update({
        where: { id: existing.eventId },
        data: {
          seatsAvailable: { increment: existing.tickets },
        },
      });

      const updatedBooking = await tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
      });

      return {
        booking: toBookingDto(updatedBooking),
        event: toEventDto(updatedEvent),
      };
    },
    { maxWait: 5000, timeout: 10000 }
    )
  );
}
