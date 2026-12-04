import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import moment from 'moment';
import Calendar from '../../components/rc-components/calendar/Calendar';
import RangeCalendar from '../../components/rc-components/calendar/RangeCalendar';
import Picker from '../../components/rc-components/calendar/Picker';
import Form from '../../components/form';
import PerformanceTable from '../../components-pro/performance-table';

const january = moment([2024, 0, 1]).locale('en');
const months = [january, january.clone().add(1, 'month')];
function Dates({ range }) {
  const [selected, setSelected] = useState('');
  const id = range ? 'range' : 'date';
  return <section><Picker defaultValue={range ? months : january} calendar={range ? <RangeCalendar /> : <Calendar />}
    onChange={v => setSelected([].concat(v).map(d => d.format('YYYY-MM-DD')).join('/'))}>
    {() => <button type="button" id={id}>{id}</button>}</Picker><output id={`${id}-value`}>{selected}</output></section>;
}
class Fields extends React.Component {
  static schema = { name: 'profile' };

  render() {
    const { form } = this.props;
    return <Form>{form.getFieldDecorator('name', { rules: [{ required: true }] })(<input id="name" />)}</Form>;
  }
}
const Profile = Form.create()(Fields);
const rows = [{ id: 1, name: 'A', extra: 'B' }];
function Demo() {
  const ref = React.useRef(null);
  const [validation, setValidation] = useState('');
  const [mounted, mount] = useState(true);
  const [width, resize] = useState(620);
  const [count, setCount] = useState(0);
  const columns = React.useMemo(() => [{ key: 'name', dataIndex: 'name', title: 'Name', width: 160, resizable: true, onResize: () => setCount(n => n + 1) },
    { key: 'extra', dataIndex: 'extra', title: 'Extra', flexGrow: 1 }], []);
  return <main><h1>React {React.version}</h1><Dates /><Dates range />
    <Profile wrappedComponentRef={ref} /><button type="button" onClick={() => {
      const { form } = ref.current.props;
      form.validateFields((errors, values) => setValidation(JSON.stringify([Profile.schema === Fields.schema, ref.current instanceof Fields,
        form.getFieldInstance('name') === document.querySelector('#name'), errors ? Object.keys(errors) : values])));
    }}>Validate</button><output id="validation">{validation}</output>
    <button type="button" onClick={() => resize(480)}>Narrow</button><button type="button" id="toggle" onClick={() => mount(v => !v)}>Toggle</button>
    <output id="commits">{count}</output><div style={{ width }}>{mounted && <PerformanceTable rowKey="id" columns={columns} data={rows} height={160} />}</div>
  </main>;
}
createRoot(document.getElementById('root')).render(<Demo />);
