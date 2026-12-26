import { esc, escapeHTML } from '../../../shared/htmlUtils.js';

function extensionLabel(row, id) {
    return String(row?.metadata?.label || row?.metadata?.name || id);
}

export function renderExtensionLink(id, row) {
    const label = escapeHTML(extensionLabel(row, id));
    if (!row) return `<span title="${esc(id)}">${label}</span>`;
    return (
        `<ltc-button variant="text" size="small" title="${esc(id)}"
            data-click-action="reveal" data-extension-id="${esc(id)}">
            ${label}
        </ltc-button>`
    );
}
