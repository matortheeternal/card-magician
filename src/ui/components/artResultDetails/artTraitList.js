import { escapeHTML } from '../../../shared/htmlUtils.js';

const L = localize('art-result-details');

const GROUP_LABELS = {
    colors: () => L`Colors`,
    types: () => L`Types`,
    subtypes: () => L`Subtypes`,
    tags: () => L`Tags`,
    quality: () => L`Quality`
};

function renderTrait({ label, score }) {
    return `<ltc-tag size="small" pill>${escapeHTML(label)}
        <small class="text-muted">${Math.round(score * 100)}%</small>
    </ltc-tag>`;
}

function renderGroup({ id, traits }) {
    return `<dt class="text-muted">${GROUP_LABELS[id]()}</dt>
        <dd>${traits.map(renderTrait).join('')}</dd>`;
}

export function renderTraits(groups) {
    return groups.map(renderGroup).join('');
}
