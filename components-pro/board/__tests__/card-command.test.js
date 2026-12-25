import React from 'react';
import { act, render } from '../../../tests/helpers/test-utils';
import CardCommand from '../CardCommand';
import { ViewMode } from '../enum';

it.each(['array', 'function'])('recomputes %s commands when only viewMode changes', async kind => {
  const commands = [];
  const command = kind === 'function' ? jest.fn(() => commands) : commands;
  const dataSet = {};
  const record = { id: 1 };
  const renderCommand = jest.fn(() => commands);
  const view = viewMode => (
    <CardCommand
      prefixCls="card"
      buttonDisplay="limit"
      record={record}
      dataSet={dataSet}
      command={command}
      renderCommand={renderCommand}
      viewMode={viewMode}
    />
  );
  const { rerender } = render(view(ViewMode.card));
  await act(async () => {});
  expect(renderCommand).toHaveBeenLastCalledWith({ command: commands, dataSet, record, viewMode: ViewMode.card });
  renderCommand.mockClear();
  await act(async () => { rerender(view(ViewMode.kanban)); });
  expect(renderCommand).toHaveBeenCalledTimes(1);
  expect(renderCommand).toHaveBeenLastCalledWith({ command: commands, dataSet, record, viewMode: ViewMode.kanban });
});
