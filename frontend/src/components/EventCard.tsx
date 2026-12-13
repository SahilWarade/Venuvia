import {
  Calendar,
  Clapperboard,
  Cpu,
  Laugh,
  MapPin,
  Music,
  Sparkles,
  Tag,
  Trophy,
  Utensils,
} from 'lucide-react';
import { useState } from 'react';
import type { EventItem } from '../types/api';
import {
  formatEventDateTime,
  formatInr,
  getEventAvailability,
} from '../utils/format';

const CATEGORY_STYLES: Record<
  string,
  { bg: string; icon: typeof Music; accent: string }
> = {
  Concert: { bg: 'bg-[#115E46]', icon: Music, accent: 'text-amber-300' },
  Conference: { bg: 'bg-[#1C383B]', icon: Cpu, accent: 'text-amber-200' },
  Theatre: {
    bg: 'bg-[#6B212D]',
    icon: Clapperboard,
    accent: 'text-amber-200',
  },
  Comedy: { bg: 'bg-[#8C4A19]', icon: Laugh, accent: 'text-amber-100' },
  Festival: { bg: 'bg-[#1E4D3B]', icon: Utensils, accent: 'text-amber-300' },
  Sports: { bg: 'bg-[#29352E]', icon: Trophy, accent: 'text-emerald-200' },
  Workshop: { bg: 'bg-[#46542B]', icon: Sparkles, accent: 'text-amber-200' },
  Other: { bg: 'bg-brand-navy', icon: Tag, accent: 'text-stone-300' },
};

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  onViewDetails?: (event: EventItem) => void;
}

export function EventCard({ event, onBook, onViewDetails }: EventCardProps) {
  const [imageError, setImageError] = useState(false);
  const availability = getEventAvailability(event);
  const disabled = availability === 'SOLD_OUT' || availability === 'PAST';
  const style = CATEGORY_STYLES[event.category] ?? CATEGORY_STYLES.Other;
  const CategoryIcon = style.icon;

  const badge = (() => {
    switch (availability) {
      case 'PAST':
        return {
          label: 'Event Ended',
          classes: 'bg-stone-100 text-stone-700 border border-stone-200',
        };
      case 'SOLD_OUT':
        return {
          label: 'Sold Out',
          classes: 'bg-red-50 text-brand-error border border-red-200',
        };
      case 'LIMITED':
        return {
          label: 'Limited Seats',
          classes: 'bg-amber-50 text-amber-900 border border-amber-200',
        };
      default:
        return {
          label: 'Booking Open',
          classes: 'bg-brand-sage text-brand-primary border border-emerald-200',
        };
    }
  })();

  const buttonLabel =
    availability === 'SOLD_OUT'
      ? 'Sold Out'
      : availability === 'PAST'
        ? 'Event Ended'
        : 'Book Now';

  return (
    <article className="rounded-2xl bg-white border border-brand-border shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col">
      {event.imageUrl && !imageError ? (
        <div className="relative h-40 bg-stone-100">
          <img
            src={event.imageUrl}
            alt={event.name}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover"
          />
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-brand-surface/95 text-brand-navy text-xs font-semibold shadow-sm">
            {event.category}
          </span>
        </div>
      ) : (
        <div
          className={`relative h-36 ${style.bg} px-5 py-4 flex flex-col justify-between text-white`}
        >
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-1 rounded-full bg-white/15 text-xs font-semibold">
              {event.category}
            </span>
            <span className="text-[11px] font-mono text-stone-200">
              {event.eventCode}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-200">Venuvia Live Pass</span>
            <CategoryIcon className={`w-7 h-7 ${style.accent}`} />
          </div>
        </div>
      )}

      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-lg font-bold text-brand-navy leading-snug">
              {event.name}
            </h2>
            <span
              className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badge.classes}`}
            >
              {badge.label}
            </span>
          </div>

          {event.description && (
            <p className="text-xs text-brand-muted line-clamp-2">
              {event.description}
            </p>
          )}

          <div className="space-y-1.5 pt-1 text-xs text-brand-muted">
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-brand-primary shrink-0" />
              <span className="truncate">{event.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-brand-primary shrink-0" />
              <span>{formatEventDateTime(event.dateTime)}</span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-brand-border flex items-center justify-between gap-3">
          <div>
            <p className="text-lg font-extrabold text-brand-navy">
              {formatInr(event.ticketPrice)}
            </p>
            <p className="text-xs text-brand-muted">
              {event.seatsAvailable} seats left
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onViewDetails && (
              <button
                type="button"
                onClick={() => onViewDetails(event)}
                className="px-3 py-2.5 rounded-xl border border-brand-border text-xs font-semibold text-brand-navy hover:bg-stone-50 transition-colors"
              >
                Details
              </button>
            )}
            <button
              type="button"
              disabled={disabled}
              onClick={() => onBook(event)}
              className="px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primaryHover text-white text-sm font-semibold transition-colors disabled:bg-stone-200 disabled:text-stone-500 disabled:cursor-not-allowed"
            >
              {buttonLabel}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
