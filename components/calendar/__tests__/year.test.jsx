import React from 'react';
import moment from 'moment';
import { fireEvent, within } from '@testing-library/dom';
import YearCalendar from 'choerodon-ui/lib/rc-components/calendar/YearCalendar';
import { render } from '../../../tests/helpers/test-utils';

it('selects the clicked year exactly once', () => {
  const onSelect = jest.fn();
  const { container } = render(<YearCalendar defaultValue={moment([2024, 0, 1])} onSelect={onSelect} />);
  expect(onSelect).not.toHaveBeenCalled();
  fireEvent.click(within(container).getByRole('gridcell', { name: '2027' }));
  expect(onSelect).toHaveBeenCalledTimes(1);
  const [selected] = onSelect.mock.calls[0];
  expect(moment.isMoment(selected)).toBe(true);
  expect(selected.year()).toBe(2027);
});
