import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useSearchParams } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ state: { loading: false, isAuthenticated: false } }),
}));

function LoginProbe() {
  const [params] = useSearchParams();
  return <div data-testid="login">returnUrl={params.get('returnUrl')}</div>;
}

describe('ProtectedRoute', () => {
  it('preserves the search string in the login return URL', () => {
    render(
      <MemoryRouter initialEntries={['/app?page=settings&tab=workspaces']}>
        <Routes>
          <Route path="/app" element={<ProtectedRoute><div>app</div></ProtectedRoute>} />
          <Route path="/login" element={<LoginProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    // Without the search string, a deep link that requires sign-in would
    // return the user to /app and the jobs list instead of Settings.
    expect(screen.getByTestId('login')).toHaveTextContent('returnUrl=/app?page=settings&tab=workspaces');
  });
});
