import { tagStyle } from '../../../domain/game/tagManager.js';

const L = localize('tag-suggestion-tree');

function cardCount(count) {
    return count === 1 ? L`1 card` : L`${count} cards`;
}

function createCheckbox(item) {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.tabIndex = -1;
    input.setAttribute('aria-hidden', 'true');
    input.checked = item.checkedState === 'true';
    input.indeterminate = item.checkedState === 'mixed';
    return input;
}

export function renderGroupLabel(label, group) {
    const tag = document.createElement('ltc-tag');
    tag.setAttribute('size', 'small');
    tag.dataset.tagStyle = tagStyle(group.tag);
    tag.textContent = group.tag;
    const count = document.createElement('small');
    count.textContent = cardCount(group.entries.length);
    label.replaceChildren(createCheckbox(group), tag, count);
}

export function renderCardLabel(label, entry) {
    const name = document.createElement('span');
    name.textContent = entry.label;
    label.replaceChildren(createCheckbox(entry), name);
}
