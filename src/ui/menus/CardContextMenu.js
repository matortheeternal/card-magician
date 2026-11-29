import ReactiveMenu from './ReactiveMenu.js';
import { executeAction } from '../systems/actionSystem.js';
import { openModal } from '../modals/modalManager.js';
import { getMoveTargets } from '../../domain/projects/moveTargets.js';

const L = localize('card-context-menu');

function moveSelectedCards(filePath) {
    return executeAction('move-selected-cards', filePath);
}

export default class CardContextMenu extends ReactiveMenu {
    id = 'card-context';
    title = L`Cards`;

    constructor() {
        super();
        this.createMoveTargetItem = this.createMoveTargetItem.bind(this);
    }

    createMoveTargetItem(target) {
        return this.menuItem(target.label, '', () => moveSelectedCards(target.filePath));
    }

    chooseProject() {
        openModal('cm-choose-project-modal', {
            title: L`Move cards to project`,
            confirmLabel: L`Move`,
            callback: moveSelectedCards
        });
    }

    get moveToItems() {
        const items = getMoveTargets().map(this.createMoveTargetItem);
        if (items.length) items.push(this.DIVIDER);
        items.push(this.menuItem(L`Choose project…`, '', () => this.chooseProject()));
        return items;
    }

    get items() {
        return [
            this.hintedMenuItem(L`Copy`, L`Ctrl+C`, () => executeAction('copy')),
            this.hintedMenuItem(L`Paste`, L`Ctrl+V`, () => executeAction('paste')),
            this.hintedMenuItem(
                L`Duplicate Cards`,
                L`Ctrl+D`,
                () => executeAction('duplicate-selected-cards')
            ),
            this.DIVIDER,
            this.menuItemGroup(L`Move to`, () => this.moveToItems),
            this.DIVIDER,
            this.hintedMenuItem(
                L`Delete Cards`,
                L`Delete`,
                () => executeAction('delete-selected-cards')
            ),
        ];
    }
}
