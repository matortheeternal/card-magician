import ReactiveMenu from './ReactiveMenu.js';
import { editMenu } from './workspaceMenus.js';

const L = localize('card-context-menu');

export default class CardContextMenu extends ReactiveMenu {
    id = 'card-context';
    title = L`Cards`;

    get items() {
        const {
            copy, paste, duplicateCards, moveTo, deleteCards
        } = editMenu.cardCommands;
        return [
            copy,
            paste,
            duplicateCards,
            this.DIVIDER,
            moveTo,
            this.DIVIDER,
            deleteCards,
        ];
    }
}
