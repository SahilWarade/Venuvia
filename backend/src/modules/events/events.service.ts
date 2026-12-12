import { Prisma, type Event } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { conflict } from '../../utils/errors';
import { inrToPaise, paiseToInr } from '../../utils/money';
import type { CreateEventInput } from './events.validation';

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
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw conflict(
        `An event with code "${input.eventCode}" already exists.`,
        'EVENT_CODE_EXISTS'
      );
    }
    throw error;
  }
}
