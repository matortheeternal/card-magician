import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { renderTagInput } from './tagField.html.js';
import { artTagGroupLabel } from './artTagGroupLabels.js';

const L = localize('art-tag-field');

export function renderQuickTag(tag, style) {
    return `<sl-tag size="small" data-tag-style="${style}"
            data-suggested-tag="${esc(tag)}" data-click-action="acceptSuggestion">
        <sl-icon-button name="plus-lg" label="${esc(L`Add ${tag}`)}"></sl-icon-button>
        ${escapeHTML(tag)}
    </sl-tag>`;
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
