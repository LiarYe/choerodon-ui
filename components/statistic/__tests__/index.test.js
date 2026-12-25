import React from 'react';
import moment from 'moment';
import { act, fireEvent, render } from '../../../tests/helpers/test-utils';
import Statistic from '..';
import { formatTimeStr } from '../utils';
import mountTest from '../../../tests/helpers/mountTest';

describe('Statistic', () => {
  mountTest(Statistic);
  mountTest(Statistic.Countdown);

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(2018, 10, 28));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('`-` is not a number', () => {
    const { getByText } = render(<Statistic value="-" />);
    expect(getByText('-')).toBeVisible();
  });

  it('customize formatter', () => {
    const formatter = jest.fn(() => 93);
    const { getByText } = render(<Statistic value={1128} formatter={formatter} />);
    expect(formatter).toHaveBeenCalledWith(1128);
    expect(getByText('93')).toBeVisible();
  });

  it('groupSeparator', () => {
    const { getByText } = render(<Statistic value={1128} groupSeparator="__TEST__" />);
    expect(getByText('1__TEST__128')).toBeVisible();
  });

  it('not a number', () => {
    const { getByText } = render(<Statistic value="bamboo" />);
    expect(getByText('bamboo')).toBeVisible();
  });

  it('support negetive number', () => {
    const { container } = render(
      <Statistic title="Account Balance (CNY)" value={-112893.12345} precision={2} />,
    );
    expect(container.querySelector('.c7n-statistic-content-value')).toHaveTextContent('-112,893.12');
    expect(container.firstChild).toMatchSnapshot();
  });

  describe('Countdown', () => {
    it('render correctly', () => {
      const now = moment().add(2, 'd').add(11, 'h').add(28, 'm').add(9, 's').add(3, 'ms');

      [
        ['H:m:s', '59:28:9'],
        ['HH:mm:ss', '59:28:09'],
        ['HH:mm:ss:SSS', '59:28:09:003'],
        ['DD-HH:mm:ss', '02-11:28:09'],
      ].forEach(([format, value]) => {
        const { getByText, unmount } = render(<Statistic.Countdown format={format} value={now} />);
        expect(getByText(value)).toBeVisible();
        unmount();
      });
    });

    it('does not finish before the deadline', () => {
      const now = Date.now() + 1000;
      const onFinish = jest.fn();
      render(<Statistic.Countdown value={now} onFinish={onFinish} />);
      act(() => jest.advanceTimersByTime(100));
      expect(onFinish).not.toHaveBeenCalled();
    });

    it('responses hover events', () => {
      const onMouseEnter = jest.fn();
      const onMouseLeave = jest.fn();
      const { container } = render(<Statistic onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} />);
      fireEvent.mouseEnter(container.firstChild);
      expect(onMouseEnter).toHaveBeenCalled();
      fireEvent.mouseLeave(container.firstChild);
      expect(onMouseLeave).toHaveBeenCalled();
    });

    it('responses hover events for Countdown', () => {
      const onMouseEnter = jest.fn();
      const onMouseLeave = jest.fn();
      const { container } = render(<Statistic.Countdown onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} />);
      fireEvent.mouseEnter(container.firstChild);
      expect(onMouseEnter).toHaveBeenCalled();
      fireEvent.mouseLeave(container.firstChild);
      expect(onMouseLeave).toHaveBeenCalled();
    });

    describe('time finished', () => {
      it('not call if time already passed', () => {
        const now = Date.now() - 1000;
        const onFinish = jest.fn();
        render(<Statistic.Countdown value={now} onFinish={onFinish} />);
        act(() => jest.advanceTimersByTime(100));
        expect(onFinish).not.toHaveBeenCalled();
      });

      it('calls onFinish once after the deadline', () => {
        const now = Date.now() + 10;
        const onFinish = jest.fn();
        render(<Statistic.Countdown value={now} onFinish={onFinish} />);
        act(() => jest.advanceTimersByTime(100));
        expect(onFinish).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('utils', () => {
    it('format should support escape', () => {
      expect(formatTimeStr(1000 * 60 * 60 * 24, 'D [Day]')).toBe('1 Day');
    });
  });
});
