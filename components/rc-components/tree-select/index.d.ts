import { Component, Key, ReactNode } from 'react';
import { TreeSelectProps } from '../../tree-select/interface';

export const SHOW_ALL: 'SHOW_ALL';
export const SHOW_PARENT: 'SHOW_PARENT';
export const SHOW_CHILD: 'SHOW_CHILD';

interface TreeNodeProps {
  key?: Key;
  value?: string | number;
  title?: ReactNode;
  selectable?: boolean;
  disabled?: boolean;
  disableCheckbox?: boolean;
  isLeaf?: boolean;
  children?: ReactNode;
}

export class TreeNode extends Component<TreeNodeProps> {}

export default class TreeSelect extends Component<TreeSelectProps> {
  static TreeNode: typeof TreeNode;
  static SHOW_ALL: typeof SHOW_ALL;
  static SHOW_PARENT: typeof SHOW_PARENT;
  static SHOW_CHILD: typeof SHOW_CHILD;
  focus(): void;
  blur(): void;
}
