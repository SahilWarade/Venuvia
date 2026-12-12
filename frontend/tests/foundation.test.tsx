import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/context/AuthContext';
import { formatInr, getEventAvailability } from '../src/utils/format';

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe('Frontend Foundation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('formats INR currency and derives event availability badges accurately', () => {
    expect(formatInr(999)).toBe('₹999');
    expect(formatInr(1498.5)).toBe('₹1,498.50');

    const now = new Date('2027-01-10T12:00:00.000Z');
    expect(
      getEventAvailability(
        { dateTime: '2027-01-09T12:00:00.000Z', seatsAvailable: 20 },
        now
      )
    ).toBe('PAST');
    expect(
      getEventAvailability(
        { dateTime: '2027-02-01T12:00:00.000Z', seatsAvailable: 0 },
        now
      )
    ).toBe('SOLD_OUT');
    expect(
      getEventAvailability(
        { dateTime: '2027-02-01T12:00:00.000Z', seatsAvailable: 8 },
        now
      )
    ).toBe('LIMITED');
    expect(
      getEventAvailability(
        { dateTime: '2027-02-01T12:00:00.000Z', seatsAvailable: 50 },
        now
      )
    ).toBe('OPEN');
  });

  it('renders unauthenticated navigation links and hides protected routes', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.getAllByText('Venuvia').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /login/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /register/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /admin dashboard/i })).not.toBeInTheDocument();
  });

  it('redirects unauthenticated users from protected routes to /login', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/bookings']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(
      screen.getByRole('heading', { name: /sign in to venuvia/i })
    ).toBeInTheDocument();
  });

  it('shows customer links and blocks customer from /admin', () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    localStorage.setItem('venuvia_token', makeFakeJwt({ sub: 'u1', exp }));
    localStorage.setItem(
      'venuvia_user',
      JSON.stringify({
        id: 'u1',
        name: 'Riya Sharma',
        email: 'riya@example.com',
        role: 'CUSTOMER',
      })
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/admin']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.getByRole('link', { name: /my bookings/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /admin dashboard/i })).not.toBeInTheDocument();
    expect(screen.getByText(/administrator access required/i)).toBeInTheDocument();
  });

  it('shows Admin Dashboard link for ADMIN users and toggles mobile menu', async () => {
    const user = userEvent.setup();
    const exp = Math.floor(Date.now() / 1000) + 3600;
    localStorage.setItem('venuvia_token', makeFakeJwt({ sub: 'a1', exp }));
    localStorage.setItem(
      'venuvia_user',
      JSON.stringify({
        id: 'a1',
        name: 'Venuvia Admin',
        email: 'admin@venuvia.local',
        role: 'ADMIN',
      })
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(
      screen.getByRole('link', { name: /admin dashboard/i })
    ).toBeInTheDocument();

    const menuButton = screen.getByRole('button', { name: /toggle navigation/i });
    await user.click(menuButton);
    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
  });
});
