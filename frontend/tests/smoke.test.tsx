import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../src/App';

describe('Frontend setup smoke test', () => {
  it('renders Venuvia brand title and tagline', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Venuvia' })).toBeInTheDocument();
    expect(screen.getByText('Where Experiences Begin.')).toBeInTheDocument();
  });
});
