import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/context/AuthContext';

function seedUser(role: 'CUSTOMER' | 'ADMIN') {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = `${btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${btoa(
    JSON.stringify({ sub: 'u-1', exp })
  )}.sig`;
  localStorage.setItem('venuvia_token', token);
  localStorage.setItem(
    'venuvia_user',
    JSON.stringify({
      id: 'u-1',
      name: role === 'ADMIN' ? 'Venuvia Admin' : 'Riya Sharma',
      email: role === 'ADMIN' ? 'admin@venuvia.local' : 'riya@example.com',
      role,
    })
  );
}

const FUTURE_ISO = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString();
const PAST_ISO = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const EVENT_FIXTURE = {
  id: 'ev-10',
  eventCode: 'VNV-CON-100',
  name: 'Goa Sunset Music Festival',
  venue: 'Vagator Hilltop, Goa',
  category: 'Festival',
  dateTime: FUTURE_ISO,
  ticketPrice: 1999,
  seatsAvailable: 40,
  description:
    'Three-stage outdoor coastal music experience with acoustic and electronic sets.',
  imageUrl: null,
  createdAt: FUTURE_ISO,
  updatedAt: FUTURE_ISO,
};

describe('Frontend Edge Cases & Smooth UX Flows', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens Event Details modal and transitions smoothly to Booking Modal', async () => {
    const user = userEvent.setup();
    seedUser('CUSTOMER');
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({ success: true, data: { events: [EVENT_FIXTURE] } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/events']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    await screen.findByText('Goa Sunset Music Festival');
    await user.click(screen.getByRole('button', { name: /details/i }));

    expect(
      screen.getByRole('dialog', { name: /goa sunset music festival/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/about this event/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /book tickets/i }));
    expect(
      screen.getByRole('dialog', { name: /book tickets/i })
    ).toBeInTheDocument();
  });

  it('displays API error inside BookingModal and never shows false confirmation', async () => {
    const user = userEvent.setup();
    seedUser('CUSTOMER');
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { events: [EVENT_FIXTURE] } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            error: {
              code: 'INSUFFICIENT_SEATS',
              message: 'Only 1 ticket is currently available.',
            },
          }),
          { status: 409, headers: { 'Content-Type': 'application/json' } }
        )
      );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/events']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    await screen.findByText('Goa Sunset Music Festival');
    await user.click(screen.getByRole('button', { name: /book now/i }));
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/only 1 ticket is currently available/i)
      ).toBeInTheDocument();
    });
    expect(screen.queryByText(/booking confirmed/i)).not.toBeInTheDocument();
  });

  it('hides Cancel button for cancelled and past bookings on My Bookings', async () => {
    seedUser('CUSTOMER');
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            bookings: [
              {
                id: 'bk-cancelled',
                userId: 'u-1',
                eventId: 'ev-10',
                tickets: 1,
                totalPrice: 1999,
                bookedAt: FUTURE_ISO,
                status: 'CANCELLED',
                cancelledAt: FUTURE_ISO,
                event: EVENT_FIXTURE,
              },
              {
                id: 'bk-past',
                userId: 'u-1',
                eventId: 'ev-past',
                tickets: 2,
                totalPrice: 1000,
                bookedAt: PAST_ISO,
                status: 'CONFIRMED',
                cancelledAt: null,
                event: { ...EVENT_FIXTURE, id: 'ev-past', dateTime: PAST_ISO },
              },
            ],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/bookings']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    await screen.findAllByText('Goa Sunset Music Festival');
    expect(screen.getByText('CANCELLED')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /cancel booking/i })
    ).not.toBeInTheDocument();
  });

  it('shows duplicate event code error inside EventFormModal and toggles past events on Admin Dashboard', async () => {
    const user = userEvent.setup();
    seedUser('ADMIN');

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { events: [EVENT_FIXTURE] } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            error: {
              code: 'EVENT_CODE_EXISTS',
              message: 'An event with code "VNV-CON-100" already exists.',
            },
          }),
          { status: 409, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { events: [EVENT_FIXTURE] } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/admin']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    await screen.findByText('Goa Sunset Music Festival');

    await user.click(screen.getByRole('button', { name: /add event/i }));
    await user.type(screen.getByLabelText(/event code/i), 'VNV-CON-100');
    await user.type(screen.getByLabelText(/event name/i), 'Duplicate Festival');
    await user.type(screen.getByLabelText(/^venue$/i), 'Goa');
    await user.type(
      screen.getByLabelText(/date and time/i),
      '2027-07-01T18:00'
    );
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/already exists/i)
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    await user.click(screen.getByLabelText(/show past events/i));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/events?includePast=true'),
        expect.anything()
      );
    });
  });
});
