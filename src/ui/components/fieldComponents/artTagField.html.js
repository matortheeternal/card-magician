import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { renderTagInput } from './tagField.html.js';
import { artTagGroupLabel } from './artTagGroupLabels.js';

const L = localize('art-tag-field');

export function renderQuickTag(tag, style) {
    return `<ltc-tag size="small" data-tag-style="${style}"
            data-suggested-tag="${esc(tag)}" data-click-action="acceptSuggestion">
        <ltc-button data-slot="prefix" variant="icon"
            aria-label="${esc(L`Add ${tag}`)}">
            <ltc-icon name="plus-lg"></ltc-icon>
        </ltc-button>
        ${escapeHTML(tag)}
    </ltc-tag>`;
}

export function renderQuickTagGroup(id, chips) {
    return `<section aria-label="${esc(artTagGroupLabel(id))}">
        <small class="text-muted">${artTagGroupLabel(id)}</small>
        <span>${chips.join('')}</span>
    </section>`;
}

export default function renderArtTagField(label) {
    return `${renderTagInput(label)}<div class="quick-tags"></div>`;
}
