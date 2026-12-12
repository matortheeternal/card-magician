function groupByTemplate(items) {
    const groups = new Map();
    for (const item of items) {
        if (!groups.has(item.templateId)) groups.set(item.templateId, []);
        groups.get(item.templateId).push(item);
    }
    return groups;
}

function buildQueueItem(item, selectedId, onSelect) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = item.id === selectedId
        ? 'queue-item active'
        : 'queue-item';
    const dot = document.createElement('span');
    dot.className = `status-dot ${item.status}`;
    const label = document.createElement('span');
    label.className = 'queue-item-name';
    label.textContent = item.name;
    button.append(dot, label);
    button.addEventListener('click', () => onSelect(item.id));
    return button;
}

export function renderQueue(container, items, selectedId, onSelect) {
    container.replaceChildren();
    for (const [templateId, groupItems] of groupByTemplate(items)) {
        const header = document.createElement('div');
        header.className = 'queue-group-title';
        header.textContent = `${templateId} (${groupItems.length})`;
        container.append(header);
        for (const item of groupItems)
            container.append(buildQueueItem(item, selectedId, onSelect));
    }
    container.querySelector('.queue-item.active')?.scrollIntoView({ block: 'nearest' });
}

export function renderEmptyState(container, items) {
    container.replaceChildren();
    const heading = document.createElement('h2');
    const body = document.createElement('p');
    const flagged = items.filter(item => item.status === 'flagged');
    heading.textContent = items.length
        ? 'No items match the current filter'
        : 'No failing template outputs found';
    body.textContent = items.length
        ? 'Adjust the template or status filter to inspect other items.'
        : 'Run npm run test:templates first to generate outputs for review.';
    container.append(heading, body);
    if (!flagged.length) return;
    const list = document.createElement('ul');
    for (const item of flagged) {
        const li = document.createElement('li');
        li.textContent = `${item.templateId} — ${item.name}`;
        list.append(li);
    }
    container.append(list);
}
