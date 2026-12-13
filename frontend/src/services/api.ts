import type {
  BookingItem,
  EventItem,
  EventPayload,
  EventSearchParams,
  User,
} from '../types/api';

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

async function request<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  const payload = (await response.json().catch(() => ({}))) as ApiResponse<T>;

  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new ApiClientError(
      response.status,
      payload.error?.code ?? 'REQUEST_FAILED',
      payload.error?.message ?? 'An unexpected error occurred.'
    );
  }

  return payload.data;
}

export const authApi = {
  register(input: { name: string; email: string; password: string }) {
    return request<{ user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  login(input: { email: string; password: string }) {
    return request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
};

export const eventsApi = {
  list(token: string, includePast = false) {
    const path = includePast ? '/events?includePast=true' : '/events';
    return request<{ events: EventItem[] }>(path, { token });
  },
  search(token: string, params: EventSearchParams) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        query.set(key, value);
      }
    });
    const qs = query.toString();
    return request<{ events: EventItem[] }>(
      qs ? `/events/search?${qs}` : '/events/search',
      { token }
    );
  },
  create(token: string, payload: EventPayload) {
    return request<{ event: EventItem }>('/events', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },
  update(token: string, eventId: string, payload: Partial<EventPayload>) {
    return request<{ event: EventItem }>(`/events/${eventId}`, {
      method: 'PUT',
      token,
      body: JSON.stringify(payload),
    });
  },
  delete(token: string, eventId: string) {
    return request<{ deletedId: string }>(`/events/${eventId}`, {
      method: 'DELETE',
      token,
    });
  },
  addSeats(token: string, eventId: string, seats: number) {
    return request<{ event: EventItem }>(`/events/${eventId}/add-seats`, {
      method: 'POST',
      token,
      body: JSON.stringify({ seats }),
    });
  },
  book(token: string, eventId: string, tickets: number) {
    return request<{ booking: BookingItem; event: EventItem }>(
      `/events/${eventId}/book`,
      {
        method: 'POST',
        token,
        body: JSON.stringify({ tickets }),
      }
    );
  },
};

export const bookingsApi = {
  myBookings(token: string) {
    return request<{ bookings: BookingItem[] }>('/bookings/me', { token });
  },
  cancel(token: string, bookingId: string) {
    return request<{ booking: BookingItem; event: EventItem }>(
      `/bookings/${bookingId}/cancel`,
      {
        method: 'POST',
        token,
      }
    );
  },
};
