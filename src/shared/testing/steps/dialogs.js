import { eventually } from '../testUtils.js';

export async function dismissDialog() {
    const dialog = await eventually(() => {
        return document.querySelector('ltc-dialog.service-dialog[open]');
    });
    const message = dialog.querySelector('.dialog-message').textContent;
    dialog.querySelector('[data-slot="footer"] ltc-button').click();
    return message;
}
