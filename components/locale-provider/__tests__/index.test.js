/* eslint-disable react/no-multi-comp */
import React from 'react';
import moment from 'moment';
import MockDate from 'mockdate';
import { act, render, screen, within } from '../../../tests/helpers/test-utils';
import {
  LocaleProvider,
  Pagination,
  DatePicker,
  TimePicker,
  Calendar,
  Popconfirm,
  Table,
  Modal,
  Select,
  Transfer,
} from '../..';
import enGB from '../en_GB';
import frFR from '../fr_FR';
import nlBE from '../nl_BE';
import itIT from '../it_IT';
import enUS from '../en_US';
import ptBR from '../pt_BR';
import ptPT from '../pt_PT';
import ruRU from '../ru_RU';
import esES from '../es_ES';
import svSE from '../sv_SE';
import frBE from '../fr_BE';
import deDE from '../de_DE';
import nlNL from '../nl_NL';
import caES from '../ca_ES';
import csCZ from '../cs_CZ';
import koKR from '../ko_KR';
import etEE from '../et_EE';
import skSK from '../sk_SK';
import jaJP from '../ja_JP';
import trTR from '../tr_TR';
import zhTW from '../zh_TW';
import fiFI from '../fi_FI';
import plPL from '../pl_PL';
import bgBG from '../bg_BG';
import viVN from '../vi_VN';
import thTH from '../th_TH';
import faIR from '../fa_IR';
import elGR from '../el_GR';
import nbNO from '../nb_NO';
import srRS from '../sr_RS';
import slSI from '../sl_SI';
import isIS from '../is_IS';
import arEG from '../ar_EG';
import ukUA from '../uk_UA';
import zhCN from '../zh_CN';
import kuIQ from '../ku_IQ';
import defaultLocale from '../default';

const locales = [enUS, ptBR, ptPT, ruRU, esES, svSE, frBE, deDE, nlNL, caES, csCZ, koKR, etEE, skSK, jaJP, trTR, zhTW, fiFI, plPL, bgBG, enGB, frFR, nlBE, itIT, viVN, thTH, faIR, elGR, nbNO, srRS, slSI, isIS, arEG, ukUA, zhCN, kuIQ];

const App = () => (
  <div>
    <Pagination defaultCurrent={1} total={50} showSizeChanger />
    <Select open showSearch />
    <DatePicker open />
    <TimePicker open defaultOpenValue={moment()} />
    <DatePicker.RangePicker open />
    <Popconfirm title="Question?" visible><button type="button">Click to confirm</button></Popconfirm>
    <Transfer dataSource={[]} showSearch targetKeys={[]} render={item => item.title} />
    <Calendar fullscreen={false} value={moment()} />
    <Table dataSource={[]} columns={[{ title: 'Name', dataIndex: 'name' }]} />
    <Modal title="Locale Modal" visible transitionName="" maskTransitionName="" />
  </div>
);

const normalized = text => text.replace(/\s/g, '');
const buttonLabels = node => within(node).getAllByRole('button').map(button => normalized(button.textContent));

describe('Locale Provider', () => {
  beforeAll(() => MockDate.set(moment('2017-09-18T03:30:07.795')));
  afterAll(() => MockDate.reset());

  locales.forEach(locale => {
    it(`renders locale ${locale.locale}`, () => {
      const { container } = render(<LocaleProvider locale={locale}><App /></LocaleProvider>);
      const modal = screen.getByRole('dialog', { name: 'Locale Modal' });
      expect(buttonLabels(modal)).toEqual(expect.arrayContaining([
        normalized(locale.Modal.cancelText), normalized(locale.Modal.okText),
      ]));
      expect(container.querySelector('.c7n-table-placeholder')).toHaveTextContent(locale.Table.emptyText);
      const fields = within(container);
      const datePicker = container.querySelector('input.c7n-calendar-picker-input');
      expect(datePicker).toBeVisible();
      expect(datePicker).toHaveAttribute('placeholder', locale.DatePicker.lang.placeholder);
      locale.DatePicker.lang.rangePlaceholder.forEach(text => expect(fields.getByPlaceholderText(text)).toBeVisible());
      const timePicker = container.querySelector('input.c7n-time-picker-input');
      expect(timePicker).toBeVisible();
      expect(timePicker).toHaveAttribute('placeholder', locale.TimePicker.placeholder);
      expect(fields.getAllByPlaceholderText(locale.Transfer?.searchPlaceholder || defaultLocale.Transfer.searchPlaceholder)).toHaveLength(2);
      const paginationLabel = locale.Pagination.label_items_per_page || defaultLocale.Pagination.label_items_per_page;
      expect(container.querySelector('.c7n-pagination-options-label')).toHaveTextContent(paginationLabel);
    });
  });

  it('updates Moment when the provider locale changes or resets', () => {
    const view = render(<LocaleProvider locale={zhCN}><DatePicker open /></LocaleProvider>);
    expect(moment.locale()).toBe('zh-cn');
    view.rerender(<LocaleProvider locale={frFR}><DatePicker open /></LocaleProvider>);
    expect(moment.locale()).toBe('fr');
    view.rerender(<LocaleProvider locale={null}><DatePicker open /></LocaleProvider>);
    expect(moment.locale()).toBe(defaultLocale.locale);
  });

  it.each([zhCN, frFR])('applies $locale to Modal.confirm', async locale => {
    render(<LocaleProvider locale={locale} />);
    jest.useFakeTimers();
    let handle;
    try {
      await act(async () => { handle = Modal.confirm({ title: 'Confirm provider locale' }); });
      const dialog = screen.getByText('Confirm provider locale').closest('.c7n-confirm');
      expect(buttonLabels(dialog)).toEqual(expect.arrayContaining([
        normalized(locale.Modal.cancelText), normalized(locale.Modal.okText),
      ]));
    } finally {
      try {
        if (handle) await act(async () => { handle.destroy(); });
        await act(async () => { jest.runAllTimers(); });
      } finally {
        jest.useRealTimers();
      }
    }
  });
});
