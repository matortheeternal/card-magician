import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { tagStyle } from '../../../domain/game/tagManager.js';

const L = localize('tag-field');

export function renderTagSuggestion(tag) {
    return (
        `<ltc-tag size="small" data-tag-style="${tagStyle(tag)}"
                data-suggested-tag="${esc(tag)}">
            <ltc-button data-slot="prefix" variant="icon"
                data-click-action="acceptSuggestion"
                aria-label="${esc(L`Add suggested tag ${tag}`)}">
                <ltc-icon name="plus-lg"></ltc-icon>
            </ltc-button>
            ${escapeHTML(tag)}
            <ltc-button data-slot="suffix" variant="icon"
                data-click-action="dismissSuggestion"
                aria-label="${esc(L`Dismiss suggested tag ${tag}`)}">
                <ltc-icon name="x-lg"></ltc-icon>
            </ltc-button>
        </ltc-tag>`
    );
}

export function renderTagInput(label) {
    return `
        <label class="form-control__label">${label}</label>
        <div class="input">
            <div class="active-tags"></div>
            <ltc-tooltip>
                <button class="inherited-toggle" type="button" hidden
                        data-click-action="toggleInherited">
                    <ltc-icon name="chevron-right"></ltc-icon>
                    <span></span>
                </button>
            </ltc-tooltip>
            <div class="inherited-tag-items" hidden></div>
            <ltc-popup
                placement="bottom-start"
                shift
                shift-padding="22"
                auto-size="vertical"
                auto-size-padding="5">
                <input data-slot="anchor" type="text"
                    placeholder="${esc(L`Add tag...`)}" />
                <div class="menu"></div>
            </ltc-popup>
        </div>`;
}

function renderSuggestionArea() {
    return `
        <div class="tag-suggestions" role="group" hidden
             aria-label="${esc(L`Tag suggestions`)}">
            <span class="tag-suggestion-label">${L`Suggestions`}</span>
            <span class="tag-suggestion-items"></span>
            <ltc-button size="small" variant="text" hidden
                       data-click-action="toggleSuggestions"></ltc-button>
        </div>`;
}

export default function renderTagField(label) {
    return renderTagInput(label) + renderSuggestionArea();
}
