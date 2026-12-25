import React from 'react';
import { fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import defaults from '../../configure/default';
import Avatar from '..';

describe('Avatar', () => {
  it('renders its text content', () => {
    render(<Avatar>TestString</Avatar>);

    expect(screen.getByText('TestString')).toBeInTheDocument();
  });

  it('shows fallback content when the image fails to load', () => {
    const offsetWidth = jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function getWidth() {
      return this.classList.contains('c7n-avatar-string') ? 48 : 32;
    });

    try {
      render(<Avatar src="/broken.png" alt="Profile">Fallback</Avatar>);

      fireEvent.error(screen.getByRole('img', { name: 'Profile' }));

      expect(screen.getByText('Fallback')).toHaveStyle({ transform: 'scale(0.5) translateX(-50%)' });
      expect(screen.queryByRole('img', { name: 'Profile' })).not.toBeInTheDocument();
    } finally {
      offsetWidth.mockRestore();
    }
  });

  it('keeps the image when onError handles the failure', () => {
    const onError = jest.fn(() => false);
    const nextSrc = 'https://example.com/avatar.png';
    const { rerender } = render(<Avatar src="/profile.png" alt="Profile" onError={onError} />);
    const image = screen.getByRole('img', { name: 'Profile' });
    expect(image).toHaveAttribute('src', '/profile.png');

    fireEvent.error(image);

    expect(onError).toHaveBeenCalled();
    expect(screen.getByRole('img', { name: 'Profile' })).toBe(image);

    rerender(<Avatar src={nextSrc} alt="Profile" onError={onError} />);
    expect(screen.getByRole('img', { name: 'Profile' })).toHaveAttribute('src', nextSrc);
  });

  it('uses the default prefixes for avatar shapes and the person icon', () => {
    const { container, rerender } = render(<Avatar icon="person" />);
    const avatarPrefix = `${defaults.prefixCls}-avatar`;

    expect(container.firstElementChild).toHaveClass(`${avatarPrefix}-circle`);
    expect(container.querySelector('i')).toHaveClass(`${defaults.iconfontPrefix}-person`);
    expect(container.innerHTML).not.toContain('undefined');

    rerender(<Avatar shape="square" icon="person" />);
    expect(container.firstElementChild).toHaveClass(`${avatarPrefix}-square`);
    expect(container.innerHTML).not.toContain('undefined');
  });
});
