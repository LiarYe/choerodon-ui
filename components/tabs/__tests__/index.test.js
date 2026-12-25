import React from 'react';
import { fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import Tabs from '..';

const { TabPane } = Tabs;

describe('Tabs', () => {
  it('resolves a count callback and renders the count on the active tab', async () => {
    const count = jest.fn(() => 3);
    const { container } = render(
      <Tabs>
        <TabPane tab="Counted tab" key="1" showCount count={count}>
          Content
        </TabPane>
      </Tabs>,
    );
    const tab = await screen.findByRole('tab', { name: /Counted tab/ });
    expect(tab).toHaveAttribute('aria-selected', 'true');
    expect(container.querySelector('.c7n-tabs-tab-count')).toHaveTextContent(/^3$/);
    expect(count).toHaveBeenCalled();
  });

  describe('editable-card', () => {
    const setup = () => {
      const onEdit = jest.fn();
      const { container } = render(
        <Tabs type="editable-card" onEdit={onEdit}>
          <TabPane tab="foo" key="1">
            foo
          </TabPane>
        </Tabs>,
      );
      return { container, onEdit };
    };

    it('reports adding a card', () => {
      const { container, onEdit } = setup();
      fireEvent.click(container.querySelector('.c7n-tabs-nav-add'));
      expect(onEdit).toHaveBeenCalledWith(expect.anything(), 'add');
    });

    it('reports removing the card by key', () => {
      const { container, onEdit } = setup();
      fireEvent.click(container.querySelector('.icon-close'));
      expect(onEdit).toHaveBeenCalledWith('1', 'remove');
    });
  });

  it('places the tab bar on the left and renders its extra content', () => {
    const { container } = render(
      <Tabs tabPosition="left" tabBarExtraContent="Extra">
        <TabPane tab="foo" key="1">Panel content</TabPane>
      </Tabs>,
    );
    expect(container.firstElementChild).toHaveClass('c7n-tabs-left');
    expect(screen.getByText('Extra')).toBeVisible();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel content');
  });
});
