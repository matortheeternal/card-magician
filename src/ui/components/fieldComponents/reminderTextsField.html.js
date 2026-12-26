import { esc } from '../../../shared/htmlUtils.js';

const L = localize('reminder-texts-field');

export function fieldHTML(label) {
    return `
        <fieldset>
            <legend>${label}</legend>
            <div class="field-box">
                <div class="reminder-rows"></div>
                <div class="reminder-footer">
                    <ltc-button class="add-btn" size="small" variant="outline"
                               color="success" data-click-action="add">
                        <ltc-icon data-slot="prefix" name="plus-lg"></ltc-icon>
                        ${L`Add reminder`}
                    </ltc-button>
                    <ltc-button class="diff-btn" size="small" variant="outline" hidden
                               data-click-action="toggleDifferences">
                    </ltc-button>
                </div>
            </div>
        </fieldset>
        <ltc-dialog label="${esc(L`Remove reminder`)}">
            <ltc-select></ltc-select>
            <p class="replace-diff" hidden></p>
            <ltc-button data-slot="footer" data-click-action="cancel">
                ${L`Cancel`}
            </ltc-button>
            <ltc-button data-slot="footer" color="danger" data-click-action="apply">
                ${L`Remove reminder`}
            </ltc-button>
        </ltc-dialog>`;
}

export const rowHTML = `
    <p></p>
    <div class="reminder-controls">
        <ltc-select data-role="type" size="small" label="${esc(L`Type`)}"></ltc-select>
        <ltc-select data-role="form" size="small" label="${esc(L`Form`)}"></ltc-select>
    </div>
    <div class="reminder-actions">
        <ltc-tooltip content="${esc(L`Edit reminder`)}">
            <ltc-button variant="icon" aria-label="${esc(L`Edit reminder`)}"
                        data-click-action="editReminder">
                <ltc-icon name="pencil"></ltc-icon>
            </ltc-button>
        </ltc-tooltip>
        <ltc-tooltip content="${esc(L`Replace reminder`)}">
            <ltc-button variant="icon" aria-label="${esc(L`Replace reminder`)}"
                        data-click-action="replaceReminder" disabled>
                <ltc-icon name="arrow-left-right"></ltc-icon>
            </ltc-button>
        </ltc-tooltip>
        <ltc-tooltip content="${esc(L`Remove reminder`)}">
            <ltc-button variant="icon" aria-label="${esc(L`Remove reminder`)}"
                        data-click-action="removeReminder">
                <ltc-icon name="trash3"></ltc-icon>
            </ltc-button>
        </ltc-tooltip>
    </div>
    <small class="reminder-count text-muted"></small>`;
