import ExtensionAction from './ExtensionAction.js';
import { selectRelease } from '../../../domain/extensions/extensionMetadata.js';
import {
    chooseDownloadDestination, downloadExtension
} from '../../../domain/extensions/extensionService.js';

const L = localize('extensions');

export default class DownloadExtension extends ExtensionAction {
    static action = 'download';

    prepare() {
        this.release = selectRelease(this.releases);
        if (!this.release) throw new Error(L`No compatible release is available.`);
    }

    async confirm() {
        this.destination = await chooseDownloadDestination(this.row, this.release);
        return !!this.destination;
    }

    async apply() {
        this.onStatus(L`Downloading ${this.row.id}…`);
        await downloadExtension(this.row, this.release, this.destination);
    }

    get completionMessage() {
        return L`Saved ${this.destination}`;
    }
}
