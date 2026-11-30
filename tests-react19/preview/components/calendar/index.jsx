import React, { useState } from 'react';
import moment from 'moment';
import YearCalendar from '../../../../components/rc-components/calendar/YearCalendar';

export const title = 'Calendar 年份选择';

export default function CalendarDemo() {
  const [value, setValue] = useState(() => moment([2024, 0, 1]));
  const [count, setCount] = useState(0);
  return (
    <section>
      <h2>{title}</h2>
      <YearCalendar value={value} onSelect={selected => {
        setValue(selected);
        setCount(previous => previous + 1);
      }} />
      <output>已选年份：{value.year()}；回调次数：{count}</output>
    </section>
  );
}
