import {
  Calendar,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  Ticket,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiClientError, eventsApi } from '../services/api';
import type { BookingItem, EventItem } from '../types/api';
import { formatEventDateTime, formatInr } from '../utils/format';

interface BookingModalProps {
  event: EventItem | null;
  onClose: () => void;
  onBooked: (updatedEvent: EventItem) => void;
}

export function BookingModal({ event, onClose, onBooked }: BookingModalProps) {
  const { token } = useAuth();
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] =
    useState<BookingItem | null>(null);

  useEffect(() => {
    setTickets(1);
    setError(null);
    setConfirmedBooking(null);
  }, [event]);

  useEffect(() => {
    if (!event) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [event, submitting, onClose]);

  if (!event) return null;

  const maxSeats = event.seatsAvailable;
  const isValidCount =
    Number.isInteger(tickets) && tickets >= 1 && tickets <= maxSeats;
  const totalAmount = event.ticketPrice * (isValidCount ? tickets : 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !isValidCount || submitting) return;

    setError(null);
    setSubmitting(true);
    try {
      const result = await eventsApi.book(token, event.id, tickets);
      setConfirmedBooking(result.booking);
      onBooked(result.event);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to complete booking. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-brand-navy text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Ticket className="w-5 h-5 text-brand-amber" />
            <h2 id="booking-modal-title" className="text-lg font-bold">
              Book Tickets
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close booking dialog"
            className="p-1 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-xl bg-brand-surface border border-slate-200 p-4 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold text-brand-navy">{event.name}</h3>
              <span className="text-xs font-mono text-brand-muted">
                {event.eventCode}
              </span>
            </div>
            <div className="text-xs text-brand-muted space-y-1">
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-primary" />
                {event.venue}
              </p>
              <p className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand-primary" />
                {formatEventDateTime(event.dateTime)}
              </p>
            </div>
            <div className="pt-1 flex items-center justify-between text-sm">
              <span className="text-brand-muted">
                Price per ticket:{' '}
                <strong className="text-brand-navy">
                  {formatInr(event.ticketPrice)}
                </strong>
              </span>
              <span className="text-brand-muted">
                Available:{' '}
                <strong className="text-brand-navy">{maxSeats}</strong>
              </span>
            </div>
          </div>

          {confirmedBooking ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-brand-emerald shrink-0 mt-0.5" />
                <div className="space-y-1 text-sm">
                  <p className="font-bold text-emerald-900">
                    Booking Confirmed
                  </p>
                  <p className="text-emerald-800">
                    Reserved{' '}
                    <strong>{confirmedBooking.tickets}</strong>{' '}
                    {confirmedBooking.tickets === 1 ? 'ticket' : 'tickets'} for{' '}
                    <strong>{formatInr(confirmedBooking.totalPrice)}</strong>.
                  </p>
                  <p className="text-xs text-emerald-700 font-mono">
                    Booking ID: {confirmedBooking.id}
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-brand-navy hover:bg-slate-50"
                >
                  Continue Browsing
                </button>
                <Link
                  to="/bookings"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primaryHover text-white text-sm font-semibold"
                >
                  View My Bookings
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-brand-error"
                >
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="ticket-quantity-input"
                  className="text-sm font-semibold text-brand-navy"
                >
                  Number of tickets
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease tickets"
                    disabled={tickets <= 1 || submitting}
                    onClick={() => setTickets((t) => Math.max(1, t - 1))}
                    className="p-2 rounded-lg border border-slate-300 text-brand-navy hover:bg-slate-50 disabled:opacity-40"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    id="ticket-quantity-input"
                    type="number"
                    min={1}
                    max={maxSeats}
                    step={1}
                    value={tickets}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setTickets(Number.isNaN(val) ? 1 : val);
                    }}
                    className="w-20 text-center rounded-lg border border-slate-300 py-1.5 text-sm font-semibold text-brand-navy"
                  />
                  <button
                    type="button"
                    aria-label="Increase tickets"
                    disabled={tickets >= maxSeats || submitting}
                    onClick={() =>
                      setTickets((t) => Math.min(maxSeats, t + 1))
                    }
                    className="p-2 rounded-lg border border-slate-300 text-brand-navy hover:bg-slate-50 disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {!isValidCount && (
                <p className="text-xs text-brand-error">
                  Please choose a whole number between 1 and {maxSeats}.
                </p>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-brand-border">
                <span className="text-sm font-medium text-brand-muted">
                  Total Payable
                </span>
                <span className="text-2xl font-extrabold text-brand-primary">
                  {formatInr(totalAmount)}
                </span>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="px-4 py-2.5 rounded-xl border border-brand-border text-sm font-medium text-brand-navy hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isValidCount || submitting}
                  className="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primaryHover text-white text-sm font-semibold transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Confirming...' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
