import React, { createRef } from 'react';
import { act, fireEvent, render, screen, waitFor } from '../../../tests/helpers/test-utils';
import IntlField from '..';
import IntlList from '../IntlList';
import IntlFieldTest from './intlField';
import focusTest from '../../../tests/helpers/focusTest';
import mountTest from '../../../tests/helpers/mountTest';
import { open } from '../../modal-container/ModalContainer';
import DataSet from '../../data-set';
import ModalContainer from '../../modal-container/ModalContainer';
import { getConfig } from '../../../components/configure';
import localeContext from '../../locale-context';

mountTest(() => <IntlList getConfig={getConfig} lang={localeContext.locale.lang} />);
mountTest(IntlField);
focusTest(IntlField);

describe('IntlField', () => {
  const field = element => render(<><ModalContainer getContainer={false} />{element}</>);
  const suffix = container => container.querySelector('.c7n-pro-input-suffix');
  const modal = () => document.querySelector('.c7n-pro-modal');
  const openTranslations = async container => {
    fireEvent.click(suffix(container));
    await waitFor(() => expect(modal()).toBeVisible());
  };

  it('renders an empty editor and exposes focus on the field wrapper', () => {
    const { container } = field(<IntlField />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveValue('');
    expect(suffix(container)).toBeVisible();
    expect(container.querySelector('.c7n-pro-input-focused')).not.toBeInTheDocument();
    act(() => input.focus());
    expect(input).toHaveFocus();
    expect(container.querySelector('.c7n-pro-input-focused')).toBeInTheDocument();
  });

  it('opens the read-only translations without a confirmation button', async () => {
    const ref = createRef();
    const { container, rerender } = field(<IntlField />);
    expect(screen.getByRole('textbox')).not.toHaveAttribute('readonly');
    rerender(<><ModalContainer getContainer={false} /><IntlField ref={ref} readOnly /></>);
    expect(screen.getByRole('textbox')).toHaveAttribute('readonly');
    await openTranslations(container);
    const editors = modal().querySelectorAll('input[type="text"]');
    expect(editors.length).toBeGreaterThan(0);
    editors.forEach(editor => expect(editor).toHaveAttribute('readonly'));
    expect(modal().querySelector('.c7n-pro-btn-primary')).not.toBeInTheDocument();
    await act(async () => { await ref.current.modal.close(true); });
  });

  it('calls onOk once when confirming an imperative modal', async () => {
    const onCancel = jest.fn();
    const onOk = jest.fn();
    field(null);
    await act(async () => { open({ onCancel, onOk }); });
    fireEvent.click(modal().querySelector('.c7n-pro-btn-primary'));
    await waitFor(() => expect(onOk).toHaveBeenCalledTimes(1));
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('displays the DataSet value and submits the configured field names', () => {
    field(<IntlFieldTest />);
    expect(screen.getByRole('textbox')).toHaveValue('吴');
    expect(screen.getByRole('textbox')).toHaveAttribute('name', 'first-name');
    const dataSet = new DataSet({ lang: 'en_GB', data: [{}], fields: [{ name: 'first', type: 'intl', required: true }] });
    const next = render(<IntlField dataSet={dataSet} name="first" />);
    expect(next.container.querySelector('input')).toHaveAttribute('name', 'first');
  });

  it('confirms and cancels translations on successive opens', async () => {
    const ref = createRef();
    const onOk = jest.fn();
    const onCancel = jest.fn();
    const { container } = field(<IntlField ref={ref} modalProps={{ onOk, onCancel }} />);
    await openTranslations(container);
    fireEvent.click(modal().querySelector('.c7n-pro-btn-primary'));
    await waitFor(() => expect(ref.current.modal).toBeUndefined());
    expect(onOk).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    await waitFor(() => expect(modal()).not.toBeInTheDocument());
    await openTranslations(container);
    fireEvent.click(modal().querySelector('.c7n-pro-btn-default'));
    await waitFor(() => expect(ref.current.modal).toBeUndefined());
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('opens translations on ArrowDown and removes the modal when unmounted', async () => {
    const { rerender } = field(<IntlField />);
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'ArrowDown', keyCode: 40 });
    await waitFor(() => expect(modal()).toBeVisible());
    rerender(<><ModalContainer getContainer={false} /></>);
    await waitFor(() => expect(modal()).not.toBeInTheDocument());
  });
});
