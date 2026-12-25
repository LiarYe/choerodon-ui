import { createRef, PureComponent, useLayoutEffect } from 'react';
import moment from 'moment';
import LocaleProvider from 'choerodon-ui/lib/locale-provider';
import type { Locale } from 'choerodon-ui/lib/locale-provider';
import LocaleReceiver from 'choerodon-ui/lib/locale-provider/LocaleReceiver';
import defaultLocale from 'choerodon-ui/lib/locale-provider/default';
import enGB from 'choerodon-ui/lib/locale-provider/en_GB';
import enUS from 'choerodon-ui/lib/locale-provider/en_US';
import jaJP from 'choerodon-ui/lib/locale-provider/ja_JP';
import zhCN from 'choerodon-ui/lib/locale-provider/zh_CN';
import zhTW from 'choerodon-ui/lib/locale-provider/zh_TW';
import { changeRuntimeLocale, getRuntimeLocale, getRuntimeLocaleDefaults } from 'choerodon-ui/lib/locale-provider/utils';
import Calendar from 'choerodon-ui/lib/calendar';
import DatePicker from 'choerodon-ui/lib/date-picker';
import wrapPicker from 'choerodon-ui/lib/date-picker/wrapPicker';
import TimePicker from 'choerodon-ui/lib/time-picker';
import Modal from 'choerodon-ui/lib/modal';
import PerformanceTable from 'choerodon-ui/pro/lib/performance-table';
import { act, render, screen } from '../../../tests/helpers/test-utils';

const getImageCrop = () => getRuntimeLocaleDefaults().imageCrop!;

function ImageCropText({ id }: { id: string }) {
  return (
    <LocaleReceiver componentName="imageCrop" defaultLocale={getImageCrop}>
      {(locale: ReturnType<typeof getImageCrop>, code) => (
        <div data-testid={id}>{`${code}:${locale.editImage}:${locale.displayInActualSize}`}</div>
      )}
    </LocaleReceiver>
  );
}

class PickerProbe extends PureComponent<{ locale: { lang: { placeholder: string; today: string } } }> {
  render() {
    const { locale } = this.props;
    return <div data-testid="picker">{`${locale.lang.placeholder}:${locale.lang.today}`}</div>;
  }
}

const Picker = wrapPicker(PickerProbe);

const text = (id: string) => screen.getByTestId(id).textContent;

afterEach(() => {
  act(() => changeRuntimeLocale());
});
test('updates mounted standalone components without rerendering their owner and supports reset', () => {
  const { container } = render(
    <>
      <TimePicker />
      <Calendar fullscreen={false} headerRender={({ value }) => <div data-testid="calendar">{value.locale()}</div>} />
      <Picker locale={{ lang: { placeholder: 'Choose on this picker' } }} />
      <PerformanceTable data={[]} columns={[{ dataIndex: 'name', title: 'Name', width: 100 }]} renderEmpty={message => message} />
    </>,
  );
  const input = container.querySelector('input');
  expect(input?.placeholder).toBe(defaultLocale.TimePicker.placeholder);
  expect(screen.getByText(defaultLocale.PerformanceTable.emptyMessage)).not.toBeNull();

  act(() => changeRuntimeLocale(zhCN));

  expect(container.querySelector('input')).toBe(input);
  expect(input?.placeholder).toBe(zhCN.TimePicker.placeholder);
  expect(text('calendar')).toBe('zh-cn');
  expect(text('picker')).toBe(`Choose on this picker:${zhCN.DatePicker.lang.today}`);
  expect(screen.getByText(zhCN.PerformanceTable.emptyMessage)).not.toBeNull();

  act(() => changeRuntimeLocale());

  expect(input?.placeholder).toBe(defaultLocale.TimePicker.placeholder);
  expect(text('calendar')).toBe('en');
  expect(screen.getByText(defaultLocale.PerformanceTable.emptyMessage)).not.toBeNull();
});

test('Chinese, English and Japanese locale packs define every image-crop translation', () => {
  const fields = Object.keys(defaultLocale.imageCrop);
  expect(fields).toHaveLength(18);
  [zhCN, zhTW, enUS, enGB, jaJP].forEach(({ imageCrop }) => {
    expect(Object.keys(imageCrop).sort()).toEqual([...fields].sort());
    Object.values(imageCrop).forEach(value => expect(value).toMatch(/\S/));
  });
});

test('keeps caller-owned Moment locale and restores it after a runtime override', () => {
  const value = moment('2026-12-22').locale('zh-cn');
  const { container } = render(
    <>
      <Calendar value={value} headerRender={({ value: current }) => <div data-testid="calendar">{current.locale()}</div>} />
      <DatePicker value={value} format="MMMM" />
    </>,
  );
  const input = container.querySelector('input');
  expect(text('calendar')).toBe('zh-cn');
  expect(input?.value).toBe('十二月');
  act(() => changeRuntimeLocale({ locale: 'en' }));
  expect(text('calendar')).toBe('en');
  expect(input?.value).toBe('December');
  expect(value.locale()).toBe('zh-cn');
  act(() => changeRuntimeLocale());
  expect(text('calendar')).toBe('zh-cn');
  expect(input?.value).toBe('十二月');
});

test('refreshes the mounted Modal OK button and honors explicit locale overrides', () => {
  render(
    <>
      <Modal visible transitionName="" maskTransitionName="" />
      <LocaleProvider locale={{ locale: 'en', Modal: { ...defaultLocale.Modal, okText: 'Provider OK' } }}>
        <Modal visible transitionName="" maskTransitionName="" />
      </LocaleProvider>
    </>,
  );
  const button = screen.getAllByRole('button').find(node => node.textContent === defaultLocale.Modal.okText);
  expect(button).toBeDefined();
  act(() => changeRuntimeLocale({ locale: 'en', Modal: { ...defaultLocale.Modal, okText: 'Runtime OK' } }));
  expect(screen.getByRole('button', { name: 'Runtime OK' })).toBe(button);
  expect(screen.getByRole('button', { name: 'Provider OK' })).not.toBeNull();
});

