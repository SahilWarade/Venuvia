export type EventAvailability = 'PAST' | 'SOLD_OUT' | 'LIMITED' | 'OPEN';

export function formatInr(amount: number): string {
  const hasDecimals = Math.round(amount * 100) % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatEventDateTime(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function getEventAvailability(
  event: { dateTime: string; seatsAvailable: number },
  now: Date = new Date()
): EventAvailability {
  if (new Date(event.dateTime).getTime() <= now.getTime()) {
    return 'PAST';
  }
  if (event.seatsAvailable <= 0) {
    return 'SOLD_OUT';
  }
  if (event.seatsAvailable <= 10) {
    return 'LIMITED';
  }
  return 'OPEN';
}

export function toDatetimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}
