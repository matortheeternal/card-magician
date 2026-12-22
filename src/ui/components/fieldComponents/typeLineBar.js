import { esc, escapeHTML } from '../../../shared/htmlUtils.js';

const L = localize('type-line');

function chipClasses(item) {
    const classes = ['type-chip'];
    if (item.active) classes.push('active');
    if (item.suggested && !item.active) classes.push('suggested');
    if (item.inProject && !item.active) classes.push('in-project');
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

function renderExpandToggle(expanded) {
    const label = escapeHTML(expanded ? L`Less` : L`More…`);
    return (
        '<button type="button" class="type-expand-btn" '
        + `data-toggle-expand="1">${label}</button>`
    );
}

function renderSection(section, sectionIndex, expanded) {
    const chips = section.items
        .map((item, itemIndex) => renderChip(item, sectionIndex, itemIndex))
        .join('');
    const toggle = section.inlineToggle ? renderExpandToggle(expanded) : '';
    return (
        `<div class="type-line-section" data-section-id="${esc(section.id)}">`
        + `<span class="type-line-section-label">${escapeHTML(section.label)}</span>`
        + `<div class="type-line-chips">${chips}${toggle}</div>`
        + '</div>'
    );
}

export function renderTypeLineBar(sections, { expanded }) {
    return sections
        .map((section, index) => renderSection(section, index, expanded))
        .join('');
}
