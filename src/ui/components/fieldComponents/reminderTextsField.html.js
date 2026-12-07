import { esc } from '../../../shared/htmlUtils.js';

const L = localize('reminder-texts-field');

export function fieldHTML(label) {
    return `
        <fieldset>
            <legend>${label}</legend>
            <div class="field-box">
                <div class="reminder-rows"></div>
                <div class="reminder-footer">
                    <sl-button class="add-btn" size="small" variant="success" outline
                               data-click-action="add">
                        <sl-icon slot="prefix" name="plus-lg"></sl-icon>
                        ${L`Add reminder`}
                    </sl-button>
                    <sl-button class="diff-btn" size="small" outline hidden
                               data-click-action="toggleDifferences">
                    </sl-button>
                </div>
            </div>
        </fieldset>
        <sl-dialog label="${esc(L`Remove reminder`)}">
            <sl-select hoist></sl-select>
            <p class="replace-diff" hidden></p>
            <sl-button slot="footer" data-click-action="cancel">
                ${L`Cancel`}
            </sl-button>
            <sl-button slot="footer" variant="danger" data-click-action="apply">
                ${L`Remove reminder`}
            </sl-button>
        </sl-dialog>`;
}

export const rowHTML = `
    <p></p>
    <div class="reminder-controls">
        <sl-select data-role="type" size="small" label="${esc(L`Type`)}"></sl-select>
        <sl-select data-role="form" size="small" label="${esc(L`Form`)}"></sl-select>
    </div>
    <div class="reminder-actions">
        <sl-tooltip content="${esc(L`Edit reminder`)}">
            <sl-icon-button name="pencil" label="${esc(L`Edit reminder`)}"
                            data-click-action="editReminder">
            </sl-icon-button>
        </sl-tooltip>
        <sl-tooltip content="${esc(L`Replace reminder`)}">
            <sl-icon-button name="arrow-left-right" label="${esc(L`Replace reminder`)}"
                            data-click-action="replaceReminder" disabled>
            </sl-icon-button>
        </sl-tooltip>
        <sl-tooltip content="${esc(L`Remove reminder`)}">
            <sl-icon-button name="trash3" label="${esc(L`Remove reminder`)}"
                            data-click-action="removeReminder">
            </sl-icon-button>
        </sl-tooltip>
    </div>
    <small class="reminder-count text-muted"></small>`;
