import React, {
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import noop from 'lodash/noop';
import ModalContainer, { ModalContainerProps, ModalContainerClass } from '../modal-container/ModalContainer';
import Modal, { ModalProps } from '../modal/Modal';
import ModalContext, { ModalContextValue } from './ModalContext';

export interface ModalProviderProps extends ModalContainerProps {
  children?: ReactNode;
}

const ModalProvider = (props: ModalProviderProps) => {
  const { location: contextLocation } = useContext(ModalContext);
  const { location = contextLocation, children, getContainer } = props;
  const ref = useRef<ModalContainerClass | null>(null);
  const prepareToOpen = useMemo<(ModalProps & { children })[]>(
    () => [] as (ModalProps & { children })[],
  [],
  );

  const open = useCallback((modalProps: ModalProps & { children }) => {
    const container = ref.current;
    if (container) {
      const close = async (destroy?: boolean) => {
        const { onClose = noop } = modalProps;
        if ((await onClose()) !== false) {
          if (destroy) {
            container.close({ key: modalProps.key, destroyOnClose: true });
          } else {
            container.close({ key: modalProps.key });
          }
        }
      };

      const show = () => {
        container.open(modalProps);
      };

      const update = newProps => {
        // 多次 update 场景, 保留上次更新 props
        modalProps = { ...modalProps, ...newProps };
        container.update(modalProps);
      };

      modalProps = {
        close,
        update,
        ...Modal.defaultProps as ModalProps,
        ...modalProps,
      };
      container.open(modalProps);

      return {
        close,
        open: show,
        update,
      };
    }
    prepareToOpen.push(modalProps);
  }, []);

  useEffect(() => {
    if (ref.current) {
      prepareToOpen.forEach(prepare => open(prepare));
    }
  }, [ref, open]);

  const context = {
    open,
    location,
  };

  return (
    <ModalContext.Provider value={context}>
      <ModalContainer ref={ref} location={location} getContainer={getContainer} />
      {children}
    </ModalContext.Provider>
  );
};

export const useModal = (): ModalContextValue => {
  return useContext(ModalContext);
};

type InjectedModalProps<Target extends React.ComponentType<any>> = Omit<React.ComponentPropsWithRef<Target>, 'Modal'>;

export type InjectedModal<Target extends React.ComponentType<any>> = React.ForwardRefExoticComponent<
  React.PropsWithoutRef<InjectedModalProps<Target>> & React.RefAttributes<React.ComponentRef<Target>>
> & Omit<Target, never> & (Target extends React.ComponentClass<any>
  ? (new (props: InjectedModalProps<Target>) => { props: Readonly<InjectedModalProps<Target>> }) & Target
  : unknown);

export const injectModal = <Target extends React.ComponentType<any>>(Target: Target): InjectedModal<Target> => {
  type Props = React.ComponentPropsWithRef<Target>;
  const Component: React.ComponentType<Props & { Modal: ModalContextValue }> = Target;
  const Hoc = React.forwardRef<React.ComponentRef<Target>, Omit<Props, 'Modal'>>((props, ref) => {
    const modal = useModal();
    return <Component {...({ ref, ...props, Modal: modal } as Props & { Modal: ModalContextValue })} />;
  });

  Hoc.displayName = `${Target.displayName || Target.name || 'Anonymous'}-with-inject-modal`;

  // Legacy TypeScript decorators require the replacement to retain the class signature.
  return Object.assign(Hoc, Target) as InjectedModal<Target>;
};

ModalProvider.displayName = 'ModalProvider';

ModalProvider.useModal = useModal;

ModalProvider.injectModal = injectModal;

export default ModalProvider;
