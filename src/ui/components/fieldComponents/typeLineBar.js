import { esc, escapeHTML } from '../../../shared/htmlUtils.js';

const L = localize('type-line');

const CHIP_FLAGS = [
    ['suggested', 'suggested', true],
    ['inProject', 'in-project', true],
    ['modifier', 'modifier', true],
    ['dimmed', 'dimmed', false],
    ['subtle', 'subtle', false]
];

function chipClasses(item) {
    const classes = ['type-chip'];
    if (item.active) classes.push('active');
    for (const [prop, className, skipWhenActive] of CHIP_FLAGS) {
        if (!item[prop] || (skipWhenActive && item.active)) continue;
        classes.push(className);
    }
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

function renderModeToggle(modeToggle) {
    if (!modeToggle) return '';
    return (
        '<button type="button" class="type-mode-btn" '
        + `data-mode-toggle="${esc(modeToggle.mode)}">`
        + `${escapeHTML(modeToggle.label)}</button>`
    );
}

function renderSection(section, sectionIndex, expanded) {
    const chips = section.items
        .map((item, itemIndex) => renderChip(item, sectionIndex, itemIndex))
        .join('');
    const toggle = section.inlineToggle ? renderExpandToggle(expanded) : '';
    const modeToggle = renderModeToggle(section.modeToggle);
    return (
        `<div class="type-line-section" data-section-id="${esc(section.id)}">`
        + '<div class="type-line-section-header">'
        + `<span class="type-line-section-label">${escapeHTML(section.label)}</span>`
        + `${modeToggle}`
        + '</div>'
        + `<div class="type-line-chips">${chips}${toggle}</div>`
        + '</div>'
    );
}

export function renderTypeLineBar(sections, { expanded }) {
    return sections
        .map((section, index) => renderSection(section, index, expanded))
        .join('');
}
