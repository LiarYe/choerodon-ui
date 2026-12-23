import { CSSProperties, Key, PureComponent, ReactNode, useContext, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import classNames from 'classnames';
import { NotificationManager } from 'choerodon-ui/shared';
import noop from 'lodash/noop';
import debounce from 'lodash/debounce';
import scrollIntoView from 'scroll-into-view-if-needed';
import { NotificationInterface } from 'choerodon-ui/shared/notification-manager';
import Animate from '../animate';
import Notice, { NoticeProps } from './Notice';
import { LocaleContext } from '../locale-provider';
import { getRuntimeLocale, getRuntimeLocaleDefaults, subscribeRuntimeLocale } from '../locale-provider/utils';
import EventManager from '../_util/EventManager';
import { getStyle } from '../rc-components/util/Dom/css';

type InstanceProps = NotificationProps & { getContainer?: () => HTMLElement };

// The cache owns this handle before mounting. Its ref only drains local work;
// it never publishes an instance back into a manager that may have been cleared.
export function prepareNotificationInstance() {
  let root: ReturnType<typeof createRoot> | undefined;
  let div: HTMLDivElement | undefined;
  let current: Notification | null = null;
  let destroyed = false;
  const pending: Array<(notification: Notification) => void> = [];
  function run(operation: (notification: Notification) => void) {
    if (destroyed) return;
    if (current) operation(current);
    else pending.push(operation);
  }
  const instance: NotificationInterface = {
    notice: props => run(notification => notification.add(props)),
    removeNotice: key => run(notification => notification.remove(key)),
    destroy() {
      if (destroyed) return;
      destroyed = true;
      pending.length = 0;
      current = null;
      // React cannot synchronously unmount another root during layout cleanup.
      Promise.resolve().then(() => {
        root?.unmount();
        div?.parentNode?.removeChild(div);
        root = undefined;
        div = undefined;
      });
    },
  };
  function mount({ getContainer, ...props }: InstanceProps, callback?: (api: NotificationInterface) => void) {
    const parent = getContainer ? getContainer() : document.body;
    if (destroyed) return;
    div = document.createElement('div');
    parent.appendChild(div);
    root = createRoot(div);
    root.render(<Notification {...props} ref={notification => {
      current = destroyed ? null : notification;
      if (current && notification) {
        pending.splice(0).forEach(operation => operation(notification));
        callback?.(instance);
      }
    }} />);
  }
  return { instance, mount };
}

export function newNotificationInstance(properties: InstanceProps, callback: (api: NotificationInterface) => void) {
  prepareNotificationInstance().mount(properties, callback);
}

export interface NotificationProps {
  prefixCls?: string;
  className?: string;
  transitionName?: string;
  animation?: string;
  style?: CSSProperties;
  contentClassName?: string;
  closeIcon?: ReactNode;
  maxCount?: number;
  foldCount?: number;
}

export interface NotificationState {
  notices: NoticeProps[];
  scrollHeight: string | number;
  totalHeight: number;
  offset: number;
}

function NotificationAlert({ prefixCls, count, onClose }: { prefixCls?: string; count: number; onClose: () => void }) {
  const { c7nLocale } = useContext(LocaleContext);
  const getLocale = c7nLocale ? getRuntimeLocaleDefaults : getRuntimeLocale;
  const runtimeLocale = useSyncExternalStore(subscribeRuntimeLocale, getLocale, getLocale);
  const locale = { ...runtimeLocale.Notification, ...c7nLocale?.Notification };
  return (
    <div className={`${prefixCls}-alert`}>
      <div className={`${prefixCls}-alert-message`}>{`${locale.total} ${count} ${locale.message}`}</div>
      <div className={`${prefixCls}-alert-close`} onClick={onClose}>{`${locale.closeAll}`}</div>
    </div>
  );
}

export default class Notification extends PureComponent<NotificationProps, NotificationState> {
  static defaultProps = {
    prefixCls: 'c7n-notification',
    animation: 'fade',
    style: {
      top: 65,
      left: '50%',
    },
  };

  static newInstance = newNotificationInstance;

  scrollRef: HTMLDivElement | null = null;

  scrollEvent?: any;

  isRemove: boolean;

  state: NotificationState = {
    notices: [],
    scrollHeight: 'auto',
    totalHeight: 0,
    offset: 0,
  };

  dispose() {
    const { scrollEvent } = this;
    if (scrollEvent) {
      scrollEvent.clear();
    }
  }

  componentWillUnmount() {
    this.dispose();
  }

  getTransitionName() {
    const { transitionName, animation, prefixCls } = this.props;
    if (!transitionName && animation) {
      return `${prefixCls}-${animation}`;
    }
    return transitionName;
  }

  onAnimateEnd = () => {
    const { notices } = this.state;
    const { foldCount } = this.props;
    if (foldCount) {
      const { scrollRef } = this;
      if (scrollRef) {
        const childSpan = scrollRef.firstChild;
        if (!childSpan) return;
        const childNodes = childSpan.childNodes;
        const lastNode = childNodes[childNodes.length - 1] as HTMLDivElement;

        if (childNodes.length > foldCount && notices.length > foldCount) {
          let totalHeight = 0;
          for (let i = 0; i < childNodes.length; i += 1) {
            const element = childNodes[i] as HTMLDivElement;
            totalHeight += element.offsetHeight + getStyle(element, 'margin-bottom');
          }
          const scrollHeight = (totalHeight / childNodes.length) * (foldCount + 0.5);
          this.setState(
            {
              scrollHeight,
              totalHeight,
            }, () => {
              if (!this.isRemove) {
                scrollIntoView(lastNode, {
                  block: 'center',
                  behavior: 'smooth',
                  scrollMode: 'if-needed',
                  boundary: scrollRef,
                });
              }
            });
        } else {
          this.setState({
            scrollHeight: 'auto',
          });
        }
      }
    }
  };

  add(notice: NoticeProps) {
    if (!notice.key) {
      notice.key = NotificationManager.getUuid();
    }
    const { key } = notice;
    const { maxCount } = this.props;
    this.setState(previousState => {
      const notices = previousState.notices;
      if (!notices.filter(v => v.key === key).length) {
        if (maxCount && notices && notices.length > 0 && notices.length >= maxCount) {
          notices.shift();
        }
        this.isRemove = false;
        return {
          ...previousState,
          notices: notices.concat(notice),
        };
      }
    });
  }

  remove(key: Key) {
    this.setState(previousState => {
      this.isRemove = true;
      const notices = previousState.notices.filter(notice => notice.key !== key);
      return {
        notices,
      };
    });
  }

  clearNotices = (): void => {
    this.setState({
      notices: [],
    });
  };

  handleNoticeClose = (eventKey): void => {
    const { notices } = this.state;
    const notice = notices.find(({ key }) => key === eventKey);
    this.remove(eventKey);
    if (notice) {
      const { onClose = noop } = notice;
      onClose(eventKey);
    }
  };

  saveScrollRef = (dom) => {
    this.scrollRef = dom;
    if (dom) {
      const debouncedResize = debounce((e) => {
        this.setState({
          offset: e.target.scrollTop,
        });
      }, 200);
      this.scrollEvent = new EventManager(dom).addEventListener('scroll', debouncedResize);
    } else {
      this.dispose();
    }
  };

  render() {
    const { notices, scrollHeight, offset, totalHeight } = this.state;
    const { contentClassName, prefixCls, closeIcon, className, style, foldCount } = this.props;
    const noticeNodes = notices.map((notice) => (
      <Notice
        prefixCls={prefixCls}
        contentClassName={contentClassName}
        {...notice}
        onClose={this.handleNoticeClose}
        closeIcon={closeIcon}
        key={notice.key}
        eventKey={notice.key}
        foldable={!!foldCount}
        offset={offset}
        scrollHeight={scrollHeight}
        totalHeight={totalHeight}
      />
    ));
    const cls = classNames(`${prefixCls}`, className, [{
      [`${prefixCls}-before-shadow`]: !!foldCount && notices.length > foldCount && offset > 0,
      [`${prefixCls}-after-shadow`]:
      foldCount && notices.length > foldCount &&
      totalHeight - (typeof scrollHeight === 'number' ? scrollHeight : 0) - offset > 15,
    }]);

    const scrollCls = classNames({
      [`${prefixCls}-scroll`]: !!foldCount && scrollHeight !== 'auto',
    });

    return (
      <div className={cls} style={style}>
        <div
          className={scrollCls}
          style={foldCount ? {
            height: scrollHeight,
          } : undefined}
          ref={foldCount ? this.saveScrollRef : undefined}
        >
          <Animate onEnd={this.onAnimateEnd} transitionName={this.getTransitionName()}>
            {noticeNodes}
          </Animate>
        </div>

        {foldCount && notices.length > foldCount && (
          <NotificationAlert prefixCls={prefixCls} count={notices.length} onClose={this.clearNotices} />
        )}
      </div>
    );
  }
}
