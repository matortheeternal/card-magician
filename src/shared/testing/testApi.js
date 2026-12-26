import { eventually } from './testUtils.js';
import { useGame } from './gameFixture.js';

/**
 * Include the mouse events components use to distinguish clicks from drags.
 *
 * @param {HTMLElement | null} element
 * @return Promise<void>
 */
async function click(element) {
    if (!element) throw new Error('Cannot click a missing control');
    await Promise.resolve();
    element.dispatchEvent(new MouseEvent('mousedown', {
        bubbles: true, composed: true, button: 0
    }));
    element.dispatchEvent(new MouseEvent('mouseup', {
        bubbles: true, composed: true, button: 0
    }));
    element.click();
}

/**
 * Open the Settings workspace tab.
 *
 * @returns {Promise<HTMLElement>}
 */
async function openSettings() {
    await click(document.querySelector('#workspace-tabs ltc-tab[value="settings"]'));
    const panel = document.querySelector('ltc-view[value="settings"]');
    await eventually(() => panel.active);
    return panel.querySelector('cm-settings-workspace');
}

/**
 * Switch back to Cards if Settings is open.
 *
 * @return Promise<void>
 */
async function closeSettings() {
    const panel = document.querySelector('ltc-view[value="settings"]');
    if (!panel?.active) return;
    await click(document.querySelector('#workspace-tabs ltc-tab[value="cards"]'));
    await eventually(() => !panel.active);
}

window.cmTest = Object.freeze({
    eventually, click, openSettings, closeSettings, useGame
});
