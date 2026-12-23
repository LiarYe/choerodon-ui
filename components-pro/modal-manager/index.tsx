import { ModalManager as sharedModalManager } from 'choerodon-ui/shared';
import type { ConfigContextValue } from 'choerodon-ui/lib/config-provider/ConfigContext';
import type {
  IModalContainer as SharedModalContainer,
  ModalContainerState as SharedModalContainerState,
  ModalManagerType as SharedModalManagerType,
} from 'choerodon-ui/shared/modal-manager';
import type { ModalProps } from '../modal/Modal';

export { DrawerOffsets, MousePosition } from 'choerodon-ui/shared/modal-manager';
export type ModalContainerState = SharedModalContainerState<ModalProps>;
export type IModalContainer = SharedModalContainer<ModalProps, ConfigContextValue>;
export type ModalManagerType = SharedModalManagerType<ModalProps, ConfigContextValue>;

const ModalManager: ModalManagerType = sharedModalManager;
export default ModalManager;
