import { esc, escapeHTML } from '../../../shared/htmlUtils.js';

const L = localize('type-line');

function chipClasses(item) {
    const classes = ['type-chip'];
    if (item.active) classes.push('active');
    if (item.suggested && !item.active) classes.push('suggested');
    if (item.dimmed) classes.push('dimmed');
    if (item.subtle) classes.push('subtle');
    return classes.join(' ');
}

function renderChip(item, sectionIndex, itemIndex) {
    return (
        `<button type="button" class="${chipClasses(item)}" `
        + `data-section="${sectionIndex}" data-index="${itemIndex}">`
        + `${escapeHTML(item.label)}</button>`
    );
}

function renderSection(section, sectionIndex) {
    const chips = section.items
        .map((item, itemIndex) => renderChip(item, sectionIndex, itemIndex))
        .join('');
    return (
        `<div class="type-line-section" data-section-id="${esc(section.id)}">`
        + `<span class="type-line-section-label">${escapeHTML(section.label)}</span>`
        + `<div class="type-line-chips">${chips}</div>`
        + '</div>'
    );
}

export function renderTypeLineBar(sections, { canExpand, expanded }) {
    const sectionsHTML = sections.map(renderSection).join('');
    if (!canExpand) return sectionsHTML;
    const label = escapeHTML(expanded ? L`Less` : L`+ More`);
    const toggle = (
        '<div class="type-line-footer">'
        + '<button type="button" class="type-chip type-expand-btn" '
        + `data-toggle-expand="1">${label}</button>`
        + '</div>'
    );
    return sectionsHTML + toggle;
}
