import React from 'react';
import { act, fireEvent, render } from '../../../tests/helpers/test-utils';
import CodeArea from '..';
import JSFormatter from '../formatters/JSFormatter';
import JSONFormatter from '../formatters/JSONFormatter';
import DataSet from '../../data-set';
import 'codemirror/mode/javascript/javascript';
import '../lint/json';

describe('CodeArea-pro formatters', () => {
  const cases = [
    ['JSON', JSONFormatter, { name: 'javascript', json: true }, '{"value":1}', 'Home', 'End', 36, 35, false, /"value": 1/],
    ['JavaScript', JSFormatter, 'javascript', 'const value={name:"sample"}', 'Alt-F', 'Alt-R', 70, 82, true, /const value =/],
  ];

  it.each(cases)('formats %s through real editor shortcuts', (_, formatter, mode, raw, formatHotKey, unFormatHotKey, formatCode, rawCode, altKey, formatted) => {
    const editorDidMount = jest.fn();
    const dataSet = new DataSet({ data: [{ content: raw }] });
    const { container } = render(
      <CodeArea name="content" dataSet={dataSet} style={{ height: 500 }} formatter={formatter}
        options={{ mode }} formatHotKey={formatHotKey} unFormatHotKey={unFormatHotKey} editorDidMount={editorDidMount} />,
    );
    const [editor] = editorDidMount.mock.calls[0];
    expect(editor.getWrapperElement()).toBe(container.querySelector('.CodeMirror'));
    expect(editor.getWrapperElement()).toHaveStyle({ height: '500px' });
    expect(editor.getOption('mode')).toEqual(mode);
    expect(editor.getOption('lint')).toBe(true);
    const input = editor.getInputField();
    act(() => { editor.setValue(raw); input.focus(); });
    fireEvent.keyDown(input, { keyCode: formatCode, altKey });
    expect(editor.getValue()).toMatch(formatted);
    const getRaw = jest.spyOn(formatter, 'getRaw');
    try {
      fireEvent.keyDown(input, { keyCode: rawCode, altKey });
      expect(getRaw).toHaveBeenCalledWith(expect.stringMatching(formatted));
    } finally {
      getRaw.mockRestore();
    }
  });
});
