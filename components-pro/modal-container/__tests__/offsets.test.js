import React, { createRef } from 'react';
import { act, render } from '../../../tests/helpers/test-utils';
import { autorun } from 'mobx';
import { ModalContainerClass, getContainer } from '../ModalContainer';
import Modal from '../../modal/Modal';

describe('mounted modal container offsets', () => {
  let views;
  let hosts;

  beforeEach(() => {
    views = [];
    hosts = [];
  });

  afterEach(() => {
    views.reverse().forEach(view => view.unmount());
    hosts.forEach(host => host.remove());
  });

  function createHost() {
    const host = document.createElement('div');
    document.body.appendChild(host);
    hosts.push(host);
    return host;
  }

  function createContainer(props = {}, host = createHost()) {
    const ref = createRef();
    const view = render(<ModalContainerClass ref={ref} {...props} />, { container: host });
    views.push(view);
    return { ref, rerender: next => view.rerender(<ModalContainerClass ref={ref} {...next} />) };
  }

  function openDrawer(view, key, drawerOffset, drawerTransitionName = 'slide-right') {
    act(() => {
      view.ref.current.open({
        ...Modal.defaultProps,
        key,
        className: `test-drawer-${key}`,
        drawer: true,
        drawerOffset,
        drawerTransitionName,
        transitionAppear: false,
        children: key,
      });
    });
  }

  function margin(key, name = 'marginRight') {
    const value = document.querySelector(`.test-drawer-${key}`).style[name];
    return value ? parseFloat(value) : undefined;
  }

  it.each(['slide-up', 'slide-right', 'slide-down', 'slide-left'])(
    'stacks mounted containers and drawers for %s and updates on close',
    direction => {
      const host = createHost();
      const first = createContainer({ getContainer: host });
      const second = createContainer({ getContainer: () => host });
      const side = {
        'slide-up': 'marginTop',
        'slide-right': 'marginRight',
        'slide-down': 'marginBottom',
        'slide-left': 'marginLeft',
      }[direction];
      openDrawer(first, 'first', 20, direction);
      openDrawer(second, 'second', 30, direction);
      expect(margin('first', side)).toBe(30);
      openDrawer(second, 'third', 40, direction);
      expect(margin('first', side)).toBe(70);
      expect(margin('second', side)).toBe(40);
      expect(host.style.overflow).toBe('hidden');
      act(() => second.ref.current.close({ key: 'third', destroyOnClose: true }));
      expect(margin('first', side)).toBe(30);
      act(() => second.ref.current.close({ key: 'second', destroyOnClose: true }));
      expect(margin('first', side)).toBeUndefined();
      expect(host.style.overflow).toBe('hidden');
    },
  );

  it('reacts to element and function container prop changes across mounted instances', () => {
    const shared = createHost();
    const separate = createHost();
    const first = createContainer({ getContainer: shared });
    const second = createContainer({ getContainer: separate });
    openDrawer(first, 'first', 20);
    openDrawer(second, 'second', 30);
    expect(margin('first')).toBeUndefined();
    second.rerender({ getContainer: () => shared });
    expect(margin('first')).toBe(30);
    expect(second.ref.current.getContainer()).toBe(shared);
    second.rerender({ getContainer: separate });
    expect(margin('first')).toBeUndefined();
    expect(second.ref.current.getContainer()).toBe(separate);
    expect(separate.textContent).toContain('second');
  });

  it('uses inline mount parents without reading another observer React state', async () => {
    const host = createHost();
    const second = createContainer({ getContainer: false }, host);
    const first = createContainer({ getContainer: host });
    openDrawer(first, 'first', 20);
    openDrawer(second, 'second', 30);
    expect(host).toContainElement(document.querySelector('.test-drawer-second'));
    expect(second.ref.current.getOffsetContainer()).toBe(host);
    expect(margin('first')).toBe(30);
    const body = createContainer({ getContainer: document.body });
    expect(await getContainer()).toBe(body.ref.current);
    let offset;
    const dispose = autorun(() => { offset = second.ref.current.getOffsetContainer(); });
    try {
      expect(offset).toBe(host);
    } finally {
      dispose();
    }
  });
});
