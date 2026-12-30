import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthProvider';
import RoleGate from './RoleGate';
import { SESSION_STORAGE_KEY } from '../api/client';

function AuthControls() {
  const { user, login, logout } = useAuth();
  return (
    <div>
      <span>{user?.name || 'Signed out'}</span>
      <button onClick={() => login({ email: 'admin@example.com', password: 'password' })}>Login</button>
      <button onClick={logout}>Logout</button>
      <RoleGate roles={['admin']}><span>Admin actions</span></RoleGate>
    </div>
  );
}

describe('AuthProvider', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('persists the login token and user for the current browser session', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({
        token: 'fresh-token',
        user: { id: 'user-1', name: 'Taylor', role: 'admin' },
      }),
    }));

    render(<AuthProvider><AuthControls /></AuthProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(await screen.findByText('Taylor')).toBeInTheDocument();
    expect(screen.getByText('Admin actions')).toBeInTheDocument();
    await waitFor(() => {
      expect(JSON.parse(window.sessionStorage.getItem(SESSION_STORAGE_KEY))).toEqual({
        token: 'fresh-token',
        user: { id: 'user-1', name: 'Taylor', role: 'admin' },
      });
    });
  });

  it('removes the session and admin-only controls on logout', async () => {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
      token: 'token',
      user: { id: 'user-2', name: 'Sam', role: 'staff' },
    }));
    render(<AuthProvider><AuthControls /></AuthProvider>);

    expect(screen.queryByText('Admin actions')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Logout' }));

    expect(screen.getByText('Signed out')).toBeInTheDocument();
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });
});
