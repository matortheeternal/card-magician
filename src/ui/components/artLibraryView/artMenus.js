import platform from '../../../shared/platformAdapter.js';
import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';
import { canCreateArtCards } from '../../../domain/card/artCards.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';

const L = localize('art-library-view');
const DIVIDER = { isDivider: true };

function isStrayDivider(item, index, items) {
    const last = index === 0 || index === items.length - 1;
    return item.isDivider && (last || items[index - 1].isDivider);
}

function menuOf(items) {
    const present = items.filter(Boolean);
    return { items: present.filter((item, i) => !isStrayDivider(item, i, present)) };
}

export function rootMenu(view, root) {
    const items = [
        platform.canOpenFilesExternally
            && { label: L`Open folder`, action: () => view.openRoot(root) },
        { label: L`Rescan`, action: () => artLibrary.scan(root) },
        {
            label: L`Find credits…`,
            action: () => view.findCredits(artLibrary.assetsOf(root))
        },
        { label: L`Organize…`, action: () => view.organizeRoot(root) },
        { label: L`Conversion policy…`, action: () => view.editPolicy(root) },
        DIVIDER,
        { label: L`Remove from library`, action: () => view.removeRoot(root) }
    ];
    return menuOf(items);
}

export function createCardsLabel(count) {
    return count === 1 ? L`Create card` : L`Create ${count} cards`;
}

function singleItems(view, asset) {
    const external = platform.canOpenFilesExternally;
    return [
        external && { label: L`Open`, action: () => view.openFile(asset.filePath()) },
        external && { label: L`Show in folder`, action: () => view.showFolder(asset) },
        asset.sourceUrl
            && { label: L`Open source page`, action: () => view.openSource(asset) },
        external
            && { label: L`Search Google Lens…`, action: () => view.reverseSearch(asset) }
    ];
}

function moveTargetLabel(root, primary) {
    return escapeHTML(root === primary ? L`${root.name} (primary)` : root.name);
}

function moveToMenu(view, assets) {
    const primary = artLibrary.primaryRootOf(activeProject);
    const targets = artLibrary.moveTargetsFor(activeProject)
        .filter(root => assets.some(asset => asset.root !== root));
    if (!targets.length) return null;
    const items = targets.map(root => ({
        label: moveTargetLabel(root, primary),
        action: () => view.moveAssets(assets, root)
    }));
    return { label: L`Move to`, value: 'moveTo', items };
}

export function selectionMenu(view, assets) {
    const single = assets.length === 1 ? assets[0] : null;
    const items = [
        canCreateArtCards(activeGame) && {
            label: createCardsLabel(assets.length), action: () => view.createCards()
        },
        ...single ? singleItems(view, single) : [],
        DIVIDER,
        moveToMenu(view, assets),
        { label: L`Find credits…`, action: () => view.findCredits(assets) },
        { label: L`Convert…`, action: () => view.convertSelection() },
        DIVIDER,
        { label: L`Hide`, action: () => view.hideSelection() },
        single?.folder && { label: L`Hide folder`, action: () => view.hideFolder() },
        { label: L`Move to trash`, action: () => view.trashSelection() }
    ];
    return menuOf(items);
}
