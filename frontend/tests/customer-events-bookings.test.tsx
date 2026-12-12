import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/context/AuthContext';

function seedAuthenticatedCustomer() {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = `${btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${btoa(
    JSON.stringify({ sub: 'cust-1', exp })
  )}.sig`;
  localStorage.setItem('venuvia_token', token);
  localStorage.setItem(
    'venuvia_user',
    JSON.stringify({
      id: 'cust-1',
      name: 'Riya Sharma',
      email: 'riya@example.com',
      role: 'CUSTOMER',
    })
  );
}

const FUTURE_ISO = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
const PAST_ISO = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const SAMPLE_EVENTS = [
  {
    id: 'ev-1',
    eventCode: 'VNV-CON-001',
    name: 'Pune Music Festival',
    venue: 'Pune, Maharashtra',
    category: 'Concert',
    dateTime: FUTURE_ISO,
    ticketPrice: 999,
    seatsAvailable: 120,
    description: 'Live music evening.',
    imageUrl: null,
    createdAt: FUTURE_ISO,
    updatedAt: FUTURE_ISO,
  },
  {
    id: 'ev-2',
    eventCode: 'VNV-THE-005',
    name: 'Delhi Theatre Experience',
    venue: 'New Delhi',
    category: 'Theatre',
    dateTime: FUTURE_ISO,
    ticketPrice: 850,
    seatsAvailable: 0,
    description: 'Sold out show.',
    imageUrl: null,
    createdAt: FUTURE_ISO,
    updatedAt: FUTURE_ISO,
  },
  {
    id: 'ev-3',
    eventCode: 'VNV-OLD-009',
    name: 'Past Acoustic Night',
    venue: 'Mumbai',
    category: 'Concert',
    dateTime: PAST_ISO,
    ticketPrice: 500,
    seatsAvailable: 25,
    description: 'Already started.',
    imageUrl: null,
    createdAt: PAST_ISO,
    updatedAt: PAST_ISO,
  },
];

describe('Explore Events, Booking Modal & My Bookings Pages', () => {
  beforeEach(() => {
    localStorage.clear();
    seedAuthenticatedCustomer();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists events, disables booking on sold-out and past events, and filters via search API', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { events: SAMPLE_EVENTS } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: { events: [SAMPLE_EVENTS[0]] },
          }),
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

    expect(await screen.findByText('Pune Music Festival')).toBeInTheDocument();
    expect(screen.getByText('Delhi Theatre Experience')).toBeInTheDocument();
    expect(screen.getByText('Past Acoustic Night')).toBeInTheDocument();

    const bookButtons = screen.getAllByRole('button', {
      name: /book now|sold out|event ended/i,
    });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();

    await user.type(screen.getByLabelText(/search events/i), 'Pune');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/events/search?name=Pune'),
        expect.anything()
      );
    });
  });

  it('calculates total price in booking modal, confirms booking, and updates seats', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: { events: [SAMPLE_EVENTS[0]] },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              booking: {
                id: 'bk-1',
                userId: 'cust-1',
                eventId: 'ev-1',
                tickets: 2,
                totalPrice: 1998,
                bookedAt: new Date().toISOString(),
                status: 'CONFIRMED',
                cancelledAt: null,
              },
              event: {
                ...SAMPLE_EVENTS[0],
                seatsAvailable: 118,
              },
            },
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        )
      );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/events']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    await screen.findByText('Pune Music Festival');
    await user.click(screen.getByRole('button', { name: /book now/i }));

    expect(
      screen.getByRole('dialog', { name: /book tickets/i })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    expect(screen.getByText('₹1,998')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(screen.getByText(/booking confirmed/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/118 seats left/i)).toBeInTheDocument();
  });

  it('requires confirmation before cancelling an eligible booking on My Bookings', async () => {
    const user = userEvent.setup();
    const confirmedBooking = {
      id: 'bk-101',
      userId: 'cust-1',
      eventId: 'ev-1',
      tickets: 2,
      totalPrice: 1998,
      bookedAt: new Date().toISOString(),
      status: 'CONFIRMED',
      cancelledAt: null,
      event: SAMPLE_EVENTS[0],
    };

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: { bookings: [confirmedBooking] },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              booking: {
                ...confirmedBooking,
                status: 'CANCELLED',
                cancelledAt: new Date().toISOString(),
              },
              event: { ...SAMPLE_EVENTS[0], seatsAvailable: 122 },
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

    expect(await screen.findByText('Pune Music Festival')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cancel booking/i }));

    expect(
      screen.getByRole('dialog', { name: /cancel booking/i })
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: /yes, cancel booking/i })
    );

    await waitFor(() => {
      expect(screen.getByText('CANCELLED')).toBeInTheDocument();
    });
  });
});
