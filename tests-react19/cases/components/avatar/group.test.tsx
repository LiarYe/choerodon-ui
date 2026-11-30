import { Fragment } from 'react';
import Avatar from '../../../../components/avatar';
import { render } from '../../../shared/render';

test.each([[1, [], '+2'], [2, ['A', 'B'], '+1']] as const)(
  'counts null and the entire fragment as one slot each (maxCount=%i)', (maxCount, visible, count) => {
    const { container } = render(
      <Avatar.Group maxCount={maxCount}>
        {null}
        <Fragment><Avatar src="/a.png" alt="A" /><Avatar src="/b.png" alt="B" /></Fragment>
        <Avatar src="/c.png" alt="C" />
      </Avatar.Group>,
    );
    const group = container.querySelector('.c7n-avatar-group')!;
    const mask = group.querySelector('.c7n-avatar-group-popover-mask')!;
    const outside = Array.from(group.querySelectorAll('.c7n-avatar')).filter(node => !mask.contains(node));
    expect(outside.map(node => node.querySelector('img')?.alt)).toEqual(visible);
    expect(mask.querySelector('.c7n-avatar-group-popover-number')?.textContent).toBe(count);
  },
);
