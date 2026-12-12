import type { ReactNode } from 'react';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-brand-surface text-brand-navy">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
