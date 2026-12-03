import { Component, ReactNode, Ref } from 'react';
import { mergeRefs } from '../_util/useMergedRef';
import Button from '../button';
import { ButtonType, ButtonProps } from '../button/Button';

export interface CommonButtonProps {
  type?: ButtonType;
  actionFn?: (...args: any[]) => any | PromiseLike<any>;
  closeModal: Function;
  text?: ReactNode;
  buttonProps?: ButtonProps & { ref?: Ref<Button> };
}

export interface ActionButtonProps {
  isClosing: () => boolean;
  okProps: CommonButtonProps;
  cancelProps?: CommonButtonProps;
  autoFocus?: boolean;
}

export interface ActionButtonState {
  loading: boolean;
}

export default class ActionButton extends Component<ActionButtonProps, ActionButtonState> {
  private firstButton: Button | null;

  private saveFirstButton = (node: Button | null) => { this.firstButton = node; };

  timeoutId: number;

  constructor(props: ActionButtonProps) {
    super(props);
    this.state = {
      loading: false,
    };
  }

  componentDidMount() {
    const { autoFocus } = this.props;
    if (autoFocus) {
      this.timeoutId = window.setTimeout(() => this.firstButton?.element?.focus());
    }
  }

  componentWillUnmount() {
    clearTimeout(this.timeoutId);
  }

  onClick = (props: CommonButtonProps) => {
    const { isClosing } = this.props;
    if (isClosing()) return;
    const { actionFn, closeModal } = props;
    if (actionFn) {
      let ret;
      if (actionFn.length) {
        ret = actionFn(closeModal);
      } else {
        ret = actionFn();
        if (!ret) {
          closeModal();
        }
      }
      if (ret && ret.then) {
        this.setState({ loading: true });
        ret.then(
          (...args: any[]) => {
            // It's unnecessary to set loading=false, for the Modal will be unmounted after close.
            // this.setState({ loading: false });
            closeModal(...args);
          },
          () => {
            this.setState({ loading: false });
          },
        );
      }
    } else {
      closeModal();
    }
  };

  render() {
    const { okProps, cancelProps } = this.props;
    const { loading } = this.state;
    const cancelButton = cancelProps && (
      <Button
        {...cancelProps.buttonProps}
        ref={mergeRefs(this.saveFirstButton, cancelProps.buttonProps?.ref)}
        type={cancelProps.type}
        disabled={loading}
        onClick={() => {
          this.onClick(cancelProps);
        }}
      >
        {cancelProps.text}
      </Button>
    );
    return (
      <>
        {cancelButton}
        <Button
          {...okProps.buttonProps}
          ref={cancelProps ? okProps.buttonProps?.ref : mergeRefs(this.saveFirstButton, okProps.buttonProps?.ref)}
          loading={loading}
          type={okProps.type}
          onClick={() => {
            this.onClick(okProps);
          }}
        >
          {okProps.text}
        </Button>
      </>
    );
  }
}
