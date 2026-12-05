import platform from '../../../shared/platformAdapter.js';
import StorageLocation from './StorageLocation.js';

const L = localize('storage-settings');

export default class ClearableLocation extends StorageLocation {
    get action() {
        return {
            label: L`Clear`,
            variant: 'danger',
            perform: () => this.clear()
        };
    }

    async clear() {
        await platform.rmrf(await this.path());
    }
}
