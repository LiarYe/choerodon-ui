import React from 'react';
import { act, fireEvent, render } from '../../../tests/helpers/test-utils';
import Tag from '..';

describe('Tag', () => {
  beforeAll(() => {
    jest.useFakeTimers();
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  it('should be closable', () => {
    const onClose = jest.fn();
    const { container } = render(<Tag closable onClose={onClose}>Tag</Tag>);
    expect(container.querySelector('.icon-close')).toBeInTheDocument();
    expect(container.querySelector('.c7n-tag')).toBeVisible();
    fireEvent.click(container.querySelector('.icon-close'));
    expect(onClose).toHaveBeenCalled();
    act(() => jest.runAllTimers());
    expect(container.querySelector('.c7n-tag')).not.toBeVisible();
  });

  it('should not be closed when prevent default', () => {
    const onClose = e => {
      e.preventDefault();
    };
    const { container } = render(<Tag closable onClose={onClose}>Tag</Tag>);
    expect(container.querySelector('.icon-close')).toBeInTheDocument();
    expect(container.querySelector('.c7n-tag')).toBeVisible();
    fireEvent.click(container.querySelector('.icon-close'));
    act(() => jest.runAllTimers());
    expect(container.querySelector('.c7n-tag')).toBeVisible();
  });
});
