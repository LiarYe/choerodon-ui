import { Component, ReactNode } from 'react';
import { getContext, Symbols } from 'choerodon-ui/shared';
import type { LocaleReceiverContext } from './LocaleReceiver';
import { removeProviderLocale, setProviderLocale } from './utils';

export interface Locale {
  locale: string;
  Pagination?: Record<string, any>;
  Cascader?: Record<string, any>;
  DatePicker?: Record<string, any>;
  TimePicker?: Record<string, any>;
  Calendar?: Record<string, any>;
  Table?: Record<string, any>;
  Modal?: ModalLocale;
  Popconfirm?: Record<string, any>;
  Transfer?: Record<string, any>;
  Select?: Record<string, any>;
  Upload?: Record<string, any>;
  imageCrop?: imageCrop;
  PerformanceTable?: PerformanceTable;
  performanceTable?: PerformanceTable;
  Notification?: NoticeLocale;
  Collapse?: Record<string, any>;
}

export interface ModalLocale {
  okText: string;
  cancelText: string;
  justOkText: string;
}

export interface NoticeLocale {
  total: string;
  message: string;
  closeAll: string;
}

export interface imageCrop {
  editImage: string;
  avatarUploadError: string;
  avatarServerError: string;
  avatarUpload: string;
  avatarReminder: string;
  preview: string;
  reUpload: string;
  imageTooLarge: string;
  imageUploadError: string;
  imageDragHere: string;
  pleaseUpload: string;
  uploadType: string;
  picture: string;
  cancelButton: string;
  saveButton: string;
  changeAvatar: string;
  displayInActualSize: string;
  aspectInputTitle: string;
}

export interface PerformanceTable {
  emptyMessage: string;
  loading: string;
}

export interface LocaleProviderProps {
  locale: Locale;
  children?: ReactNode;
}

export const LocaleContext = getContext<LocaleReceiverContext>(Symbols.LocaleContext, {});

export default class LocaleProvider extends Component<LocaleProviderProps, any> {
  static defaultProps = {
    locale: {},
  };

  getContextValue() {
    const { locale } = this.props;
    return {
      c7nLocale: {
        ...locale,
        exist: true,
      },
    };
  }

  componentDidMount() {
    const { locale } = this.props;
    setProviderLocale(this, locale);
  }

  componentDidUpdate(prevProps: LocaleProviderProps) {
    const { locale } = this.props;
    if (locale !== prevProps.locale) {
      setProviderLocale(this, locale);
    }
  }

  componentWillUnmount() {
    removeProviderLocale(this);
  }

  render() {
    const { children } = this.props;
    return (
      <LocaleContext.Provider value={this.getContextValue()}>
        {children}
      </LocaleContext.Provider>
    );
  }
}
