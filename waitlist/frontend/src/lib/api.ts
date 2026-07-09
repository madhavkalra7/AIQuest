const API_BASE = import.meta.env.VITE_WAITLIST_API || 'http://localhost:6001';

export interface JoinPayload {
  name: string;
  email: string;
  country: string;
  age: number;
}

export interface JoinResult {
  success: boolean;
  position: number;
  email: string;
  alreadyJoined?: boolean;
  message?: string;
}

export interface CountResult {
  count: number;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data && data.message) || `Request failed (${res.status})`);
  }
  return data as T;
}

export const waitlistApi = {
  join: (payload: JoinPayload) =>
    request<JoinResult>('/api/waitlist', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  count: () => request<CountResult>('/api/waitlist/count'),
};
