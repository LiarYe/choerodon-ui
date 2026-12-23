import {
  Component, ComponentType, CSSProperties, ForwardRefExoticComponent, Key, KeyboardEvent, MouseEvent,
  ReactNode, RefAttributes,
} from 'react';

interface MenuOption<Value> {
  props: { eventKey: string; value: Value };
}

export interface MenuItemInfo<Value = unknown> {
  key: string;
  keyPath: string[];
  item: MenuOption<Value>;
  domEvent: MouseEvent | KeyboardEvent;
}

interface MenuSelectionInfo<Value> extends MenuItemInfo<Value> {
  selectedKeys: string[];
}

interface MenuProps<Value> {
  prefixCls?: string;
  className?: string;
  mode?: 'vertical' | 'vertical-left' | 'vertical-right' | 'horizontal' | 'inline';
  style?: CSSProperties;
  disabled?: boolean;
  multiple?: boolean;
  focusable?: boolean;
  selectable?: boolean;
  defaultActiveFirst?: boolean;
  forceClearActiveKey?: boolean;
  virtual?: boolean;
  rippleDisabled?: boolean;
  getPopupContainer?: (trigger: HTMLElement) => ParentNode | null;
  activeKey?: Key;
  selectedKeys?: Key[];
  defaultSelectedKeys?: Key[];
  openKeys?: Key[];
  defaultOpenKeys?: Key[];
  onClick?: (info: MenuItemInfo<Value>) => void;
  onSelect?: (info: MenuSelectionInfo<Value>) => void;
  onDeselect?: (info: MenuSelectionInfo<Value>) => void;
  onMouseDown?: (event: MouseEvent) => void;
  onOpenChange?: (keys: Key[]) => void;
  children?: ReactNode;
}

interface MenuItemProps {
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
  checkable?: boolean;
  title?: ReactNode;
  attribute?: unknown;
  value?: unknown;
  children?: ReactNode;
}

interface SubMenuProps extends MenuItemProps {
  popupClassName?: string;
}

interface MenuState {
  activeKey: { [menuId: string]: string };
}

export const MenuItem: ForwardRefExoticComponent<MenuItemProps & RefAttributes<Component<MenuItemProps>>>;
export { MenuItem as Item };
export const MenuItemGroup: ComponentType<MenuItemProps>;
export { MenuItemGroup as ItemGroup };
export const SubMenu: ForwardRefExoticComponent<SubMenuProps & RefAttributes<Component<SubMenuProps>>>;
export const Divider: ComponentType<{ className?: string; style?: CSSProperties }>;

export default class Menu<Value = unknown> extends Component<MenuProps<Value>> {
  getStore(): { getState(): MenuState; setState(state: MenuState): void };
  getEventKey(): string;
  getLayoutRoot(): HTMLElement | null | undefined;
  getFlatInstanceArray(): (MenuOption<Value> | null | undefined)[];
  step(direction: number): MenuOption<Value> | null | undefined;
  onKeyDown(event: KeyboardEvent, callback?: (item: MenuOption<Value>) => void): 1 | undefined;
  scrollToKey(key: Key): void;
}
