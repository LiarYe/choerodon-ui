import React from 'react';
import { fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import mountTest from '../../../tests/helpers/mountTest';
import Card from '../index';
import Button from '../../button/index';

describe('Card', () => {
  mountTest(Card);

  it('keeps the configured body padding while loading', () => {
    const { container } = render(<Card loading bodyStyle={{ padding: 0 }}>Content</Card>);

    expect(container.querySelector('.c7n-card')).toHaveClass('c7n-card-loading');
    expect(container.querySelector('.c7n-card-body')).toHaveStyle({ padding: '0px' });
  });

  it('renders title, extra content, and body content', () => {
    render(
      <Card title="Card title" extra={<Button>More actions</Button>} style={{ width: 300 }}>
        <p>Card content</p>
      </Card>,
    );

    expect(screen.getByText('Card title')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'More actions' })).toBeInTheDocument();
    expect(screen.getByText('Card content')).toBeInTheDocument();
  });

  it('reports the selected tab key', () => {
    const onTabChange = jest.fn();
    render(
      <Card onTabChange={onTabChange} tabList={[{ key: 'tab1', tab: 'First' }, { key: 'tab2', tab: 'Second' }]}>
        Content
      </Card>,
    );

    fireEvent.click(screen.getByText('Second'));

    expect(onTabChange).toHaveBeenCalledWith('tab2');
  });

  it('does not render an actions list when actions is not an array', () => {
    const { container } = render(
      <Card title="Card title" actions={11}>
        <p>Card content</p>
      </Card>,
    );

    expect(container.querySelector('.c7n-card-actions')).not.toBeInTheDocument();
    expect(screen.getByText('Card content')).toBeInTheDocument();
  });

  it('renders extra tab bar content configured through tabsProps', () => {
    render(
      <Card
        tabList={[{ key: 'main', tab: 'Main' }]}
        tabsProps={{ tabBarExtraContent: <button type="button">Tab action</button> }}
      />,
    );

    expect(screen.getByRole('button', { name: 'Tab action' })).toBeInTheDocument();
  });
});
