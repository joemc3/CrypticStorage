import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TestNotice } from './TestNotice';

describe('TestNotice', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('shows nothing by default', () => {
    const { container } = render(<TestNotice />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows nothing when the setting is empty, as an unset build argument leaves it', () => {
    vi.stubEnv('VITE_TEST_NOTICE', '');
    const { container } = render(<TestNotice />);
    expect(container).toBeEmptyDOMElement();
  });

  it('says it is a test, not for real secrets, and that data may be wiped', () => {
    vi.stubEnv('VITE_TEST_NOTICE', 'true');
    render(<TestNotice />);
    expect(screen.getByRole('note', { name: 'Test copy' })).toHaveTextContent('Test copy: no real secrets. Data may be wiped.');
  });
});
