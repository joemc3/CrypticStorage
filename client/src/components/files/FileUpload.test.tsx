import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { FileUpload } from './FileUpload';

describe('FileUpload', () => {
  it('states the size once it is known', () => {
    render(<FileUpload onUpload={vi.fn()} maxSize={1024 ** 3} />);
    expect(screen.getByText(/Up to 20 files, 1 GB each\./)).toBeInTheDocument();
  });

  it('leaves the size out while it is unknown', () => {
    render(<FileUpload onUpload={vi.fn()} />);
    expect(screen.getByText(/Up to 20 files\./)).toBeInTheDocument();
    expect(screen.queryByText(/each/)).not.toBeInTheDocument();
  });

  it('says plainly why a file was refused', async () => {
    const onUpload = vi.fn();
    const { container } = render(<FileUpload onUpload={onUpload} maxSize={1000} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array(2048)], 'big.bin');
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(screen.getByText(/big\.bin is too large\. Files can be at most 1000 B\./)).toBeInTheDocument());
    expect(screen.queryByText(/larger than/)).not.toBeInTheDocument();
    expect(onUpload).not.toHaveBeenCalled();
  });
});
