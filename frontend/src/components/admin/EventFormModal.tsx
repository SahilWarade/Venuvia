import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ApiClientError, eventsApi } from '../../services/api';
import {
  EVENT_CATEGORIES,
  type EventItem,
  type EventPayload,
} from '../../types/api';
import { toDatetimeLocalValue } from '../../utils/format';

interface EventFormModalProps {
  open: boolean;
  initialEvent: EventItem | null;
  onClose: () => void;
  onSaved: (event: EventItem, mode: 'create' | 'edit') => void;
}

export function EventFormModal({
  open,
  initialEvent,
  onClose,
  onSaved,
}: EventFormModalProps) {
  const { token } = useAuth();
  const isEdit = Boolean(initialEvent);

  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState<string>(EVENT_CATEGORIES[0]);
  const [dateTime, setDateTime] = useState('');
  const [ticketPrice, setTicketPrice] = useState('499');
  const [seatsAvailable, setSeatsAvailable] = useState('100');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialEvent) {
      setEventCode(initialEvent.eventCode);
      setName(initialEvent.name);
      setVenue(initialEvent.venue);
      setCategory(initialEvent.category);
      setDateTime(toDatetimeLocalValue(initialEvent.dateTime));
      setTicketPrice(String(initialEvent.ticketPrice));
      setSeatsAvailable(String(initialEvent.seatsAvailable));
      setDescription(initialEvent.description ?? '');
      setImageUrl(initialEvent.imageUrl ?? '');
    } else {
      setEventCode('');
      setName('');
      setVenue('');
      setCategory(EVENT_CATEGORIES[0]);
      setDateTime('');
      setTicketPrice('499');
      setSeatsAvailable('100');
      setDescription('');
      setImageUrl('');
    }
  }, [open, initialEvent]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || submitting) return;
    setError(null);

    const trimmedCode = eventCode.trim().toUpperCase();
    const trimmedName = name.trim();
    const trimmedVenue = venue.trim();
    const priceNum = Number(ticketPrice);
    const seatsNum = Number(seatsAvailable);

    if (trimmedCode.length < 3) {
      setError('Event code must be at least 3 characters.');
      return;
    }
    if (trimmedName.length < 2) {
      setError('Event name must be at least 2 characters.');
      return;
    }
    if (trimmedVenue.length < 2) {
      setError('Venue must be at least 2 characters.');
      return;
    }
    if (!dateTime || Number.isNaN(Date.parse(dateTime))) {
      setError('Please select a valid event date and time.');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setError('Ticket price must be a non-negative number.');
      return;
    }
    if (!Number.isInteger(seatsNum) || seatsNum < 0) {
      setError('Available seats must be a non-negative whole number.');
      return;
    }

    const payload: EventPayload = {
      eventCode: trimmedCode,
      name: trimmedName,
      venue: trimmedVenue,
      category,
      dateTime: new Date(dateTime).toISOString(),
      ticketPrice: priceNum,
      seatsAvailable: seatsNum,
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(imageUrl.trim() ? { imageUrl: imageUrl.trim() } : {}),
    };

    setSubmitting(true);
    try {
      if (initialEvent) {
        const res = await eventsApi.update(token, initialEvent.id, payload);
        onSaved(res.event, 'edit');
      } else {
        const res = await eventsApi.create(token, payload);
        onSaved(res.event, 'create');
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to save event. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-modal-title"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden my-8">
        <div className="px-6 py-4 bg-brand-navy text-white flex items-center justify-between">
          <h2 id="event-form-modal-title" className="text-lg font-bold">
            {isEdit ? 'Edit Event' : 'Add New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close event form"
            className="p-1 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-brand-error"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label
                htmlFor="event-code"
                className="block text-xs font-semibold text-brand-navy"
              >
                Event code
              </label>
              <input
                id="event-code"
                type="text"
                required
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                placeholder="VNV-CON-001"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-brand-violet"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="event-category"
                className="block text-xs font-semibold text-brand-navy"
              >
                Category
              </label>
              <select
                id="event-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-violet"
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="event-name"
              className="block text-xs font-semibold text-brand-navy"
            >
              Event name
            </label>
            <input
              id="event-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Pune Music Festival"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label
                htmlFor="event-venue"
                className="block text-xs font-semibold text-brand-navy"
              >
                Venue
              </label>
              <input
                id="event-venue"
                type="text"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Balewadi Arena, Pune"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="event-datetime"
                className="block text-xs font-semibold text-brand-navy"
              >
                Date and time
              </label>
              <input
                id="event-datetime"
                type="datetime-local"
                required
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label
                htmlFor="event-price"
                className="block text-xs font-semibold text-brand-navy"
              >
                Ticket price (INR)
              </label>
              <input
                id="event-price"
                type="number"
                min={0}
                step="0.01"
                required
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="event-seats"
                className="block text-xs font-semibold text-brand-navy"
              >
                Available seats
              </label>
              <input
                id="event-seats"
                type="number"
                min={0}
                step={1}
                required
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="event-description"
              className="block text-xs font-semibold text-brand-navy"
            >
              Description (optional)
            </label>
            <textarea
              id="event-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview for attendees..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="event-image-url"
              className="block text-xs font-semibold text-brand-navy"
            >
              Image URL (optional)
            </label>
            <input
              id="event-image-url"
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/banner.jpg"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-brand-navy hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primaryHover text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : isEdit
                  ? 'Save Changes'
                  : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
