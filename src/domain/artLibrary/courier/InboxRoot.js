import platform from '../../../shared/platformAdapter.js';
import LibraryRoot from '../LibraryRoot.js';
import CourierSidecar from './CourierSidecar.js';

const L = localize('art-courier');
const INBOX_ID = 'art-courier-inbox';

async function readSidecar(asset) {
    const sidecarPath = CourierSidecar.sidecarPathOf(await asset.filePath());
    if (!await platform.checkFileExists(sidecarPath)) return null;
    return CourierSidecar.parse(await platform.readFile(sidecarPath));
}

export default class InboxRoot extends LibraryRoot {
    static ID = INBOX_ID;

    isInbox = true;

    constructor(folder) {
        super({ id: INBOX_ID, path: folder, name: L`Inbox` });
    }

    async prepare() {
        try {
            await platform.createDirectory(this.path);
        } catch (error) {
            const message = `Could not create the inbox folder ${this.path}`;
            log('art-library').warn(message, error);
        }
    }

    async creditsFor(asset) {
        const sidecar = await readSidecar(asset);
        return sidecar?.credits ?? {};
    }
}
