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
    checkbox.checked = !excluded.has(proposal.asset.id);
    checkbox.dataset.assetId = proposal.asset.id;
    cell.append(checkbox);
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

export function createPreviewRow(proposal, excluded, replacesLabel) {
    const row = document.createElement('tr');
    const file = createCell(proposal.asset.filename, proposal.asset.location);
    const values = PREVIEW_FIELDS.map(field => {
        return createValueCell(proposal, field, replacesLabel);
    });
    const names = ruleNames(proposal);
    const rules = createCell(names, names);
    rules.className = 'text-muted';
    row.append(createCheckCell(proposal, excluded), file, ...values, rules);
    return row;
}
