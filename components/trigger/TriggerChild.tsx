import React, { Children, cloneElement, PureComponent, ReactElement, ReactNode, Ref } from 'react';
import acceptsHostRef from '../_util/acceptsHostRef';
import useMergedRef, { elementRef } from '../_util/useMergedRef';

export { elementRef };

type Host = Element | Text;
export type RegisterHost = (read: () => Host | null, mounted: boolean) => void;
type HostRef = Element | { getHostNode(): Element | null };

export function HostChild({ child, register }: { child: ReactNode; register: RegisterHost }) {
  const instance = React.useRef<HostRef | null>(null);
  // The same public instance can render a different host after an update.
  const read = React.useCallback(() => {
    const value = instance.current;
    if (!value || typeof value !== 'object') return null;
    if ('getHostNode' in value && typeof value.getHostNode === 'function') {
      const node = value.getHostNode();
      return node?.nodeType === 1 ? node : null;
    }
    return 'nodeType' in value && value.nodeType === 1 ? value : null;
  }, []);
  const save = React.useCallback((value: HostRef | null) => {
    instance.current = value;
    register(read, !!value);
  }, [register, read]);
  const supported = React.isValidElement<{ ref?: Ref<HostRef> }>(child) && acceptsHostRef(child.type, true);
  const ref = useMergedRef(save, supported ? elementRef(child) : null);
  // Opaque children remain unwrapped; they must expose their host for positioning.
  return supported ? cloneElement(child, { ref }) : <>{child}</>;
}

export type hook = (eventName: string, child: ReactElement<any>, e) => void;

export interface TriggerChildProps {
  onContextMenu?: hook;
  onClick?: hook;
  onMouseDown?: hook;
  onMouseEnter?: hook;
  onMouseLeave?: hook;
  onFocus?: hook;
  onBlur?: hook;
  isClickScrollbar?: {
    value: boolean | undefined;
  };
  popupHidden?: boolean;
  children?: ReactElement<any>;
  register?: RegisterHost;
}

export default class TriggerChild extends PureComponent<TriggerChildProps> {
  static displayName = 'TriggerChild';

  handleContextMenu;

  handleClick;

  handleMouseDown;

  handleMouseEnter;

  handleMouseLeave;

  handleFocus;

  handleBlur;

  handleKeyDown;

  constructor(props: TriggerChildProps, context?: any) {
    super(props, context);
    const createChains = eventName => e => {
      const { [`on${eventName}`]: handle, children } = this.props as { [key: string]: any };
      const child = Children.only(children);
      if (handle) {
        return handle(eventName, child, e);
      }
      if (child) {
        const { [`on${eventName}`]: childHandle } = child.props;
        if (childHandle) {
          return childHandle(e);
        }
      }
    };

    this.handleContextMenu = createChains('ContextMenu');
    this.handleClick = createChains('Click');
    this.handleMouseDown = createChains('MouseDown');
    this.handleMouseEnter = createChains('MouseEnter');
    this.handleMouseLeave = createChains('MouseLeave');
    this.handleFocus = createChains('Focus');
    this.handleBlur = createChains('Blur');
    this.handleKeyDown = createChains('KeyDown');
  }

  render() {
    const { children, register } = this.props;
    const child = cloneElement(Children.only(children as ReactElement<any>), {
      onContextMenu: this.handleContextMenu,
      onClick: this.handleClick,
      onMouseDown: this.handleMouseDown,
      onMouseEnter: this.handleMouseEnter,
      onMouseLeave: this.handleMouseLeave,
      onFocus: this.handleFocus,
      onBlur: this.handleBlur,
      onKeyDown: this.handleKeyDown,
    });
    return register ? <HostChild child={child} register={register} /> : child;
  }
}
