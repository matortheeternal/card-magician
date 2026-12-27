import { escapeHTML } from '../../../shared/htmlUtils.js';

export function helpTextSlot(text) {
    if (!text) return '';
    return `<span data-slot="help-text">${escapeHTML(text)}</span>`;
}