test('preserves the LocaleReceiver class ref and stops updates after unmount', () => {
  const ref = createRef<LocaleReceiver>();
  const child = jest.fn(() => null);
  const { unmount } = render(<LocaleReceiver ref={ref} componentName="imageCrop" defaultLocale={getImageCrop}>{child}</LocaleReceiver>);
  expect(ref.current).toBeInstanceOf(LocaleReceiver);
  expect(ref.current?.getLocale()).toEqual(defaultLocale.imageCrop);
  act(() => changeRuntimeLocale(jaJP));
  expect(ref.current?.getLocaleCode()).toBe('ja');
  expect(child).toHaveBeenLastCalledWith({ ...defaultLocale.imageCrop, ...jaJP.imageCrop }, 'ja');
  unmount();
  const calls = child.mock.calls.length;
  act(() => changeRuntimeLocale(zhCN));
  expect(child).toHaveBeenCalledTimes(calls);
});

test('scopes explicit Provider values and keeps standalone fallback through Provider rerenders and unmounts', () => {
  const first: Locale = { ...zhCN, imageCrop: { ...zhCN.imageCrop, editImage: 'First provider' } };
  const second: Locale = { ...jaJP, imageCrop: { ...jaJP.imageCrop, displayInActualSize: 'Second provider' } };
  const app = (showFirst: boolean, child = '') => (
    <>
      <ImageCropText id="standalone" />
      {showFirst && <LocaleProvider locale={first}><ImageCropText id="first" />{child}</LocaleProvider>}
      <LocaleProvider locale={second}><ImageCropText id="second" /></LocaleProvider>
    </>
  );
  const { rerender } = render(app(true));
  const firstText = `zh-cn:First provider:${zhCN.imageCrop.displayInActualSize}`;
  const secondText = `ja:${jaJP.imageCrop.editImage}:Second provider`;
  expect(text('first')).toBe(firstText);
  expect(text('second')).toBe(secondText);
  act(() => changeRuntimeLocale({
    locale: 'en',
    imageCrop: { ...defaultLocale.imageCrop, editImage: 'Runtime name', displayInActualSize: 'Runtime size' },
  }));
  rerender(app(true, 'unrelated'));
  expect(text('standalone')).toBe('en:Runtime name:Runtime size');
  expect(text('first')).toBe(firstText);
  expect(text('second')).toBe(secondText);
  rerender(app(false));
  expect(text('standalone')).toBe('en:Runtime name:Runtime size');
  expect(text('second')).toBe(secondText);
});

test('switches complete locale packs without retaining fields from the previous language', () => {
  const app = (locale: Locale) => (
    <LocaleProvider locale={locale}>
      <ImageCropText id="localized" />
    </LocaleProvider>
  );
  const { rerender } = render(app(zhCN));
  expect(text('localized')).toBe(`zh-cn:${zhCN.imageCrop.editImage}:${zhCN.imageCrop.displayInActualSize}`);
  expect(getRuntimeLocale().imageCrop?.editImage).toBe(zhCN.imageCrop.editImage);
  expect(moment.locale()).toBe('zh-cn');

  rerender(app(jaJP));
  const expected = `ja:${jaJP.imageCrop.editImage}:${jaJP.imageCrop.displayInActualSize}`;
  expect(text('localized')).toBe(expected);
  expect(getRuntimeLocale().imageCrop?.editImage).toBe(jaJP.imageCrop.editImage);
  expect(moment.locale()).toBe('ja');

  act(() => changeRuntimeLocale(zhCN));
  act(() => changeRuntimeLocale(jaJP));
  expect(text('localized')).toBe(expected);
  expect(getRuntimeLocale().imageCrop?.editImage).toBe(jaJP.imageCrop.editImage);
  expect(getRuntimeLocale().PerformanceTable).toEqual(jaJP.PerformanceTable);
});

test('keeps nested Provider context local while publishing the global fallback after commit', () => {
  const initial = jest.fn();
  function Child() {
    useLayoutEffect(() => { initial(getRuntimeLocale().locale); }, []);
    return <ImageCropText id="nested" />;
  }
  const app = (showOuter: boolean, showSibling: boolean) => (
    <>
      {showOuter && (
        <LocaleProvider locale={zhCN}>
          <ImageCropText id="outer" />
          <LocaleProvider locale={jaJP}><Child /></LocaleProvider>
        </LocaleProvider>
      )}
      {showSibling && <LocaleProvider locale={jaJP}><ImageCropText id="sibling" /></LocaleProvider>}
    </>
  );
  const { rerender } = render(app(true, true));
  expect(initial).toHaveBeenCalledWith('en');
  expect(text('outer')).toBe(`zh-cn:${zhCN.imageCrop.editImage}:${zhCN.imageCrop.displayInActualSize}`);
  expect(text('nested')).toBe(`ja:${jaJP.imageCrop.editImage}:${jaJP.imageCrop.displayInActualSize}`);
  expect(getRuntimeLocale().locale).toBe('ja');
  expect(moment.locale()).toBe('ja');
  rerender(app(true, false));
  expect(getRuntimeLocale().locale).toBe('zh-cn');
  expect(moment.locale()).toBe('zh-cn');
  rerender(app(false, false));
  expect(getRuntimeLocale().locale).toBe('en');
  expect(moment.locale()).toBe('en');
});
