import { z } from 'zod';

export const EVENT_CATEGORIES = [
  'Concert',
  'Conference',
  'Sports',
  'Theatre',
  'Workshop',
  'Festival',
  'Comedy',
  'Other',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const createEventSchema = z.object({
  eventCode: z
    .string({ required_error: 'Event code is required.' })
    .trim()
    .toUpperCase()
    .min(3, 'Event code must be at least 3 characters.')
    .max(32, 'Event code must be at most 32 characters.')
    .regex(
      /^[A-Z0-9-]+$/,
      'Event code may contain only letters, numbers, and hyphens.'
    ),
  name: z
    .string({ required_error: 'Event name is required.' })
    .trim()
    .min(2, 'Event name must be at least 2 characters.')
    .max(150, 'Event name must be at most 150 characters.'),
  venue: z
    .string({ required_error: 'Venue is required.' })
    .trim()
    .min(2, 'Venue must be at least 2 characters.')
    .max(150, 'Venue must be at most 150 characters.'),
  category: z.enum(EVENT_CATEGORIES, {
    errorMap: () => ({
      message: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}.`,
    }),
  }),
  dateTime: z
    .string({ required_error: 'Event date and time is required.' })
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: 'Please provide a valid ISO date and time.',
    }),
  ticketPrice: z
    .number({
      required_error: 'Ticket price is required.',
      invalid_type_error: 'Ticket price must be a valid number.',
    })
    .finite('Ticket price must be a finite number.')
    .nonnegative('Ticket price cannot be negative.')
    .refine((val) => Math.round(val * 100) === Number((val * 100).toFixed(6)), {
      message: 'Ticket price can have at most 2 decimal places.',
    }),
  seatsAvailable: z
    .number({
      required_error: 'Available seats is required.',
      invalid_type_error: 'Seats available must be a whole number.',
    })
    .int('Seats available must be a whole number.')
    .nonnegative('Seats available cannot be negative.'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be at most 2000 characters.')
    .optional(),
  imageUrl: z
    .union([z.string().trim().url('Image URL must be a valid URL.'), z.literal('')])
    .optional()
    .transform((val) => (val === '' ? undefined : val)),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

function parseDateQueryParam(value: string, boundary: 'start' | 'end'): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const suffix = boundary === 'start' ? 'T00:00:00.000Z' : 'T23:59:59.999Z';
    return new Date(`${value}${suffix}`);
  }
  return new Date(value);
}

const optionalNonEmptyString = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val === '' ? undefined : val));

const optionalPriceQuery = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val === '' ? undefined : val))
  .refine(
    (val) => {
      if (val === undefined) return true;
      const num = Number(val);
      return Number.isFinite(num) && num >= 0;
    },
    { message: 'Price filter must be a non-negative number.' }
  )
  .transform((val) => (val === undefined ? undefined : Number(val)));

export const searchEventsSchema = z
  .object({
    name: optionalNonEmptyString,
    venue: optionalNonEmptyString,
    category: optionalNonEmptyString.refine(
      (val) => {
        if (val === undefined) return true;
        return EVENT_CATEGORIES.some(
          (cat) => cat.toLowerCase() === val.toLowerCase()
        );
      },
      {
        message: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}.`,
      }
    ).transform((val) => {
      if (val === undefined) return undefined;
      return EVENT_CATEGORIES.find(
        (cat) => cat.toLowerCase() === val.toLowerCase()
      );
    }),
    startDate: optionalNonEmptyString.refine(
      (val) => val === undefined || !Number.isNaN(Date.parse(val)),
      { message: 'startDate must be a valid date.' }
    ),
    endDate: optionalNonEmptyString.refine(
      (val) => val === undefined || !Number.isNaN(Date.parse(val)),
      { message: 'endDate must be a valid date.' }
    ),
    minPrice: optionalPriceQuery,
    maxPrice: optionalPriceQuery,
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.endDate) {
      const start = parseDateQueryParam(data.startDate, 'start');
      const end = parseDateQueryParam(data.endDate, 'end');
      if (start > end) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['startDate'],
          message: 'startDate cannot be after endDate.',
        });
      }
    }
    if (
      data.minPrice !== undefined &&
      data.maxPrice !== undefined &&
      data.minPrice > data.maxPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minPrice'],
        message: 'minPrice cannot exceed maxPrice.',
      });
    }
  })
  .transform((data) => ({
    name: data.name,
    venue: data.venue,
    category: data.category,
    startDate: data.startDate
      ? parseDateQueryParam(data.startDate, 'start')
      : undefined,
    endDate: data.endDate
      ? parseDateQueryParam(data.endDate, 'end')
      : undefined,
    minPrice: data.minPrice,
    maxPrice: data.maxPrice,
  }));

export type SearchEventsFilters = z.infer<typeof searchEventsSchema>;

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update.',
  });

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const addSeatsSchema = z.object({
  seats: z
    .number({
      required_error: 'Number of seats is required.',
      invalid_type_error: 'Seats must be a whole number.',
    })
    .int('Seats must be a whole number.')
    .min(1, 'At least 1 seat must be added.'),
});

export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
