import React, { ReactNode } from 'react';
import noop from 'lodash/noop';
import isString from 'lodash/isString';
import { MessageManager } from 'choerodon-ui/shared';
import { NotificationInstance, withNotificationInstance } from 'choerodon-ui/shared/notification-manager';
import { MessagePlacement, ConfigProps } from 'choerodon-ui/shared/message-manager';
import Icon from '../icon';
import Progress from '../progress';
import { ProgressType } from '../progress/enum';
import { Size } from '../_util/enum';
import { prepareNotificationInstance } from '../notification/Notification';
import { getPlacementStyle, getPlacementTransitionName } from './util';
import { getPrefixCls } from '../configure/utils';

const { config } = MessageManager;

type NoticeType = 'info' | 'success' | 'error' | 'warning' | 'loading';

type ConfigContent = ReactNode;
type ConfigDuration = number | MessagePlacement | (() => void);
export type ConfigOnClose = (() => void) | MessagePlacement;

function getCustomizePrefixCls() {
  return getPrefixCls('message', config.prefixCls);
}

function getMessageInstance(placement: MessagePlacement, contentClassName: string): NotificationInstance {
  if (MessageManager.instance) return MessageManager.instance;
  const { instance, mount } = prepareNotificationInstance();
  MessageManager.instance = instance;
  try {
    mount({
      prefixCls: getCustomizePrefixCls(),
      style: getPlacementStyle(placement, config.top, config.bottom),
      transitionName: getPlacementTransitionName(placement, config.transitionName),
      getContainer: config.getContainer,
      contentClassName,
      maxCount: config.maxCount,
    });
  } catch (error) {
    MessageManager.forget(instance);
    instance.destroy();
    throw error;
  }
  return instance;
}

export interface ThenableArgument {
  (_: any): any;
}

export interface MessageType {
  (): void;

  then: (fill: ThenableArgument, reject: ThenableArgument) => Promise<any>;
  promise: Promise<any>;
}

function notice(
  content: ReactNode,
  duration: ConfigDuration = config.duration,
  type: NoticeType,
  onClose?: ConfigOnClose,
  placement?: MessagePlacement,
): MessageType {
  const iconType = config.icons[type];

  if (isString(onClose)) {
    placement = onClose;
    onClose = noop;
  }

  if (typeof duration === 'function') {
    onClose = duration;
    duration = config.duration;
  } else if (isString(duration)) {
    placement = duration;
  }

  const target = MessageManager.getUuid();
  const prefixCls = getCustomizePrefixCls();
  const icon = iconType === 'loading' ?
    <Progress type={ProgressType.loading} size={Size.small} /> :
    <Icon type={iconType} />;
  const instance = getMessageInstance(placement || config.placement, `${prefixCls}-content-${type}`);
  const closePromise = new Promise<void>(resolve => {
    withNotificationInstance(instance, api => api.notice({
      key: target,
      duration,
      style: {},
      contentClassName: `${prefixCls}-content-${type}`,
      children: (
        <div className={`${prefixCls}-custom-content ${prefixCls}-${type}`}>
          {icon}
          <span>{content}</span>
        </div>
      ),
      onClose() {
        if (typeof onClose === 'function') {
          onClose();
        }
        resolve();
      },
    }), () => MessageManager.forget(instance));
  });
  const result: any = () => withNotificationInstance(instance, api => api.removeNotice(target));
  result.then = (filled: ThenableArgument, rejected: ThenableArgument) => closePromise.then(filled, rejected);
  result.promise = closePromise;
  return result;
}

export type ConfigOptions = Partial<ConfigProps> & { icons?: Partial<ConfigProps['icons']> };

export default {
  info(
    content: ConfigContent,
    duration?: ConfigDuration,
    onClose?: ConfigOnClose,
    placement?: MessagePlacement,
  ) {
    return notice(content, duration, 'info', onClose, placement);
  },
  success(
    content: ConfigContent,
    duration?: ConfigDuration,
    onClose?: ConfigOnClose,
    placement?: MessagePlacement,
  ) {
    return notice(content, duration, 'success', onClose, placement);
  },
  error(
    content: ConfigContent,
    duration?: ConfigDuration,
    onClose?: ConfigOnClose,
    placement?: MessagePlacement,
  ) {
    return notice(content, duration, 'error', onClose, placement);
  },
  // Departed usage, please use warning()
  warn(
    content: ConfigContent,
    duration?: ConfigDuration,
    onClose?: ConfigOnClose,
    placement?: MessagePlacement,
  ) {
    return notice(content, duration, 'warning', onClose, placement);
  },
  warning(
    content: ConfigContent,
    duration?: ConfigDuration,
    onClose?: ConfigOnClose,
    placement?: MessagePlacement,
  ) {
    return notice(content, duration, 'warning', onClose, placement);
  },
  loading(
    content: ConfigContent,
    duration?: ConfigDuration,
    onClose?: ConfigOnClose,
    placement?: MessagePlacement,
  ) {
    return notice(content, duration, 'loading', onClose, placement);
  },
  config(options: ConfigOptions) {
    if (options.top !== undefined) {
      config.top = options.top;
      MessageManager.clear();
    }
    if (options.bottom !== undefined) {
      config.bottom = options.bottom;
      MessageManager.clear();
    }
    if (options.duration !== undefined) {
      config.duration = options.duration;
    }
    if (options.prefixCls !== undefined) {
      config.prefixCls = options.prefixCls;
    }
    if (options.getContainer !== undefined) {
      config.getContainer = options.getContainer;
    }
    if (options.transitionName !== undefined) {
      config.transitionName = options.transitionName;
      MessageManager.clear();
    }
    if (options.placement !== undefined) {
      config.placement = options.placement;
    }
    if (options.maxCount !== undefined) {
      config.maxCount = options.maxCount;
    }
    if (options.icons !== undefined) {
      config.icons = {
        ...config.icons,
        ...options.icons,
      };
    }
  },
  destroy() {
    MessageManager.clear();
  },
};
