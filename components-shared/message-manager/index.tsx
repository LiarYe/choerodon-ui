import { ConfigProps as NotificationConfigProps, NotificationInstance, NotificationPlacement, withNotificationInstance } from '../notification-manager';

export type MessagePlacement = NotificationPlacement
  | 'top'
  | 'left'
  | 'right'
  | 'bottom'
  | 'rightTop'
  | 'leftTop'
  | 'rightBottom'
  | 'leftBottom';


export interface ConfigProps extends NotificationConfigProps<MessagePlacement> {
  prefixCls?: string;
  transitionName: string;
}

export interface MessageManagerType {
  key: number;

  config: ConfigProps;

  instance?: NotificationInstance;

  forget(instance: NotificationInstance): void;

  remove(key: string);

  clear();

  getUuid(): string;
}

const manager: MessageManagerType = {
  key: 1,
  config: {
    duration: 3,
    top: 24,
    bottom: 24,
    placement: 'leftBottom',
    transitionName: 'move-up',
    icons: {
      info: 'info',
      success: 'check_circle',
      error: 'error',
      warning: 'warning',
      loading: 'loading',
    },
  },
  forget(instance) {
    if (this.instance === instance) delete this.instance;
  },
  remove(key: string) {
    const { instance } = this;
    if (instance) withNotificationInstance(instance, api => api.removeNotice(key), () => this.forget(instance));
  },
  clear() {
    const { instance } = this;
    delete this.instance;
    if (instance) withNotificationInstance(instance, api => api.destroy());
  },
  getUuid() {
    return `${this.key++}`;
  },
};

export default manager;
