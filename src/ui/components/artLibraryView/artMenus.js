import platform from '../../../shared/platformAdapter.js';
import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';

const L = localize('art-library-view');
const DIVIDER = { isDivider: true };

export function rootMenu(view, root) {
    const items = [
        platform.canOpenFilesExternally
            && { label: L`Open folder`, action: () => view.openRoot(root) },
        { label: L`Rescan`, action: () => artLibrary.scan(root) },
        { label: L`Organize…`, action: () => view.organizeRoot(root) },
        { label: L`Conversion policy…`, action: () => view.editPolicy(root) },
        DIVIDER,
        { label: L`Remove from library`, action: () => view.removeRoot(root) }
    ];
    return { items: items.filter(Boolean) };
}
