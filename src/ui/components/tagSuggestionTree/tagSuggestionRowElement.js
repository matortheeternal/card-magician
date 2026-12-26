import { tagStyle } from '../../../domain/game/tagManager.js';

const L = localize('tag-suggestion-tree');

function cardCount(count) {
    return count === 1 ? L`1 card` : L`${count} cards`;
}

function createDisclosure() {
    const icon = document.createElement('span');
    icon.className = 'suggestion-disclosure';
    icon.setAttribute('aria-hidden', 'true');
    return icon;
}

function createCheckbox() {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.className = 'suggestion-checkbox';
    input.tabIndex = -1;
    return input;
}

function createGroupContent(row) {
    const tag = document.createElement('ltc-tag');
    tag.setAttribute('size', 'small');
    tag.dataset.tagStyle = tagStyle(row.tag);
    tag.textContent = row.tag;
    const count = document.createElement('small');
    count.textContent = cardCount(row.count);
    return [tag, count];
}

function createCardContent(row) {
    const label = document.createElement('span');
    label.className = 'suggestion-label';
    label.textContent = row.card.name || L`Untitled card`;
    return [label];
}

export function createSuggestionRow(row) {
    const element = document.createElement('div');
    element.id = row.id;
    element.className = `suggestion-row suggestion-${row.kind}`;
    element.setAttribute('role', 'treeitem');
    element.tabIndex = -1;
    element.dataset.group = String(row.groupIndex);
    if (row.kind === 'card') element.dataset.card = String(row.cardIndex);
    const content = row.kind === 'group'
        ? createGroupContent(row) : createCardContent(row);
    element.append(createDisclosure(), createCheckbox(), ...content);
    return element;
}

export function updateSuggestionRow(element, row, state) {
    element.setAttribute('aria-level', String(row.depth + 1));
    element.setAttribute('aria-posinset', String(row.position));
    element.setAttribute('aria-setsize', String(row.siblings));
    element.style.setProperty('--suggestion-depth', String(row.depth));
    const checkbox = element.querySelector('.suggestion-checkbox');
    if (row.kind === 'group') {
        const selection = state.groupSelectionState(row.groupIndex);
        element.setAttribute('aria-expanded', String(state.isExpanded(row.groupIndex)));
        element.setAttribute('aria-selected', String(selection === 'all'));
        checkbox.checked = selection === 'all';
        checkbox.indeterminate = selection === 'partial';
        return;
    }
    const selected = state.isCardSelected(row.groupIndex, row.cardIndex);
    element.removeAttribute('aria-expanded');
    element.setAttribute('aria-selected', String(selected));
    checkbox.checked = selected;
    checkbox.indeterminate = false;
}
