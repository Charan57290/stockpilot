import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthProvider } from './auth/AuthProvider';
import { SESSION_STORAGE_KEY } from './api/client';
import App from './App';

describe('app routes', () => {
  beforeEach(() => window.sessionStorage.clear());

  it('redirects an unauthenticated deep link to the login page', async () => {
    render(
      <MemoryRouter initialEntries={['/products']}>
        <AuthProvider><App /></AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Sign in to StockPilot' })).toBeInTheDocument();
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });
});
