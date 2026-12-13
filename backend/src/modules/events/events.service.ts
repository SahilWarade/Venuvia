import { Prisma, type Event } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { getNow } from '../../utils/clock';
import { conflict, notFound } from '../../utils/errors';
import { inrToPaise, paiseToInr } from '../../utils/money';
import type {
  CreateEventInput,
  SearchEventsFilters,
  UpdateEventInput,
} from './events.validation';

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  description: string | null;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export function toEventDto(event: Event): EventDto {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime.toISOString(),
    ticketPrice: paiseToInr(event.ticketPricePaise),
    seatsAvailable: event.seatsAvailable,
    description: event.description,
    imageUrl: event.imageUrl,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

function throwIfDuplicateEventCodeError(
  error: unknown,
  eventCode: string | undefined
): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    throw conflict(
      `An event with code "${eventCode ?? ''}" already exists.`,
      'EVENT_CODE_EXISTS'
    );
  }
  throw error;
}

export async function createEvent(input: CreateEventInput): Promise<EventDto> {
  const existing = await prisma.event.findUnique({
    where: { eventCode: input.eventCode },
  });

  if (existing) {
    throw conflict(
      `An event with code "${input.eventCode}" already exists.`,
      'EVENT_CODE_EXISTS'
    );
  }

  try {
    const event = await prisma.event.create({
      data: {
        eventCode: input.eventCode,
        name: input.name,
        venue: input.venue,
        category: input.category,
        dateTime: new Date(input.dateTime),
        ticketPricePaise: inrToPaise(input.ticketPrice),
        seatsAvailable: input.seatsAvailable,
        description: input.description ?? null,
        imageUrl: input.imageUrl ?? null,
      },
    });

    return toEventDto(event);
  } catch (error) {
    throwIfDuplicateEventCodeError(error, input.eventCode);
  }
}

export async function listUpcomingEvents(options?: {
  includePast?: boolean;
}): Promise<EventDto[]> {
  const includePast = options?.includePast ?? false;
  const events = await prisma.event.findMany({
    where: {
      deletedAt: null,
      ...(includePast
        ? {}
        : {
            dateTime: {
              gt: getNow(),
            },
          }),
    },
    orderBy: {
      dateTime: 'asc',
    },
  });

  return events.map(toEventDto);
}

export async function searchEvents(
  filters: SearchEventsFilters
): Promise<EventDto[]> {
  const dateConditions: Prisma.EventWhereInput[] = [
    { dateTime: { gt: getNow() } },
  ];

  if (filters.startDate) {
    dateConditions.push({ dateTime: { gte: filters.startDate } });
  }
  if (filters.endDate) {
    dateConditions.push({ dateTime: { lte: filters.endDate } });
  }

  const priceConditions: Prisma.EventWhereInput[] = [];
  if (filters.minPrice !== undefined) {
    priceConditions.push({
      ticketPricePaise: { gte: inrToPaise(filters.minPrice) },
    });
  }
  if (filters.maxPrice !== undefined) {
    priceConditions.push({
      ticketPricePaise: { lte: inrToPaise(filters.maxPrice) },
    });
  }

  const events = await prisma.event.findMany({
    where: {
      deletedAt: null,
      AND: [...dateConditions, ...priceConditions],
      ...(filters.name ? { name: { contains: filters.name } } : {}),
      ...(filters.venue ? { venue: { contains: filters.venue } } : {}),
      ...(filters.category ? { category: filters.category } : {}),
    },
    orderBy: {
      dateTime: 'asc',
    },
  });

  return events.map(toEventDto);
}

export async function updateEvent(
  eventId: string,
  input: UpdateEventInput
): Promise<EventDto> {
  const existing = await prisma.event.findFirst({
    where: { id: eventId, deletedAt: null },
  });

  if (!existing) {
    throw notFound('Event not found.', 'EVENT_NOT_FOUND');
  }

  if (input.eventCode && input.eventCode !== existing.eventCode) {
    const conflicting = await prisma.event.findUnique({
      where: { eventCode: input.eventCode },
    });
    if (conflicting && conflicting.id !== eventId) {
      throw conflict(
        `An event with code "${input.eventCode}" already exists.`,
        'EVENT_CODE_EXISTS'
      );
    }
  }

  try {
    const updated = await prisma.event.update({
      where: { id: eventId },
      data: {
        ...(input.eventCode !== undefined
          ? { eventCode: input.eventCode }
          : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.venue !== undefined ? { venue: input.venue } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.dateTime !== undefined
          ? { dateTime: new Date(input.dateTime) }
          : {}),
        ...(input.ticketPrice !== undefined
          ? { ticketPricePaise: inrToPaise(input.ticketPrice) }
          : {}),
        ...(input.seatsAvailable !== undefined
          ? { seatsAvailable: input.seatsAvailable }
          : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
      },
    });

    return toEventDto(updated);
  } catch (error) {
    throwIfDuplicateEventCodeError(error, input.eventCode);
  }
}

export async function deleteEvent(
  eventId: string
): Promise<{ deletedId: string }> {
  const existing = await prisma.event.findFirst({
    where: { id: eventId, deletedAt: null },
  });

  if (!existing) {
    throw notFound('Event not found.', 'EVENT_NOT_FOUND');
  }

  await prisma.event.update({
    where: { id: eventId },
    data: { deletedAt: getNow() },
  });

  return { deletedId: eventId };
}

export async function addSeatsToEvent(
  eventId: string,
  seats: number
): Promise<EventDto> {
  const result = await prisma.event.updateMany({
    where: { id: eventId, deletedAt: null },
    data: {
      seatsAvailable: { increment: seats },
    },
  });

  if (result.count === 0) {
    throw notFound('Event not found.', 'EVENT_NOT_FOUND');
  }

  const updated = await prisma.event.findUniqueOrThrow({
    where: { id: eventId },
  });

  return toEventDto(updated);
}
