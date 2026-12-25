import React, { createRef } from 'react';
import { act, fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import Anchor from '..';

const { Link } = Anchor;
const activeClass = 'c7n-anchor-link-title-active';

describe('Anchor', () => {
  it.each(['#API', 'http://www.example.com/#API', '##API'])('activates the clicked link for %s', href => {
    const onClick = jest.fn(event => event.preventDefault());
    render(<Anchor affix={false} onClick={onClick}><Link href={href} title="API" /></Anchor>);
    const link = screen.getByRole('link', { name: 'API' });
    expect(link).toHaveAttribute('href', href);
    expect(link).not.toHaveClass(activeClass);
    fireEvent.click(link);
    expect(link).toHaveClass(activeClass);
    expect(onClick).toHaveBeenCalledWith(expect.anything(), { href, title: 'API' });
  });

  it('activates a full fragment URL when its target scrolls into bounds', () => {
    const targetRef = createRef();
    const attachTarget = target => {
      targetRef.current = target;
      if (target) {
        target.getClientRects = () => [{ width: 100, height: 10 }];
        target.getBoundingClientRect = () => ({ width: 100, height: 10, top: 100 });
      }
    };
    render(
      <>
        <div ref={attachTarget} id="API">API contents</div>
        <Anchor affix={false}><Link href="http://www.example.com/#API" title="API" /></Anchor>
      </>,
    );
    const link = screen.getByRole('link', { name: 'API' });
    expect(link).not.toHaveClass(activeClass);
    targetRef.current.getBoundingClientRect = () => ({ width: 100, height: 10, top: 0 });
    act(() => fireEvent.scroll(window));
    expect(link).toHaveClass(activeClass);
  });
});
