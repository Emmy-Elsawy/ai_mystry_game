// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiDemoSession, apiFetchCases, apiSignup } from './api';

const fetchMock = vi.fn();

describe('frontend API session handling', () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('sends the current bearer token with player data requests', async () => {
    localStorage.setItem('mystery_session_token', 'session-token');
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ cases: [], player: {} }) });

    await apiFetchCases('player-42');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('player_id=player-42');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer session-token');
  });

  it('clears an expired token and emits the session-expired event', async () => {
    localStorage.setItem('mystery_session_token', 'expired-token');
    fetchMock.mockResolvedValue({ ok: false, status: 401, json: async () => ({ detail: 'expired' }) });
    const expired = vi.fn();
    window.addEventListener('mystery-session-expired', expired);

    await expect(apiFetchCases('player-42')).rejects.toThrow('Failed to retrieve active case archives');

    expect(localStorage.getItem('mystery_session_token')).toBeNull();
    expect(expired).toHaveBeenCalledOnce();
    window.removeEventListener('mystery-session-expired', expired);
  });

  it('starts a demo session without exposing credentials in the request', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ player: { id: 'guest-1' }, access_token: 'guest-token' }) });

    const result = await apiDemoSession();

    expect(result.access_token).toBe('guest-token');
    expect(fetchMock.mock.calls[0][0]).toContain('/auth/demo');
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
  });

  it('sends registration details to the backend without a session token', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ access_token: 'new-token' }) });

    await apiSignup('detective@example.test', 'securepass8', 'Detective', false);

    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(init.body)).toMatchObject({ email: 'detective@example.test', password: 'securepass8', remember_me: false });
    expect(new Headers(init.headers).has('Authorization')).toBe(false);
  });
});
