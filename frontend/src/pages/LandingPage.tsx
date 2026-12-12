import {
  ArrowRight,
  CalendarCheck2,
  Clapperboard,
  Cpu,
  Laugh,
  Music,
  ShieldCheck,
  Sparkles,
  TicketCheck,
  Trophy,
  Utensils,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const CATEGORY_CARDS = [
  { name: 'Concert', desc: 'Live arena & indie performances', icon: Music },
  { name: 'Conference', desc: 'Developer & startup summits', icon: Cpu },
  { name: 'Theatre', desc: 'Contemporary & classic stage', icon: Clapperboard },
  { name: 'Comedy', desc: 'Stand-up showcases & improv', icon: Laugh },
  { name: 'Festival', desc: 'Music, food & cultural fests', icon: Utensils },
  { name: 'Sports', desc: 'Tournaments & stadium matches', icon: Trophy },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="space-y-20 pb-16">
      <section className="relative overflow-hidden bg-brand-navy text-brand-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/25 text-amber-300 text-xs font-semibold tracking-wide uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              Venuvia Ticketing Platform
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              Life is better live.
            </h1>
            <p className="text-lg text-stone-300 max-w-2xl leading-relaxed">
              Discover extraordinary events. Book your next experience. Make
              memories that matter.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/events"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-primary hover:bg-emerald-800 text-white font-semibold text-sm transition-colors shadow-sm"
              >
                Explore Events
                <ArrowRight className="w-4 h-4" />
              </Link>
              {isAuthenticated ? (
                <Link
                  to="/bookings"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-stone-500 hover:border-amber-300 text-brand-surface font-semibold text-sm transition-colors"
                >
                  My Bookings
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-stone-500 hover:border-amber-300 text-brand-surface font-semibold text-sm transition-colors"
                >
                  Get Started
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-[#1A2E27] border border-emerald-900/70 p-6 space-y-5 shadow-xl">
              <div className="flex items-center justify-between border-b border-emerald-900/80 pb-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                    Sample Pass Preview
                  </p>
                  <p className="text-lg font-bold mt-1 text-white">
                    Confirmed Seat Allocation
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold">
                  Instant Lock
                </span>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-stone-300">
                  <span>Real-time seat checks</span>
                  <span className="font-semibold text-white">Transactional</span>
                </div>
                <div className="flex justify-between text-stone-300">
                  <span>Transparent pricing</span>
                  <span className="font-semibold text-white">INR (₹)</span>
                </div>
                <div className="flex justify-between text-stone-300">
                  <span>Pre-event cancellation</span>
                  <span className="font-semibold text-white">1-Click Refund</span>
                </div>
              </div>

              <div className="pt-2 border-t border-emerald-900/80 flex items-center justify-between text-xs text-stone-400">
                <span>Sign in to browse live upcoming events</span>
                <span className="text-amber-300 font-semibold">VNV Pass</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-brand-navy">
            Browse by Experience
          </h2>
          <p className="text-brand-muted">
            From intimate comedy clubs to packed developer summits, find seats
            across curated categories.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {CATEGORY_CARDS.map(({ name, desc, icon: Icon }) => (
            <Link
              key={name}
              to={`/events?category=${encodeURIComponent(name)}`}
              className="group rounded-2xl bg-white border border-brand-border p-6 hover:border-brand-primary hover:shadow-md transition-all flex items-start gap-4"
            >
              <div className="w-11 h-11 rounded-xl bg-brand-sage text-brand-primary flex items-center justify-center shrink-0 group-hover:bg-brand-primary group-hover:text-white transition-colors">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-brand-navy group-hover:text-brand-primary transition-colors">
                  {name}
                </h3>
                <p className="text-sm text-brand-muted mt-1">{desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white border border-brand-border p-8 sm:p-10 grid md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <TicketCheck className="w-7 h-7 text-brand-primary" />
            <h3 className="font-bold text-lg text-brand-navy">
              Zero Overselling
            </h3>
            <p className="text-sm text-brand-muted leading-relaxed">
              Every ticket reservation is backed by atomic database transactions
              so confirmed seats are genuinely yours.
            </p>
          </div>
          <div className="space-y-2">
            <ShieldCheck className="w-7 h-7 text-brand-emerald" />
            <h3 className="font-bold text-lg text-brand-navy">
              Locked Booking Totals
            </h3>
            <p className="text-sm text-brand-muted leading-relaxed">
              Your booking total is recorded at purchase time and remains
              protected even if event ticket prices change later.
            </p>
          </div>
          <div className="space-y-2">
            <CalendarCheck2 className="w-7 h-7 text-brand-amber" />
            <h3 className="font-bold text-lg text-brand-navy">
              Flexible Cancellations
            </h3>
            <p className="text-sm text-brand-muted leading-relaxed">
              Plans changed? Cancel eligible bookings anytime before the event
              begins and release your seats back instantly.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
