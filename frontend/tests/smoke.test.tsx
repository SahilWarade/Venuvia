import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../src/App';

describe('Frontend application shell', () => {
  it('renders Venuvia branding and landing headline', () => {
    render(<App />);
    expect(screen.getAllByText('Venuvia').length).toBeGreaterThan(0);
    expect(
      screen.getByRole('heading', { name: /life is better live\./i })
    ).toBeInTheDocument();
  });
});
