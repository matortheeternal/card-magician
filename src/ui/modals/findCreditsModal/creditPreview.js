import { splitWords } from '../../../domain/artLibrary/credits/creditText.js';
import { hasCredits } from '../../../domain/artLibrary/credits/findCredits.js';

const PREVIEW_FIELDS = ['title', 'artist', 'platform', 'sourceUrl'];

function createCell(text, title = '') {
    const cell = document.createElement('td');
    cell.textContent = text;
    if (title) cell.title = title;
    return cell;
}

function createCheckCell(proposal, excluded) {
    const cell = document.createElement('td');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.disabled = !hasCredits(proposal);
    checkbox.checked = !checkbox.disabled && !excluded.has(proposal.asset.id);
    checkbox.dataset.assetId = proposal.asset.id;
    cell.append(checkbox);
    return cell;
}

function createWordButton(asset, word, index, selection) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'credit-word';
    button.textContent = word;
    button.dataset.clickAction = 'selectWord';
    button.dataset.assetId = asset.id;
    button.dataset.wordIndex = String(index);
    button.setAttribute('aria-pressed', String(selection.includes(asset, index)));
    return button;
}

function createWordsCell(asset, selection) {
    const cell = document.createElement('td');
    cell.className = 'credit-words';
    cell.title = asset.location;
    cell.append(...splitWords(asset.stem).map((word, index) => {
        return createWordButton(asset, word, index, selection);
    }));
    return cell;
}

function createValueCell(proposal, field, replacesLabel) {
    const value = proposal.credits[field];
    if (!value) return createCell('');
    const previous = proposal.asset[field];
    const cell = createCell(value, previous ? replacesLabel(previous) : value);
    cell.classList.toggle('credit-replaces', Boolean(previous));
    return cell;
}

function ruleNames(proposal) {
    const names = new Set(Object.values(proposal.sources).map(rule => rule.name));
    return [...names].join(', ');
}

export function createPreviewRow(proposal, { excluded, selection, replacesLabel }) {
    const row = document.createElement('tr');
    const values = PREVIEW_FIELDS.map(field => {
        return createValueCell(proposal, field, replacesLabel);
    });
    const names = ruleNames(proposal);
    const rules = createCell(names, names);
    rules.className = 'text-muted';
    row.append(
        createCheckCell(proposal, excluded),
        createWordsCell(proposal.asset, selection),
        ...values,
        rules
    );
    return row;
}
