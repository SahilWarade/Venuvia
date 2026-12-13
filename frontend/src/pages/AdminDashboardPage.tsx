import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Edit3,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AddSeatsModal } from '../components/admin/AddSeatsModal';
import { EventFormModal } from '../components/admin/EventFormModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { ApiClientError, eventsApi } from '../services/api';
import type { EventItem } from '../types/api';
import {
  formatEventDateTime,
  formatInr,
  getEventAvailability,
} from '../utils/format';

export function AdminDashboardPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [includePast, setIncludePast] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await eventsApi.list(token, includePast);
      setEvents(res.events);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to load events for administration.');
      }
    } finally {
      setLoading(false);
    }
  }, [token, includePast]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const metrics = useMemo(() => {
    const totalEvents = events.length;
    const totalSeats = events.reduce((sum, ev) => sum + ev.seatsAvailable, 0);
    const soldOutCount = events.filter((ev) => ev.seatsAvailable === 0).length;
    return { totalEvents, totalSeats, soldOutCount };
  }, [events]);

  const handleSaved = (savedEvent: EventItem, mode: 'create' | 'edit') => {
    setActionError(null);
    if (mode === 'create') {
      setEvents((prev) =>
        [...prev, savedEvent].sort(
          (a, b) =>
            new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
        )
      );
      setSuccessNotice(`Created "${savedEvent.name}" (${savedEvent.eventCode}).`);
    } else {
      setEvents((prev) =>
        prev.map((ev) => (ev.id === savedEvent.id ? savedEvent : ev))
      );
      setSuccessNotice(`Updated "${savedEvent.name}".`);
    }
  };

  const handleSeatsUpdated = (updatedEvent: EventItem) => {
    setEvents((prev) =>
      prev.map((ev) => (ev.id === updatedEvent.id ? updatedEvent : ev))
    );
    setSuccessNotice(
      `Updated seat capacity for "${updatedEvent.name}" to ${updatedEvent.seatsAvailable} seats.`
    );
  };

  const handleConfirmDelete = async () => {
    if (!token || !deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    setSuccessNotice(null);
    try {
      await eventsApi.delete(token, deleteTarget.id);
      setEvents((prev) => prev.filter((ev) => ev.id !== deleteTarget.id));
      setSuccessNotice(`Removed "${deleteTarget.name}" from active listings.`);
      setDeleteTarget(null);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setActionError(err.message);
      } else {
        setActionError('Unable to delete event right now.');
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-brand-navy">
            Admin Dashboard
          </h1>
          <p className="text-sm text-brand-muted mt-1">
            Create upcoming events, update schedules or pricing, and manage
            seat capacity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 text-sm text-brand-navy cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(e) => setIncludePast(e.target.checked)}
              className="rounded border-brand-border text-brand-primary focus:ring-brand-primary"
            />
            Show past events
          </label>
          <button
            type="button"
            onClick={() => {
              setEditingEvent(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primaryHover text-white text-sm font-semibold transition-colors shadow-sm"
          >
            <CalendarPlus className="w-4 h-4" />
            Add Event
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-brand-border p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
            Upcoming Events
          </p>
          <p className="text-3xl font-extrabold text-brand-navy mt-1">
            {metrics.totalEvents}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-brand-border p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
            Total Available Seats
          </p>
          <p className="text-3xl font-extrabold text-brand-primary mt-1">
            {metrics.totalSeats}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-brand-border p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
            Sold-Out Events
          </p>
          <p className="text-3xl font-extrabold text-brand-navy mt-1">
            {metrics.soldOutCount}
          </p>
        </div>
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
        <div className="h-56 rounded-2xl bg-white border border-slate-200 animate-pulse" />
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
            onClick={() => void loadEvents()}
            className="px-4 py-2 rounded-xl bg-brand-error text-white text-sm font-semibold"
          >
            Retry
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center space-y-3">
          <h2 className="text-lg font-bold text-brand-navy">
            No upcoming events yet
          </h2>
          <p className="text-sm text-brand-muted">
            Create your first live experience to make tickets available to
            customers.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-brand-border text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  <th className="py-3 px-3">Event</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Date & Time</th>
                  <th className="py-3 px-3">Price</th>
                  <th className="py-3 px-3">Seats</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {events.map((ev) => {
                  const availability = getEventAvailability(ev);
                  const statusBadge =
                    availability === 'SOLD_OUT'
                      ? 'bg-red-50 text-brand-error'
                      : availability === 'LIMITED'
                        ? 'bg-amber-50 text-amber-900'
                        : 'bg-emerald-50 text-emerald-800';

                  return (
                    <tr key={ev.id} className="hover:bg-stone-50/70">
                      <td className="py-3.5 px-3">
                        <p className="font-bold text-brand-navy">{ev.name}</p>
                        <p className="text-xs text-brand-muted">
                          <span className="font-mono">{ev.eventCode}</span> ·{' '}
                          {ev.venue}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-full bg-brand-sage text-brand-primary text-xs font-semibold">
                          {ev.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-brand-muted whitespace-nowrap">
                        {formatEventDateTime(ev.dateTime)}
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-brand-navy whitespace-nowrap">
                        {formatInr(ev.ticketPrice)}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${statusBadge}`}
                        >
                          {ev.seatsAvailable}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSeatsTarget(ev)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-brand-border text-xs font-semibold text-brand-navy hover:bg-stone-100"
                          >
                            <PlusCircle className="w-3.5 h-3.5 text-brand-primary" />
                            Add Seats
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEvent(ev);
                              setFormOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-brand-border text-xs font-semibold text-brand-navy hover:bg-stone-100"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ev)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-brand-error hover:bg-red-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <EventFormModal
        open={formOpen}
        initialEvent={editingEvent}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
        onSaved={handleSaved}
      />

      <AddSeatsModal
        event={seatsTarget}
        onClose={() => setSeatsTarget(null)}
        onUpdated={handleSeatsUpdated}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Event"
        description={
          deleteTarget
            ? `Are you sure you want to remove "${deleteTarget.name}" from upcoming listings? Historical booking records will remain preserved.`
            : ''
        }
        confirmLabel="Delete Event"
        cancelLabel="Keep Event"
        variant="danger"
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
