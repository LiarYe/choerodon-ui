import React from 'react';
import moment from 'moment';
import MockDate from 'mockdate';
import { render, screen } from '../../../tests/helpers/test-utils';
import DatePicker from '..';
import { selectDate, openPanel, clearInput, nextYear, nextMonth, hasSelected } from './utils';
import focusTest from '../../../tests/helpers/focusTest';

describe('DatePicker', () => {
  focusTest(DatePicker);

  beforeEach(() => {
    MockDate.set(moment('2016-11-22'));
  });

  afterEach(() => {
    MockDate.reset();
  });

  it('prop locale should works', () => {
    const locale = {
      lang: {
        placeholder: 'Избери дата',
        rangePlaceholder: ['Начална дата', 'Крайна дата'],
        today: 'Днес',
        now: 'Сега',
        backToToday: 'Към днес',
        ok: 'Добре',
        clear: 'Изчистване',
        month: 'Месец',
        year: 'Година',
        timeSelect: 'Избор на час',
        dateSelect: 'Избор на дата',
        monthSelect: 'Избор на месец',
        yearSelect: 'Избор на година',
        decadeSelect: 'Десетилетие',
        previousMonth: 'Предишен месец (PageUp)',
        nextMonth: 'Следващ месец (PageDown)',
        previousYear: 'Последна година (Control + left)',
        nextYear: 'Следваща година (Control + right)',
        previousDecade: 'Предишно десетилетие',
        nextDecade: 'Следващо десетилетие',
        previousCentury: 'Последен век',
        nextCentury: 'Следващ век',
        yearFormat: 'YYYY',
        dateFormat: 'D M YYYY',
        dayFormat: 'D',
        dateTimeFormat: 'D M YYYY HH:mm:ss',
        monthBeforeYear: true,
      },
      timePickerLocale: {
        placeholder: 'Избор на час',
      },
    };
    const birthday = moment('2000-01-01', 'YYYY-MM-DD');
    render(<DatePicker open locale={locale} value={birthday} />);
    expect(screen.getByTitle(locale.lang.nextMonth)).toBeVisible();
    expect(screen.getByText(locale.lang.today)).toBeVisible();
  });

  it('control value after panel closed', () => {
    class Test extends React.Component {
      state = {
        cleared: false,
        value: moment(),
      };

      onChange = value => {
        let { cleared } = this.state;

        if (cleared) {
          value = moment(moment(value).format('YYYY-MM-DD 12:12:12'));
          cleared = false;
        }

        if (!value) {
          cleared = true;
        }

        this.setState({ value, cleared });
      };

      render() {
        const { value } = this.state;
        return (
          <DatePicker
            showTime
            value={value}
            format="YYYY-MM-DD HH:mm:ss"
            onChange={this.onChange}
          />
        );
      }
    }

    const { container } = render(<Test />);
    // clear input
    clearInput(container);
    openPanel(container);
    selectDate(moment('2016-11-13'));
    expect(document.querySelector('.c7n-calendar-input').value).toBe('2016-11-13 12:12:12');
    selectDate(moment('2016-11-14'));
    expect(document.querySelector('.c7n-calendar-input').value).toBe('2016-11-14 12:12:12');
  });

  it('triggers onChange only when date was selected', () => {
    const handleChange = jest.fn();
    const { container } = render(<DatePicker onChange={handleChange} />);
    openPanel(container);
    nextYear();
    expect(handleChange).not.toHaveBeenCalled();
    nextMonth();
    expect(handleChange).not.toHaveBeenCalled();
    selectDate(moment('2017-12-22'));
    expect(handleChange).toHaveBeenCalled();
  });

  it('clear input', () => {
    const { container } = render(<DatePicker open />);
    selectDate(moment('2016-11-23'));
    clearInput(container);
    expect(container.querySelector('.c7n-calendar-picker-input')).toHaveValue('');
    expect(hasSelected(moment('2016-11-22'))).toBe(true);
  });
});
