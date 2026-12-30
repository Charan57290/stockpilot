import { beforeEach, describe, expect, it, vi } from 'vitest';
import { request, SESSION_STORAGE_KEY, toQueryString } from './client';

function jsonResponse(payload, status = 200) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: () => 'application/json' },
    json: async () => payload,
  };
}

describe('API client', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('sends the stored bearer token and parses the API response', async () => {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
      token: 'signed-token',
      user: { role: 'staff' },
    }));
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ data: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(request('/products')).resolves.toEqual({ data: [] });
    expect(fetchMock).toHaveBeenCalledWith('/api/products', expect.objectContaining({
      headers: expect.any(Headers),
    }));
    expect(fetchMock.mock.calls[0][1].headers.get('Authorization')).toBe('Bearer signed-token');
  });

  it('uses the backend error envelope and clears a session after unauthorized responses', async () => {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ token: 'expired' }));
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(
      { error: { message: 'Invalid or expired token' } },
      401,
    ));
    vi.stubGlobal('fetch', fetchMock);
    const unauthorized = vi.fn();
    window.addEventListener('stockpilot:unauthorized', unauthorized);

    await expect(request('/dashboard/stats')).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      message: 'Invalid or expired token',
    });
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(unauthorized).toHaveBeenCalledOnce();
    window.removeEventListener('stockpilot:unauthorized', unauthorized);
  });

  it('serializes list filters without empty values', () => {
    expect(toQueryString({ page: 2, search: 'garden tools', lowStock: '', supplier: undefined }))
      .toBe('?page=2&search=garden+tools');
  });
});
