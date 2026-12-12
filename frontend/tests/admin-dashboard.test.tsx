import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/context/AuthContext';

function seedAuthenticatedAdmin() {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = `${btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${btoa(
    JSON.stringify({ sub: 'admin-1', exp })
  )}.sig`;
  localStorage.setItem('venuvia_token', token);
  localStorage.setItem(
    'venuvia_user',
    JSON.stringify({
      id: 'admin-1',
      name: 'Venuvia Admin',
      email: 'admin@venuvia.local',
      role: 'ADMIN',
    })
  );
}

const FUTURE_ISO = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

const INITIAL_EVENTS = [
  {
    id: 'ev-1',
    eventCode: 'VNV-CON-001',
    name: 'Pune Music Festival',
    venue: 'Pune, Maharashtra',
    category: 'Concert',
    dateTime: FUTURE_ISO,
    ticketPrice: 999,
    seatsAvailable: 100,
    description: 'Live music festival.',
    imageUrl: null,
    createdAt: FUTURE_ISO,
    updatedAt: FUTURE_ISO,
  },
];

describe('Admin Dashboard Page', () => {
  beforeEach(() => {
    localStorage.clear();
    seedAuthenticatedAdmin();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('allows an admin to create a new event from the dashboard', async () => {
    const user = userEvent.setup();
    const createdEvent = {
      ...INITIAL_EVENTS[0],
      id: 'ev-2',
      eventCode: 'VNV-CNF-010',
      name: 'Bengaluru Developer Summit',
      venue: 'Bengaluru',
      category: 'Conference',
      ticketPrice: 2499,
      seatsAvailable: 200,
    };

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { events: INITIAL_EVENTS } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { event: createdEvent } }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        )
      );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/admin']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText('Pune Music Festival')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add event/i }));
    await user.type(screen.getByLabelText(/event code/i), 'VNV-CNF-010');
    await user.type(
      screen.getByLabelText(/event name/i),
      'Bengaluru Developer Summit'
    );
    await user.type(screen.getByLabelText(/^venue$/i), 'Bengaluru');
    await user.selectOptions(screen.getByLabelText(/category/i), 'Conference');
    await user.type(
      screen.getByLabelText(/date and time/i),
      '2027-06-15T10:00'
    );
    await user.clear(screen.getByLabelText(/ticket price/i));
    await user.type(screen.getByLabelText(/ticket price/i), '2499');
    await user.clear(screen.getByLabelText(/available seats/i));
    await user.type(screen.getByLabelText(/available seats/i), '200');

    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(
      await screen.findByText('Bengaluru Developer Summit')
    ).toBeInTheDocument();
  });

  it('pre-fills edit form, previews added seats, and confirms deletion', async () => {
    const user = userEvent.setup();
    const updatedEvent = {
      ...INITIAL_EVENTS[0],
      name: 'Pune Music Festival Deluxe',
    };
    const moreSeatsEvent = {
      ...updatedEvent,
      seatsAvailable: 150,
    };

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { events: INITIAL_EVENTS } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { event: updatedEvent } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { event: moreSeatsEvent } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { deletedId: 'ev-1' } }),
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

    expect(await screen.findByText('Pune Music Festival')).toBeInTheDocument();

    // Edit
    await user.click(screen.getByRole('button', { name: /edit/i }));
    const nameInput = screen.getByLabelText(/event name/i);
    expect(nameInput).toHaveValue('Pune Music Festival');
    await user.clear(nameInput);
    await user.type(nameInput, 'Pune Music Festival Deluxe');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(
      await screen.findByText('Pune Music Festival Deluxe')
    ).toBeInTheDocument();

    // Add seats with live preview
    await user.click(screen.getByRole('button', { name: /add seats/i }));
    const seatsInput = screen.getByLabelText(/additional seats/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '50');
    expect(screen.getByText(/updated availability: 150/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm seats/i }));

    await waitFor(() => {
      expect(
        within(screen.getByRole('table')).getByText('150')
      ).toBeInTheDocument();
    });

    // Delete with confirmation
    await user.click(screen.getByRole('button', { name: /^delete$/i }));
    await user.click(screen.getByRole('button', { name: /delete event/i }));

    await waitFor(() => {
      expect(
        screen.queryByText('Pune Music Festival Deluxe')
      ).not.toBeInTheDocument();
    });
  });
});
