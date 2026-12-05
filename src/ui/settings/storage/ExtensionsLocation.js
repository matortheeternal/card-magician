import { executeAction } from '../../systems/actionSystem.js';
import StorageLocation from './StorageLocation.js';

const L = localize('storage-settings');

export default class ExtensionsLocation extends StorageLocation {
    get action() {
        return {
            label: L`Manage Extensions`,
            variant: 'default',
            perform: () => executeAction('open-settings', 'cm-extension-settings')
        };
    }
}
