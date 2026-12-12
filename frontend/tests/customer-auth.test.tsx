import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/context/AuthContext';

function makeJwt(payload: Record<string, unknown>): string {
  return `${btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${btoa(
    JSON.stringify(payload)
  )}.sig`;
}

describe('Customer Registration & Login Pages', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates registration fields inline and rejects mismatched passwords', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/register']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    await user.type(screen.getByLabelText(/full name/i), 'Aarav Kulkarni');
    await user.type(screen.getByLabelText(/email address/i), 'aarav@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123');
    await user.type(screen.getByLabelText(/confirm password/i), 'Different123');

    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('toggles password visibility and registers a new user', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            user: {
              id: 'u1',
              name: 'Aarav Kulkarni',
              email: 'aarav@example.com',
              role: 'CUSTOMER',
            },
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      )
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/register']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.type(screen.getByLabelText(/full name/i), 'Aarav Kulkarni');
    await user.type(screen.getByLabelText(/email address/i), 'aarav@example.com');
    await user.type(passwordInput, 'Password123');
    await user.type(screen.getByLabelText(/confirm password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/account created/i)
      ).toBeInTheDocument();
    });
  });

  it('displays clear error message on failed login and navigates to /events on success', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            error: {
              code: 'INVALID_CREDENTIALS',
              message: 'Invalid email or password.',
            },
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              token: makeJwt({
                sub: 'u1',
                exp: Math.floor(Date.now() / 1000) + 3600,
              }),
              user: {
                id: 'u1',
                name: 'Meera Nair',
                email: 'meera@example.com',
                role: 'CUSTOMER',
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { events: [] } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    await user.type(screen.getByLabelText(/email address/i), 'meera@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/invalid email or password/i)).toBeInTheDocument();
    });

    await user.clear(screen.getByLabelText(/^password$/i));
    await user.type(screen.getByLabelText(/^password$/i), 'RightPass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /explore events/i })
      ).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalled();
  });
});
