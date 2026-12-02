import isPromise from 'is-promise';
import noop from 'lodash/noop';

export type NotificationPlacement = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';

export interface ConfigProps<P = NotificationPlacement> {
  top: number;
  bottom: number;
  duration: number | ((type?: string) => number);
  placement: P;
  getContainer?: () => HTMLElement;
  maxCount?: number;
  foldCount?: number;
  icons: {
    success: string;
    info: string;
    error: string;
    warning: string;
    loading: string;
  };
}

export interface NotificationInterface {
  notice(noticeProps);

  removeNotice(key: string);

  destroy();
}

export type NotificationInstance = NotificationInterface | Promise<NotificationInterface>;

export function withNotificationInstance(instance: NotificationInstance, run: (api: NotificationInterface) => void, onReject: () => void = noop): void {
  if (isPromise<NotificationInterface, NotificationInterface>(instance)) {
    instance.then(run, onReject);
  } else {
    run(instance);
  }
}

const now = Date.now();

let seed = 0;

export interface NotificationManagerType {
  config: ConfigProps,

  instances: Map<string, NotificationInstance>;

  forget(cacheKey: string, instance: NotificationInstance): void;

  remove(key: string);

  clear();

  getUuid(): string;
}

const manager: NotificationManagerType = {
  config: {
    duration: 4.5,
    top: 24,
    bottom: 24,
    placement: 'topRight',
    icons: {
      success: 'check',
      info: 'info',
      error: 'error',
      warning: 'warning',
      loading: 'loading',
    },
  },
  instances: new Map<string, NotificationInstance>(),
  forget(cacheKey, instance) {
    if (this.instances.get(cacheKey) === instance) this.instances.delete(cacheKey);
  },
  remove(this: NotificationManagerType, key: string) {
    this.instances.forEach((instance, cacheKey) => withNotificationInstance(instance, api => api.removeNotice(key), () => this.forget(cacheKey, instance)));
  },
  clear(this: NotificationManagerType) {
    const previous = Array.from(this.instances.values());
    this.instances.clear();
    previous.forEach(instance => withNotificationInstance(instance, api => api.destroy()));
  },
  getUuid() {
    return `c7nNotification_${now}_${seed++}`;
  },
};

export default manager;
