import { AlertCircle, CalendarX2, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { EventDetailsModal } from '../components/EventDetailsModal';
import { SkeletonCard } from '../components/ui/SkeletonCard';
import { useAuth } from '../context/AuthContext';
import { ApiClientError, eventsApi } from '../services/api';
import {
  EVENT_CATEGORIES,
  type EventItem,
  type EventSearchParams,
} from '../types/api';

const EMPTY_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function ExploreEventsPage() {
  const { token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') ?? '';

  const [filters, setFilters] = useState<EventSearchParams>({
    ...EMPTY_FILTERS,
    category: initialCategory,
  });
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [detailsEvent, setDetailsEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(
    async (activeFilters: EventSearchParams) => {
      if (!token) return;
      setLoading(true);
      setError(null);

      const hasFilters = Object.values(activeFilters).some(
        (v) => v !== undefined && v.trim() !== ''
      );

      try {
        const res = hasFilters
          ? await eventsApi.search(token, activeFilters)
          : await eventsApi.list(token);
        setEvents(res.events);
      } catch (err) {
        if (err instanceof ApiClientError) {
          setError(err.message);
        } else {
          setError('Unable to load upcoming events right now.');
        }
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    void loadEvents({
      ...EMPTY_FILTERS,
      category: initialCategory,
    });
  }, [loadEvents, initialCategory]);

  const handleApplyFilters = (e: FormEvent) => {
    e.preventDefault();
    void loadEvents(filters);
  };

  const handleClearFilters = () => {
    setFilters(EMPTY_FILTERS);
    if (searchParams.has('category')) {
      setSearchParams({});
    }
    void loadEvents(EMPTY_FILTERS);
  };

  const handleEventBooked = (updatedEvent: EventItem) => {
    setEvents((prev) =>
      prev.map((ev) => (ev.id === updatedEvent.id ? updatedEvent : ev))
    );
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-brand-navy">
            Explore Events
          </h1>
          <p className="text-sm text-brand-muted">
            Search upcoming concerts, conferences, workshops, and live shows.
          </p>
        </div>
        {!loading && !error && (
          <p className="text-sm font-medium text-brand-muted">
            Showing{' '}
            <strong className="text-brand-navy">{events.length}</strong>{' '}
            {events.length === 1 ? 'event' : 'events'}
          </p>
        )}
      </div>

      <form
        onSubmit={handleApplyFilters}
        className="rounded-2xl bg-white border border-brand-border p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-brand-navy">
          <SlidersHorizontal className="w-4 h-4 text-brand-primary" />
          Search & Filter Events
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label
              htmlFor="filter-name"
              className="block text-xs font-medium text-brand-muted mb-1"
            >
              Search events
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-brand-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="filter-name"
                type="text"
                value={filters.name ?? ''}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="Event name..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-venue"
              className="block text-xs font-medium text-brand-muted mb-1"
            >
              Venue or city
            </label>
            <input
              id="filter-venue"
              type="text"
              value={filters.venue ?? ''}
              onChange={(e) =>
                setFilters((f) => ({ ...f, venue: e.target.value }))
              }
              placeholder="e.g. Pune, Bengaluru"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
            />
          </div>

          <div>
            <label
              htmlFor="filter-category"
              className="block text-xs font-medium text-brand-muted mb-1"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category ?? ''}
              onChange={(e) =>
                setFilters((f) => ({ ...f, category: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-violet"
            >
              <option value="">All Categories</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="filter-min-price"
                className="block text-xs font-medium text-brand-muted mb-1"
              >
                Min ₹
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                value={filters.minPrice ?? ''}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, minPrice: e.target.value }))
                }
                placeholder="0"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
              />
            </div>
            <div>
              <label
                htmlFor="filter-max-price"
                className="block text-xs font-medium text-brand-muted mb-1"
              >
                Max ₹
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                value={filters.maxPrice ?? ''}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, maxPrice: e.target.value }))
                }
                placeholder="5000"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-start-date"
              className="block text-xs font-medium text-brand-muted mb-1"
            >
              From date
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={filters.startDate ?? ''}
              onChange={(e) =>
                setFilters((f) => ({ ...f, startDate: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
            />
          </div>

          <div>
            <label
              htmlFor="filter-end-date"
              className="block text-xs font-medium text-brand-muted mb-1"
            >
              To date
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={filters.endDate ?? ''}
              onChange={(e) =>
                setFilters((f) => ({ ...f, endDate: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-violet"
            />
          </div>

          <div className="sm:col-span-2 flex items-end justify-end gap-3">
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-brand-border text-sm font-medium text-brand-navy hover:bg-stone-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear all filters
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-brand-primary hover:bg-brand-primaryHover text-white text-sm font-semibold transition-colors"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </form>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 border border-red-200 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-brand-error shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold text-red-900">
                Could not load events
              </h2>
              <p className="text-sm text-brand-error mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadEvents(filters)}
            className="px-4 py-2 rounded-xl bg-brand-error text-white text-sm font-semibold hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center space-y-3">
          <CalendarX2 className="w-10 h-10 text-brand-muted mx-auto" />
          <h2 className="text-lg font-bold text-brand-navy">
            No matching upcoming events
          </h2>
          <p className="text-sm text-brand-muted max-w-md mx-auto">
            Try widening your search criteria or clearing active filters to see
            all available live experiences.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold hover:bg-brand-primaryHover"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBook={(ev) => setSelectedEvent(ev)}
              onViewDetails={(ev) => setDetailsEvent(ev)}
            />
          ))}
        </div>
      )}

      <EventDetailsModal
        event={detailsEvent}
        onClose={() => setDetailsEvent(null)}
        onBook={(ev) => setSelectedEvent(ev)}
      />

      <BookingModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onBooked={handleEventBooked}
      />
    </section>
  );
}
