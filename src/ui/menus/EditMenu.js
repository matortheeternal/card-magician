import { registerHotkey } from '../systems/hotkeyBindings.js';
import ReactiveMenu from './ReactiveMenu.js';
import { executeAction } from '../systems/actionSystem.js';
import { openModal } from '../modals/modalManager.js';
import { getAvailableLocales, prepareSchema } from '../../shared/localize.js';
import { getMoveTargets } from '../../domain/projects/moveTargets.js';
import * as historySystem from '../systems/historySystem.js';

const L = localize('title-bar');

const copy = registerHotkey(
    'editing', 'copy', () => L`Copy`, 'Ctrl+C',
    () => executeAction('copy')
);
const paste = registerHotkey(
    'editing', 'paste', () => L`Paste`, 'Ctrl+V',
    () => executeAction('paste')
);
const deleteCards = registerHotkey(
    'editing', 'delete-selected-cards', () => L`Delete Cards`, 'Delete',
    () => executeAction('delete-selected-cards')
);
const duplicateCards = registerHotkey(
    'editing', 'duplicate-selected-cards', () => L`Duplicate Cards`, 'Ctrl+D',
    () => executeAction('duplicate-selected-cards')
);
const undo = registerHotkey('editing', 'undo', () => L`Undo`, 'Ctrl+Z', () => {
    log('user').info('Undo');
    historySystem.undo();
});
const redo = registerHotkey('editing', 'redo', () => L`Redo`, 'Ctrl+Shift+Z', () => {
    log('user').info('Redo');
    historySystem.redo();
});
const addCard = registerHotkey(
    'editing', 'add-card', () => L`Add Card`, 'Ctrl+Enter',
    () => executeAction('add-card')
);
const automate = registerHotkey(
    'editing', 'automate', () => L`Bulk Edit…`, 'Ctrl+M',
    () => openModal('cm-bulk-edit-modal')
);
const filter = registerHotkey(
    'editing', 'toggle-filter', () => L`Filter`, 'Ctrl+F',
    () => executeAction('toggle-filter')
);
const buildFilter = registerHotkey(
    'editing', 'build-filter', () => L`Build filter`, 'Ctrl+Shift+F',
    () => openModal('cm-build-filter-modal')
);

const moveText = localize('card-context-menu');

function moveSelectedCards(filePath) {
    return executeAction('move-selected-cards', filePath);
}

function chooseProject() {
    openModal('cm-choose-project-modal', {
        title: moveText`Move cards to project`,
        confirmLabel: moveText`Move`,
        callback: moveSelectedCards
    });
}

export default class EditMenu extends ReactiveMenu {
    id = 'edit';
    title = L`Edit`;

    get moveToItems() {
        const items = getMoveTargets().map(target =>
            this.menuItem(target.label, () => moveSelectedCards(target.filePath)));
        if (items.length) items.push(this.DIVIDER);
        items.push(this.menuItem(moveText`Choose project…`, chooseProject));
        return items;
    }

    get cardCommands() {
        return {
            copy: this.hotkeyItem(copy),
            paste: this.hotkeyItem(paste),
            deleteCards: this.hotkeyItem(deleteCards),
            duplicateCards: this.hotkeyItem(duplicateCards),
            moveTo: {
                ...this.menuItemGroup(moveText`Move to`, () => this.moveToItems),
                desktopOnly: true,
            },
        };
    }

    get items() {
        const { copy, paste, deleteCards, duplicateCards, moveTo } = this.cardCommands;
        return [
            this.hotkeyItem(undo),
            this.hotkeyItem(redo),
            this.DIVIDER,
            copy,
            paste,
            this.DIVIDER,
            this.hotkeyItem(addCard),
            deleteCards,
            duplicateCards,
            moveTo,
            this.hotkeyItem(automate),
            this.menuItem(L`Automate…`, () => openModal('cm-automate-modal')),
            this.menuItem(
                L`Apply tag suggestions`,
                () => openModal('cm-tag-suggestions-modal')
            ),
            this.DIVIDER,
            this.hotkeyItem(filter),
            this.hotkeyItem(buildFilter),
            this.DIVIDER,
            this.menuItem(L`Localization`, async () => {
                await prepareSchema();
                const locales = await getAvailableLocales();
                openModal('cm-edit-locales-modal', {
                    locales,
                    selectedLocale: locales[0]
                });
            }),
        ];
    }
}
