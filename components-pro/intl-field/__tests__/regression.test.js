import React, { createRef } from 'react';
import { act, fireEvent, render, screen, waitFor } from '../../../tests/helpers/test-utils';
import IntlField from '..';
import IntlList from '../IntlList';
import DataSet from '../../data-set';
import ModalContainer from '../../modal-container/ModalContainer';
import localeContext from '../../locale-context';
import { getConfig } from '../../../components/configure';

describe('IntlField regressions', () => {
  let view;
  const ref = createRef();
  const mountField = element => {
    view = render(<><ModalContainer getContainer={false} />{element}</>);
  };
  let clock;

  const settle = async callback => {
    await act(async () => {
      await callback();
      await new Promise(resolve => setTimeout(resolve, 250));
    });
  };

  const button = selector => document.body.querySelector(`.c7n-pro-modal-footer ${selector}`);

  beforeEach(() => {
    jest.useRealTimers();
  });

  afterEach(async () => {
    if (clock) clock.mockRestore();
    clock = undefined;
    jest.useRealTimers();
    await act(async () => {
      if (view) view.unmount();
      await Promise.resolve();
      await Promise.resolve();
    });
    view = undefined;
  });

  it('uses the supplied tls key and puts the active language first', async () => {
    const lang = Object.keys(localeContext.supports).slice(-1)[0];
    const config = jest.fn(key => (key === 'tlsKey' ? 'translations' : getConfig(key)));
    mountField(<IntlList name="title" lang={lang} getConfig={config} />);
    expect(config).toHaveBeenCalledWith('tlsKey');
    expect(screen.getAllByRole('textbox')).toHaveLength(Object.keys(localeContext.supports).length);
    expect(screen.getAllByRole('textbox')[0]).toHaveAttribute('name', `translations.title.${lang}`);
    await waitFor(() => expect(screen.getAllByRole('textbox')[0]).toHaveFocus());
  });

  it('debounces suffix clicks against an advancing clock', async () => {
    jest.useFakeTimers();
    let now = Date.now();
    clock = jest.spyOn(Date, 'now').mockImplementation(() => now);
    mountField(<IntlField ref={ref} />);
    act(() => {
      fireEvent.click(view.container.querySelector('.c7n-pro-input-suffix'));
      now += 199;
      jest.advanceTimersByTime(199);
    });
    expect(ref.current.modal).toBeUndefined();
    act(() => {
      now += 1;
      jest.advanceTimersByTime(1);
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(ref.current.modal).toBeDefined();
    expect(document.body.querySelectorAll('.c7n-pro-modal')).toHaveLength(1);
    await act(async () => { await ref.current.modal.close(true); });
  });

  it('validates translations on OK and restores them on cancel after reopening', async () => {
    const lang = localeContext.locale.lang;
    const tlsKey = getConfig('tlsKey');
    const dataSet = new DataSet({
      data: [{ title: 'Original', [tlsKey]: { title: { [lang]: 'Original' } } }],
      fields: [
        { name: 'title', type: 'intl', required: true },
        { name: `${tlsKey}.title.${lang}`, type: 'string', required: true },
      ],
    });
    mountField(<IntlField ref={ref} dataSet={dataSet} name="title" />);
    await settle(() => ref.current.openModal());
    expect(button('.c7n-pro-btn-primary')).not.toBeNull();
    const field = dataSet.getField(`${tlsKey}.title.${lang}`);
    const validity = jest.spyOn(field, 'checkValidity').mockResolvedValue(false);
    await settle(() => button('.c7n-pro-btn-primary').click());
    expect(validity).toHaveBeenCalledWith(dataSet.current);
    expect(ref.current.modal).toBeDefined();
    validity.mockResolvedValue(true);
    await settle(() => dataSet.current.set(`${tlsKey}.title.${lang}`, 'Saved'));
    await settle(() => button('.c7n-pro-btn-primary').click());
    validity.mockRestore();
    expect(ref.current.modal).toBeUndefined();
    expect(dataSet.current.get('title')).toBe('Saved');
    await settle(() => ref.current.openModal());
    await settle(() => dataSet.current.set(`${tlsKey}.title.${lang}`, 'Discarded'));
    await settle(() => button('.c7n-pro-btn-default').click());
    expect(ref.current.modal).toBeUndefined();
    expect(dataSet.current.get('title')).toBe('Saved');
    expect(dataSet.current.get(`${tlsKey}.title.${lang}`)).toBe('Saved');
    expect(view.container.querySelector('input[name="title"]')).toHaveValue('Saved');
  });
});
