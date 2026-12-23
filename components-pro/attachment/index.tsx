import Attachment from './Attachment';
import Dragger from './Dragger';
import ModalProvider from '../modal-provider';
import type { InjectedModal } from '../modal-provider/ModalProvider';

Attachment.Dragger = Dragger;

const InjectedAttachment: InjectedModal<typeof Attachment> = ModalProvider.injectModal(Attachment);
export default InjectedAttachment;
