import { Calendar, MapPin, Ticket, Users, X } from 'lucide-react';
import { useEffect } from 'react';
import type { EventItem } from '../types/api';
import {
  formatEventDateTime,
  formatInr,
  getEventAvailability,
} from '../utils/format';

interface EventDetailsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onBook: (event: EventItem) => void;
}

export function EventDetailsModal({
  event,
  onClose,
  onBook,
}: EventDetailsModalProps) {
  useEffect(() => {
    if (!event) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [event, onClose]);

  if (!event) return null;

  const availability = getEventAvailability(event);
  const disabled = availability === 'SOLD_OUT' || availability === 'PAST';
  const buttonLabel =
    availability === 'SOLD_OUT'
      ? 'Sold Out'
      : availability === 'PAST'
        ? 'Event Ended'
        : 'Book Tickets';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-details-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl border border-brand-border overflow-hidden">
        <div className="px-6 py-4 bg-brand-navy text-white flex items-center justify-between">
          <div>
            <span className="text-[11px] font-mono text-amber-300 uppercase tracking-wider">
              {event.eventCode} · {event.category}
            </span>
            <h2 id="event-details-title" className="text-lg font-bold mt-0.5">
              {event.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="p-1 rounded-lg text-stone-300 hover:bg-white/10 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-brand-surface border border-brand-border p-3.5 space-y-1">
              <p className="text-xs text-brand-muted flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-primary" />
                Venue
              </p>
              <p className="font-semibold text-brand-navy">{event.venue}</p>
            </div>
            <div className="rounded-xl bg-brand-surface border border-brand-border p-3.5 space-y-1">
              <p className="text-xs text-brand-muted flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand-primary" />
                Date & Time
              </p>
              <p className="font-semibold text-brand-navy">
                {formatEventDateTime(event.dateTime)}
              </p>
            </div>
            <div className="rounded-xl bg-brand-surface border border-brand-border p-3.5 space-y-1">
              <p className="text-xs text-brand-muted flex items-center gap-1.5">
                <Ticket className="w-3.5 h-3.5 text-brand-primary" />
                Ticket Price
              </p>
              <p className="font-bold text-brand-navy">
                {formatInr(event.ticketPrice)}
              </p>
            </div>
            <div className="rounded-xl bg-brand-surface border border-brand-border p-3.5 space-y-1">
              <p className="text-xs text-brand-muted flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-brand-primary" />
                Availability
              </p>
              <p className="font-bold text-brand-navy">
                {event.seatsAvailable} seats left
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              About This Event
            </h3>
            <p className="text-sm text-brand-navy leading-relaxed">
              {event.description ||
                'Join us for this curated live experience on Venuvia.'}
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-brand-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-brand-border text-sm font-medium text-brand-navy hover:bg-stone-50"
            >
              Close
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                onClose();
                onBook(event);
              }}
              className="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primaryHover text-white text-sm font-semibold transition-colors disabled:bg-stone-200 disabled:text-stone-500 disabled:cursor-not-allowed"
            >
              {buttonLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
