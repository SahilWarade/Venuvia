import { PlusCircle, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ApiClientError, eventsApi } from '../../services/api';
import type { EventItem } from '../../types/api';

interface AddSeatsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onUpdated: (event: EventItem) => void;
}

export function AddSeatsModal({
  event,
  onClose,
  onUpdated,
}: AddSeatsModalProps) {
  const { token } = useAuth();
  const [seatsInput, setSeatsInput] = useState('25');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSeatsInput('25');
    setError(null);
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

  const parsedSeats = Number(seatsInput);
  const validSeats = Number.isInteger(parsedSeats) && parsedSeats >= 1;
  const previewTotal = validSeats
    ? event.seatsAvailable + parsedSeats
    : event.seatsAvailable;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !validSeats || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await eventsApi.addSeats(token, event.id, parsedSeats);
      onUpdated(res.event);
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to add seats right now.');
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
      aria-labelledby="add-seats-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-brand-navy text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-brand-amber" />
            <h2 id="add-seats-modal-title" className="text-lg font-bold">
              Add Seats
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close add seats dialog"
            className="p-1 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="rounded-xl bg-brand-surface border border-slate-200 p-4 space-y-1 text-sm">
            <p className="font-bold text-brand-navy">{event.name}</p>
            <p className="text-brand-muted">
              Current available seats:{' '}
              <strong className="text-brand-navy">
                {event.seatsAvailable}
              </strong>
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-brand-error"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="additional-seats-input"
              className="block text-sm font-medium text-brand-navy"
            >
              Additional seats
            </label>
            <input
              id="additional-seats-input"
              type="number"
              min={1}
              step={1}
              value={seatsInput}
              onChange={(e) => setSeatsInput(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
            />
            {!validSeats && (
              <p className="text-xs text-brand-error">
                Please enter a positive whole number of seats.
              </p>
            )}
          </div>

          <div className="rounded-xl bg-brand-sage border border-emerald-200 px-4 py-3 text-sm text-brand-primary font-semibold">
            Updated availability: {previewTotal}
          </div>

          <div className="flex justify-end gap-3 pt-2">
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
              disabled={!validSeats || submitting}
              className="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primaryHover text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {submitting ? 'Updating...' : 'Confirm Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
