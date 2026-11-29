import { eventually, waitForCardUpdates } from '../testUtils.js';

function cardRowElement(card) {
    const listView = document.querySelector('cm-card-list cm-list-view');
    const index = listView.activeRows.findIndex(row => row.original === card);
    return listView.querySelector(`tbody tr[data-row-index="${index}"]`);
}

function contextMenuItems() {
    return [...document.querySelectorAll('cm-context-menu sl-menu-item')];
}

function itemLabel(item) {
    return item.querySelector('.menu-item > div').textContent.trim();
}

export async function openCardContextMenu(card) {
    const row = cardRowElement(card);
    const { left, top } = row.getBoundingClientRect();
    row.dispatchEvent(new MouseEvent('contextmenu', {
        bubbles: true, cancelable: true, clientX: left + 5, clientY: top + 5
    }));
    await eventually(() => document.querySelector('cm-context-menu sl-popup[active]'));
}

export function clickContextMenuItem(label) {
    const item = contextMenuItems().find(candidate => itemLabel(candidate) === label);
    expect(item).withContext(`context menu item ${label}`).toBeDefined();
    item.click();
}

export function clickFirstMoveTarget() {
    const moveTo = contextMenuItems().find(item => itemLabel(item) === 'Move to');
    moveTo.querySelector('sl-menu-item').click();
}

export async function submitProjectChooser(filePath) {
    const modal = await eventually(() => {
        return document.querySelector('cm-choose-project-modal');
    });
    modal.pathInput.value = filePath;
    modal.pathInput.dispatchEvent(new Event('sl-input', { bubbles: true }));
    await modal.confirmButton.updateComplete;
    modal.confirmButton.click();
    await waitForCardUpdates();
}
