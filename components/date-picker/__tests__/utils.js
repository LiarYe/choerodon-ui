import { fireEvent, within } from '../../../tests/helpers/test-utils';

export function selectDate(date, index) {
  const calendar = index === undefined
    ? document.body
    : document.querySelectorAll('.c7n-calendar-range-part')[index];
  const cell = within(calendar).getAllByTitle(date.format('LL')).find(node => node.getAttribute('role') === 'gridcell');
  fireEvent.click(cell);
}

export function hasSelected(date) {
  const cells = within(document.body).getAllByTitle(date.format('LL'));
  return cells.some(cell => cell.matches('[role="gridcell"].c7n-calendar-selected-day'));
}

export function openPanel(container) {
  fireEvent.click(container.querySelector('.c7n-calendar-picker-input'));
}

export function clearInput(container) {
  fireEvent.click(container.querySelector('.c7n-calendar-picker-clear'));
}

export function nextYear() {
  fireEvent.click(document.querySelector('.c7n-calendar-next-year-btn'));
}

export function nextMonth() {
  fireEvent.click(document.querySelector('.c7n-calendar-next-month-btn'));
}
