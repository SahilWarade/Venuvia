import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  MapPin,
  Ticket,
  TicketX,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { ApiClientError, bookingsApi } from '../services/api';
import type { BookingItem } from '../types/api';
import { formatEventDateTime, formatInr } from '../utils/format';

export function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await bookingsApi.myBookings(token);
      setBookings(res.bookings);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to load your bookings right now.');
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const canCancel = (booking: BookingItem) => {
    if (booking.status !== 'CONFIRMED') return false;
    if (!booking.event) return false;
    return new Date(booking.event.dateTime).getTime() > Date.now();
  };

  const handleConfirmCancel = async () => {
    if (!token || !cancelTarget) return;
    setCancelling(true);
    setActionError(null);
    setSuccessNotice(null);
    try {
      const res = await bookingsApi.cancel(token, cancelTarget.id);
      setBookings((prev) =>
        prev.map((b) =>
          b.id === cancelTarget.id
            ? { ...res.booking, event: res.event }
            : b
        )
      );
      setSuccessNotice(
        `Booking cancelled and ${cancelTarget.tickets} ${cancelTarget.tickets === 1 ? 'seat' : 'seats'} restored.`
      );
      setCancelTarget(null);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setActionError(err.message);
      } else {
        setActionError('Unable to cancel this booking right now.');
      }
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-brand-navy">
            My Bookings
          </h1>
          <p className="text-sm text-brand-muted mt-1">
            Review confirmed passes, booking totals, and cancel eligible
            tickets before the event begins.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-primaryHover text-white text-sm font-semibold"
        >
          Browse More Events
        </Link>
      </div>

      {successNotice && (
        <div
          role="status"
          className="rounded-xl bg-brand-sage border border-emerald-200 px-4 py-3 text-sm text-brand-primary flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successNotice}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-brand-error"
        >
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-white border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 border border-red-200 p-6 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-brand-error" />
            <p className="text-sm text-brand-error">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => void loadBookings()}
            className="px-4 py-2 rounded-xl bg-brand-error text-white text-sm font-semibold"
          >
            Retry
          </button>
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center space-y-3">
          <TicketX className="w-10 h-10 text-brand-muted mx-auto" />
          <h2 className="text-lg font-bold text-brand-navy">
            No bookings yet
          </h2>
          <p className="text-sm text-brand-muted">
            Once you reserve tickets for an upcoming event, your passes will
            appear here.
          </p>
          <Link
            to="/events"
            className="inline-flex items-center px-4 py-2.5 rounded-xl bg-brand-primary text-white text-sm font-semibold hover:bg-brand-primaryHover"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eligible = canCancel(booking);
            const isConfirmed = booking.status === 'CONFIRMED';

            return (
              <article
                key={booking.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        isConfirmed
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="text-xs font-mono text-brand-muted">
                      ID: {booking.id}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-brand-navy">
                    {booking.event?.name ?? 'Event'}
                  </h2>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-brand-muted">
                    {booking.event && (
                      <>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-brand-primary" />
                          {booking.event.venue}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-brand-primary" />
                          {formatEventDateTime(booking.event.dateTime)}
                        </span>
                      </>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <Ticket className="w-3.5 h-3.5 text-brand-primary" />
                      {booking.tickets}{' '}
                      {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </span>
                  </div>

                  <p className="text-xs text-brand-muted">
                    Booked on {formatEventDateTime(booking.bookedAt)}
                    {booking.cancelledAt &&
                      ` · Cancelled on ${formatEventDateTime(booking.cancelledAt)}`}
                  </p>
                </div>

                <div className="flex sm:flex-row md:flex-col items-center md:items-end justify-between gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 shrink-0">
                  <div className="text-left md:text-right">
                    <p className="text-xs text-brand-muted">Total Paid</p>
                    <p className="text-xl font-extrabold text-brand-navy">
                      {formatInr(booking.totalPrice)}
                    </p>
                  </div>

                  {eligible && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(booking)}
                      className="px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-brand-error text-sm font-semibold hover:bg-red-100 transition-colors"
                    >
                      Cancel Booking
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Booking"
        description={
          cancelTarget
            ? `Are you sure you want to cancel your ${cancelTarget.tickets}-ticket booking for "${cancelTarget.event?.name ?? 'this event'}"? Your seats will be released back immediately.`
            : ''
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Booking"
        variant="danger"
        busy={cancelling}
        onConfirm={() => void handleConfirmCancel()}
        onCancel={() => setCancelTarget(null)}
      />
    </section>
  );
}
