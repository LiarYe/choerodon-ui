import React, { Component, ComponentClass, ReactNode } from 'react';
import classnames from 'classnames';
import omit from 'lodash/omit';
import acceptsHostRef from '../_util/acceptsHostRef';
import { Store } from './createStore';

interface BodyRowProps {
  store: Store;
  className?: string;
  rowKey: string;
  prefixCls: string;
  rowNodeRef?: React.RefCallback<HTMLElement>;
  children?: ReactNode
}

interface BodyRowState {
  selected: boolean;
}

export type BodyRowClass = ComponentClass;

export default function createTableRow(Cmp: Extract<keyof HTMLElementTagNameMap, keyof React.JSX.IntrinsicElements> | React.ComponentType<any> = 'tr') {
  const acceptsNodeRef = acceptsHostRef(Cmp);
  class BodyRow extends Component<BodyRowProps, BodyRowState> {
    private store: Store;

    private unsubscribe: () => void;

    constructor(props: BodyRowProps) {
      super(props);

      this.store = props.store;
      const { selectedRowKeys } = this.store.getState();

      this.state = {
        selected: selectedRowKeys.indexOf(props.rowKey) >= 0,
      };
    }

    componentDidMount() {
      this.subscribe();
    }

    componentWillUnmount() {
      if (this.unsubscribe) {
        this.unsubscribe();
      }
    }

    subscribe() {
      const { store, rowKey } = this.props;
      this.unsubscribe = store.subscribe(() => {
        const { state } = this;
        const { selectedRowKeys } = this.store.getState();
        const selected = selectedRowKeys.indexOf(rowKey) >= 0;
        if (selected !== state.selected) {
          this.setState({ selected });
        }
      });
    }

    render() {
      const { props } = this;
      const { selected } = this.state;
      const { className, prefixCls, children } = props;
      const omits: string[] = ['prefixCls', 'rowKey', 'store', 'children', 'rowNodeRef'];

      if (Cmp === 'tr') {
        omits.push('record');
      }
      const otherProps: any = omit(props, omits);
      const nodeProps = acceptsNodeRef ? { ref: props.rowNodeRef } : { rowNodeRef: props.rowNodeRef };
      const classString = classnames(className, {
        [`${prefixCls}-row-selected`]: selected,
      });

      return (
        <Cmp {...otherProps} {...nodeProps} className={classString}>
          {children}
        </Cmp>
      );
    }
  }

  return BodyRow as BodyRowClass;
}
