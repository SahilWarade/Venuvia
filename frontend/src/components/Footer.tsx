import { VenuviaLogo } from './VenuviaLogo';

export function Footer() {
  return (
    <footer className="border-t border-brand-border bg-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-brand-muted">
        <div className="flex items-center gap-2">
          <VenuviaLogo className="w-6 h-6" />
          <span className="font-semibold text-brand-navy">Venuvia</span>
          <span>— Where Experiences Begin.</span>
        </div>
        <p>© {new Date().getFullYear()} Venuvia Event Ticketing Platform</p>
      </div>
    </footer>
  );
}
