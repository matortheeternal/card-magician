import { esc, escapeHTML } from '../../../shared/htmlUtils.js';

function renderBadge({ variant, label }) {
    return `<ltc-badge color="${esc(variant)}">${escapeHTML(label)}</ltc-badge>`;
}

function renderDetails(change) {
    if (!change.details) return '';
    return `<small>${escapeHTML(change.details)}</small>`;
}

function checkboxState(change) {
    const states = [];
    if (change.checked) states.push('checked');
    if (!change.selectable) states.push('disabled');
    return states.join(' ');
}

export function renderExtensionChangeRow(change, index) {
    const tooltip = esc(escapeHTML(change.tooltip));
    const unavailable = change.isUnavailable ? 'data-unavailable' : '';
    return (
        `<article ${unavailable} title="${tooltip}">
            <ltc-checkbox data-change-index="${index}" ${checkboxState(change)}
                aria-description="${tooltip}">
                <strong>${escapeHTML(change.name)}</strong>
                ${renderDetails(change)}
            </ltc-checkbox>
            ${change.badges.map(renderBadge).join('')}
            ${change.renderActions(index)}
        </article>`
    );
}
