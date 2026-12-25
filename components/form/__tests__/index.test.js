import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import Form from '..';

describe('Form', () => {
  it('applies the class that hides required marks', () => {
    const { container } = render(<Form hideRequiredMark />);
    expect(container.querySelector('form')).toHaveClass('c7n-form-hide-required-mark');
  });

  describe('wrappedComponentRef', () => {
    it('lets a function component forward its ref to a DOM node', () => {
      const TestForm = ({ ref }) => <div ref={ref}><Form /></div>;
      const Wrapped = Form.create()(TestForm);
      const wrappedComponentRef = jest.fn();
      const { container, unmount } = render(<Wrapped wrappedComponentRef={wrappedComponentRef} />);
      expect(wrappedComponentRef).toHaveBeenCalledWith(container.firstChild);
      unmount();
      expect(wrappedComponentRef.mock.lastCall[0]).toBeNull();
    });

    it('returns the wrapped class instance', () => {
      // eslint-disable-next-line react/prefer-stateless-function -- The class instance is the contract.
      class TestForm extends React.Component {
        render() {
          return <Form />;
        }
      }
      const Wrapped = Form.create()(TestForm);
      const wrappedComponentRef = jest.fn();
      const { unmount } = render(<Wrapped wrappedComponentRef={wrappedComponentRef} />);
      expect(wrappedComponentRef).toHaveBeenCalledWith(expect.any(TestForm));
      unmount();
      expect(wrappedComponentRef.mock.lastCall[0]).toBeNull();
    });
  });
});
