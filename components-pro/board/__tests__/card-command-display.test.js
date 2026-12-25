import React from 'react';
import { observable, runInAction } from 'mobx';
import { act, fireEvent, render, screen, within } from '../../../tests/helpers/test-utils';
import CardCommand from '../CardCommand';
import DataSet from '../../data-set';
import { ViewMode } from '../enum';

const deferred = () => {
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  return { promise, resolve };
};

describe('CardCommand display lifecycle', () => {
  let view;
  let currentProps;
  const mountCommand = async props => {
    const dataSet = new DataSet({ data: [{ name: 'first' }, { name: 'second' }] });
    currentProps = { prefixCls: 'card', buttonDisplay: 'limit', dataSet, record: dataSet.get(0), ...props };
    await act(async () => { view = render(<CardCommand {...currentProps} />); });
    return dataSet;
  };
  const update = async props => {
    currentProps = { ...currentProps, ...props };
    await act(async () => { view.rerender(<CardCommand {...currentProps} />); });
  };
  const buttons = (selector = 'button') => Array.from(view.container.querySelectorAll(selector));
  const names = () => buttons('button.card-command').map(button => button.textContent);
  const openMenu = async () => {
    const icon = view.container.querySelector('.icon-more_horiz');
    fireEvent.mouseEnter(icon.closest('button'));
    return screen.findByRole('menu');
  };

  it('updates visible commands after observable record and render props change', async () => {
    const command = ({ record }) => [{ children: record.get('name') }];
    const dataSet = await mountCommand({ command });
    expect(view.container.textContent).toContain('first');
    await act(async () => { runInAction(() => dataSet.get(0).set('name', 'edited')); });
    expect(view.container.textContent).toContain('edited');
    await update({ record: dataSet.get(1), prefixCls: 'updated' });
    expect(view.container.textContent).toContain('second');
    expect(buttons('button.updated-command')).toHaveLength(1);
    await update({ command: undefined });
    expect(buttons()).toHaveLength(0);
  });

  it.each(['limit', 'more'])('handles missing and async undefined commands in %s mode', async buttonDisplay => {
    await mountCommand({ buttonDisplay });
    expect(buttons()).toHaveLength(0);
    const pending = deferred();
    await update({ renderCommand: () => pending.promise });
    expect(buttons()).toHaveLength(0);
    await act(async () => { pending.resolve(undefined); });
    expect(buttons()).toHaveLength(0);
    await update({ renderCommand: () => [{ children: 'restored' }] });
    expect(buttons().length).toBeGreaterThan(0);
    await update({ renderCommand: () => undefined });
    expect(buttons()).toHaveLength(0);
  });

  it('renders the latest viewMode result rather than only recomputing it', async () => {
    const renderCommand = ({ viewMode }) => [{ children: viewMode }];
    await mountCommand({ command: [], renderCommand, viewMode: ViewMode.card });
    expect(view.container.textContent).toContain(ViewMode.card);
    await update({ viewMode: ViewMode.kanban });
    expect(view.container.textContent).toContain(ViewMode.kanban);
  });

  it.each(['array', 'function', 'renderCommand'])('tracks push and splice on the same %s observable result', async kind => {
    const commands = observable([{ children: 'one' }]);
    const props = kind === 'renderCommand' ? { renderCommand: () => commands } : {
      command: kind === 'function' ? () => commands : commands,
    };
    await mountCommand({ ...props, commandsLimit: 3 });
    expect(names()).toEqual(['one']);
    await act(async () => { runInAction(() => commands.push({ children: 'two' })); });
    expect(names()).toEqual(['one', 'two']);
    await act(async () => { runInAction(() => commands.splice(0, 1, { children: 'replacement' })); });
    expect(names()).toEqual(['replacement', 'two']);
    await act(async () => { runInAction(() => commands.splice(0)); });
    expect(buttons()).toHaveLength(0);
  });

  it.each(['object', 'tuple'])('tracks disabled changes on the same observable %s button', async kind => {
    const buttonProps = observable({ children: 'action', disabled: false });
    const commands = observable([kind === 'tuple' ? ['delete', buttonProps] : buttonProps]);
    await mountCommand({ command: commands });
    expect(buttons('button.card-command')[0]).toBeEnabled();
    await act(async () => { runInAction(() => { buttonProps.disabled = true; }); });
    expect(buttons('button.card-command')[0]).toBeDisabled();
    await act(async () => { runInAction(() => { buttonProps.disabled = false; }); });
    expect(buttons('button.card-command')[0]).toBeEnabled();
  });

  it('tracks observable async result contents without resolving the promise again', async () => {
    const pending = deferred();
    const commands = observable([{ children: 'resolved', disabled: false }]);
    const renderCommand = jest.fn(() => pending.promise);
    await mountCommand({ renderCommand, commandsLimit: 3 });
    await act(async () => { pending.resolve(commands); });
    expect(buttons('button.card-command')[0].textContent).toBe('resolved');
    await act(async () => {
      runInAction(() => {
        commands[0].children = 'edited';
        commands[0].disabled = true;
        commands.push({ children: 'added' });
      });
    });
    expect(names()).toEqual(['edited', 'added']);
    expect(buttons('button.card-command')[0]).toBeDisabled();
    await act(async () => { runInAction(() => commands.splice(0, 1)); });
    expect(names()).toEqual(['added']);
    expect(renderCommand).toHaveBeenCalledTimes(1);
  });

  it.each(['limit', 'more'])('hides resolved commands while the next record promise is pending in %s mode', async buttonDisplay => {
    const first = deferred();
    const second = deferred();
    const command = jest.fn(({ record }) => [{ children: record.get('name') }]);
    const renderCommand = jest.fn(({ record }) => (
      record.get('name') === 'first' ? first.promise : second.promise
    ));
    const dataSet = await mountCommand({ buttonDisplay, command, renderCommand });
    await act(async () => { first.resolve([{ children: 'first action' }]); });
    if (buttonDisplay === 'limit') {
      expect(buttons('button.card-command')[0].textContent).toBe('first action');
    } else {
      expect(within(await openMenu()).getByText('first action')).toBeVisible();
    }
    await update({ record: dataSet.get(1) });
    expect(command).toHaveBeenLastCalledWith({ dataSet, record: dataSet.get(1) });
    expect(renderCommand).toHaveBeenLastCalledWith({
      command: [{ children: 'second' }], dataSet, record: dataSet.get(1), viewMode: undefined,
    });
    expect(buttons()).toHaveLength(0);
    expect(view.container.querySelector('.icon-more_horiz')).not.toBeInTheDocument();
    await act(async () => { second.resolve([{ children: 'second action' }]); });
    if (buttonDisplay === 'limit') {
      expect(buttons('button.card-command')[0].textContent).toBe('second action');
    } else {
      expect(within(await openMenu()).getByText('second action')).toBeVisible();
    }
    expect(view.container.textContent).not.toContain('first action');
  });

  it('does not let an older async result overwrite newer commands', async () => {
    const older = deferred();
    const newer = deferred();
    await mountCommand({ renderCommand: () => older.promise });
    await update({ renderCommand: () => newer.promise });
    await act(async () => { newer.resolve([{ children: 'newer' }]); });
    expect(view.container.textContent).toContain('newer');
    await act(async () => { older.resolve([{ children: 'older' }]); });
    expect(view.container.textContent).toContain('newer');
    expect(view.container.textContent).not.toContain('older');
  });

  it('ignores a pending result after unmount', async () => {
    const pending = deferred();
    await mountCommand({ renderCommand: () => pending.promise });
    view.unmount();
    const error = jest.spyOn(console, 'error');
    try {
      await act(async () => { pending.resolve([{ children: 'late' }]); });
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it('deletes the current record from the current DataSet after props change', async () => {
    const first = await mountCommand({ command: ['delete'] });
    const second = new DataSet({ data: [{ name: 'replacement' }] });
    const deleteFirst = jest.spyOn(first, 'delete').mockResolvedValue(true);
    const deleteSecond = jest.spyOn(second, 'delete').mockResolvedValue(true);
    await update({ dataSet: second, record: second.get(0) });
    fireEvent.click(buttons()[0]);
    expect(deleteSecond).toHaveBeenCalledWith(second.get(0));
    expect(deleteFirst).not.toHaveBeenCalled();
  });

  it('updates overflow commands when display mode changes with the same items', async () => {
    const command = [{ children: 'one' }, { children: 'two' }];
    const renderCommand = ({ command: commands }) => commands;
    await mountCommand({ command, renderCommand });
    expect(within(await openMenu()).getAllByRole('menuitem')).toHaveLength(1);
    await update({ buttonDisplay: 'more' });
    expect(within(await openMenu()).getAllByRole('menuitem')).toHaveLength(2);
  });
});
