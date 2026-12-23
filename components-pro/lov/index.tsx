import Lov from './Lov';
import ModalProvider from '../modal-provider';
import type { InjectedModal } from '../modal-provider/ModalProvider';

const InjectedLov: InjectedModal<typeof Lov> = ModalProvider.injectModal(Lov);
export default InjectedLov;
