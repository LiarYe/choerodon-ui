import { useCallback, useContext, useLayoutEffect, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import classNames from 'classnames';
import Icon from '../icon';
import Dialog, { ModalFuncProps } from './Modal';
import ActionButton, { ActionButtonProps } from './ActionButton';
import { getRuntimeLocale, subscribeRuntimeLocale } from '../locale-provider/utils';
import ConfigContext from '../config-provider/ConfigContext';

export interface ConfirmProps extends ModalFuncProps {
  modalPrefixCls?: string;
}

interface ConfirmDialogProps extends ConfirmProps {
  onCommit: () => void;
  isClosing: () => boolean;
  afterClose?: () => void;
  close: (...args: any[]) => void;
}

const ConfirmDialog = (props: ConfirmDialogProps) => {
  const {
    onCommit,
    prefixCls: customizePrefixCls,
    modalPrefixCls,
    onCancel,
    onOk,
    close,
    zIndex,
    width,
    style,
    type,
    className,
    afterClose,
    visible,
    keyboard,
    okText,
    cancelText,
    okCancel = true,
    iconType,
    okType,
    maskClosable = false,
    title,
    content,
    okButtonProps,
    cancelButtonProps,
    isClosing,
  } = props;
  useLayoutEffect(onCommit, [onCommit]);
  const { getPrefixCls } = useContext(ConfigContext);
  const propOkType = okType || 'primary';
  const prefixCls = getPrefixCls('confirm', customizePrefixCls);
  const propWidth = width || 416;
  const propStyle = style || {};
  const runtimeLocale = useSyncExternalStore(subscribeRuntimeLocale, getRuntimeLocale, getRuntimeLocale).Modal!;
  const propOkText = okText || (okCancel ? runtimeLocale.okText : runtimeLocale.justOkText);
  const propCancelText = cancelText || runtimeLocale.cancelText;
  const classString = classNames(prefixCls, `${prefixCls}-${type}`, className);
  const actionButtonProps: ActionButtonProps = {
    isClosing,
    okProps: {
      buttonProps: okButtonProps,
      text: propOkText,
      type: propOkType,
      actionFn: onOk,
      closeModal: close,
    },
  };
  if (okCancel) {
    actionButtonProps.cancelProps = {
      buttonProps: cancelButtonProps,
      text: propCancelText,
      actionFn: onCancel,
      closeModal: close,
    };
  }

  const handleCancel = useCallback(() => {
    close({ triggerCancel: true });
  }, [close]);

  return (
    <Dialog
      prefixCls={modalPrefixCls}
      className={classString}
      onCancel={handleCancel}
      visible={visible}
      title=""
      transitionName="zoom"
      footer=""
      maskTransitionName="fade"
      maskClosable={maskClosable}
      style={propStyle}
      width={propWidth}
      zIndex={zIndex}
      afterClose={afterClose}
      keyboard={keyboard}
    >
      <div className={`${prefixCls}-body-wrapper`}>
        <div className={`${prefixCls}-body`}>
          {iconType ? <Icon type={iconType} /> : null}
          <span className={`${prefixCls}-title`}>{title}</span>
          <div className={`${prefixCls}-content`}>{content}</div>
        </div>
        <div className={`${prefixCls}-btns`}>
          <ActionButton {...actionButtonProps} />
        </div>
      </div>
    </Dialog>
  );
};

export default function confirm(config: ConfirmProps) {
  const div = document.createElement('div');
  document.body.appendChild(div);

  const root = createRoot(div);
  let committed = false;
  let closing = false;
  let finished = false;
  const onCommit = () => { committed = true; };

  function finish(args: any[]) {
    if (finished) return;
    finished = true;
    // afterClose may run during a React commit. Unmount outside that commit.
    Promise.resolve().then(() => {
      root.unmount();
      div.remove();
      if (args.some(param => param && param.triggerCancel)) {
        config.onCancel?.(...args);
      }
    });
  }

  function close(...args: any[]) {
    if (closing) return;
    closing = true;
    if (!committed) {
      // There is no visible Dialog to deliver an animation callback.
      root.render(null);
      finish(args);
      return;
    }
    renderDialog({ visible: false, afterClose: () => finish(args) });
  }

  function renderDialog(state: Pick<ConfirmDialogProps, 'visible' | 'afterClose'>) {
    const dialogProps = { ...config, close, onCommit, isClosing: () => closing, ...state };
    root.render(<ConfirmDialog {...dialogProps} />);
  }

  renderDialog({ visible: true });

  return {
    destroy: close,
  };
}
