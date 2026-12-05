import { clearUnusedSnapshots } from '../../../domain/card/cardClipboard.js';
import ClearableLocation from './ClearableLocation.js';

export default class CardClipboardLocation extends ClearableLocation {
    clear() {
        return clearUnusedSnapshots();
    }
}
