import React from 'react';
import { observer } from 'mobx-react';
import { fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import { FormField } from '../FormField';

@observer
class TestField extends FormField {
  renderWrapper() {
    return (
      <div>
        <input />
      </div>
    );
  }
}

describe('FormField', () => {
  it('renders the widget supplied by an observed field subclass', () => {
    render(<TestField />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });
  it('handles clicks on the subclass widget', () => {
    const mockFn = jest.fn();
    @observer
    class ClickableField extends FormField {
      renderWrapper() {
        return (
          <div onClick={this.props.onClick}>
            <input />
          </div>
        );
      }
    }
    render(<ClickableField onClick={mockFn} />);
    fireEvent.click(screen.getByRole('textbox'));
    expect(mockFn).toHaveBeenCalled();
  });
});
