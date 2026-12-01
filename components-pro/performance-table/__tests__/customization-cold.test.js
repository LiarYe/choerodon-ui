import { autorun, configure, runInAction } from 'mobx';
import TableStore from '../TableStore';
import ConfigContext from '../../../components/config-provider/ConfigContext';

describe('PerformanceTable customization debounce', () => {
  it('keeps the cold first and second instance saves inside actions with forwarded arguments', () => {
    jest.useFakeTimers();
    configure({ enforceActions: 'always' });
    const warning = jest.spyOn(console, 'warn');
    const save = jest.fn();
    const context = ConfigContext._currentValue;
    const now = jest.spyOn(Date, 'now').mockReturnValue(0);
    const disposers = [];
    try {
      for (let index = 0; index < 2; index += 1) {
        const node = {
          props: { customizedCode: `table-${index}`, customizable: false, columns: [] },
          context: { ...context, getConfig: key => key === 'tableCustomizedSave' ? save : context.getConfig(key) },
          forceUpdate: jest.fn(),
        };
        const store = new TableStore(node);
        runInAction(() => { store.props = { ...node.props, customizable: true }; });
        disposers.push(autorun(() => store.customized));
        const direct = { columns: { direct: { width: 100 } } };
        store.saveCustomized(direct);
        expect(store.customized).toEqual(direct);
        const customized = { columns: { name: { width: 140 + index } } };
        const otherInfo = { columnDataSet: {} };
        store.saveCustomizedDebounce(customized, otherInfo);
        store.saveCustomizedDebounce.flush();
        expect(store.customized).toEqual(customized);
        expect(save).toHaveBeenLastCalledWith(`table-${index}`, store.customized, 'PerformanceTable', otherInfo);
        store.saveCustomizedDebounce({ columns: { timer: { width: 180 } } }, otherInfo);
        now.mockReturnValue((index + 1) * 1000);
        jest.advanceTimersByTime(1000);
        expect(store.customized.columns.timer.width).toBe(180);
        store.saveCustomizedDebounce.cancel();
      }
      expect(save).toHaveBeenCalledTimes(6);
      expect(warning.mock.calls.filter(args => args.join(' ').includes('strict-mode'))).toEqual([]);
    } finally {
      disposers.forEach(dispose => dispose());
      now.mockRestore();
      warning.mockRestore();
      jest.clearAllTimers();
      jest.useRealTimers();
      configure({ enforceActions: 'never' });
    }
  });
});
