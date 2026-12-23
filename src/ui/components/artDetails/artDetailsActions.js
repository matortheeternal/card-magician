import platform from '../../../shared/platformAdapter.js';
import { esc } from '../../../shared/htmlUtils.js';
import { canCreateArtCards } from '../../../domain/card/artCards.js';
import { createCardsLabel } from '../artLibraryView/artMenus.js';

const L = localize('art-details');

function renderIconButton(action, icon, label) {
    return `<sl-tooltip content="${esc(label)}">
        <sl-icon-button name="${icon}" label="${esc(label)}"
            data-click-action="${action}"></sl-icon-button>
    </sl-tooltip>`;
}

function renderButton(action, label, variant) {
    return `<sl-button size="medium" outline variant="${variant}"
        data-click-action="${action}">${label}</sl-button>`;
}

function imageToolButtons(asset) {
    const external = platform.canOpenFilesExternally;
    return [
        external && renderIconButton('openImage', 'box-arrow-up-right', L`Open`),
        external && renderIconButton('showFolder', 'folder2-open', L`Show in folder`),
        asset.sourceUrl
            && renderIconButton('openSource', 'link-45deg', L`Open source page`),
        external && renderIconButton('reverseSearch', 'search', L`Search Google Lens`)
    ].filter(Boolean);
}

export function renderImageTools(asset) {
    const buttons = imageToolButtons(asset);
    if (!buttons.length) return '';
    return `<nav aria-label="${esc(L`Image actions`)}">${buttons.join('')}</nav>`;
}

export function renderFooterActions(count) {
    const createCards = canCreateArtCards(activeGame)
        ? renderButton('createCards', createCardsLabel(count), 'success')
        : '';
    return (
        `${createCards}
        ${renderButton('hide', L`Hide`, 'warning')}
        ${renderButton('trash', L`Move to trash`, 'danger')}`
    );
}
