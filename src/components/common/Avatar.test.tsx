import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Avatar } from './Avatar';

it.each(['https://example.com/photo.jpg', 'data:image/svg+xml;base64,AAAA'])(
  'never renders %s as an image',
  (url) => {
    render(<Avatar avatarUrl={url} name="Ada Lovelace" />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  }
);
