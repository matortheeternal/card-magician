import { escapeHTML } from '../../shared/htmlUtils.js';
import { hotkeyBindings } from '../systems/hotkeyBindings.js';

const L = localize('hotkey-settings');
const groups = [
    ['project', () => L`Project`],
    ['editing', () => L`Editing`],
    ['cards', () => L`Card navigation and editor`],
    ['export', () => L`Export`],
];

function renderRow({ id, label }) {
    return `
        <tr data-binding-id="${id}">
            <th scope="row" id="label-${id}">${escapeHTML(label)}</th>
            <td><div class="shortcut-list"></div></td>
            <td>
                <ltc-dropdown placement="bottom-end">
                    <button type="button" data-slot="trigger" id="actions-${id}"
                        aria-labelledby="actions-${id} label-${id}">
                        <span class="sr-only">${L`Shortcut actions for`}</span>
                        <span aria-hidden="true">⋮</span>
                    </button>
                    <ltc-menu></ltc-menu>
                </ltc-dropdown>
            </td>
        </tr>
    `;
}

function renderGroup(group, title) {
    const rows = [...hotkeyBindings.values()]
        .filter(binding => binding.group === group)
        .map(binding => ({ id: binding.id, label: binding.label() }))
        .sort((left, right) => left.label.localeCompare(right.label));
    if (!rows.length) return '';
    return `
        <ltc-details open>
            <span data-slot="summary"
                id="hotkey-group-${group}">${escapeHTML(title())}</span>
            <table aria-labelledby="hotkey-group-${group}">
                <tbody>${rows.map(renderRow).join('')}</tbody>
            </table>
        </ltc-details>
    `;
}

export function renderHotkeyGroups() {
    return `
        <div class="hotkey-groups">
            ${groups.map(([group, title]) => renderGroup(group, title)).join('')}
        </div>
    `;
}
