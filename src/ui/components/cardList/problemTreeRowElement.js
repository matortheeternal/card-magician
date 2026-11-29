const L = localize('card-list');

function disclosure() {
    const icon = document.createElement('span');
    icon.className = 'problem-disclosure';
    icon.setAttribute('aria-hidden', 'true');
    return icon;
}

function cardIcons(card) {
    const sources = window.activeGame?.symbols?.cardColorIcons?.(card) ?? [];
    return sources.map(src => {
        const icon = document.createElement('img');
        icon.src = src;
        icon.alt = '';
        return icon;
    });
}

function branchCount(count) {
    const text = document.createElement('span');
    text.className = 'text-muted';
    text.textContent = L`(${count})`;
    return text;
}

export function createProblemRow(node) {
    const element = document.createElement('div');
    element.id = node.id;
    element.className = `problem-row problem-${node.kind}`;
    element.setAttribute('role', 'treeitem');
    element.tabIndex = -1;
    element.append(disclosure(), document.createElement('span'));
    element.lastElementChild.className = node.kind === 'branch'
        ? 'problem-label problem-branch-label' : 'problem-label';
    return element;
}

export function updateProblemRow(element, { node, depth, siblings, position }, expanded) {
    element.setAttribute('aria-level', depth);
    element.setAttribute('aria-posinset', position);
    element.setAttribute('aria-setsize', siblings);
    if (node.children.size) element.setAttribute('aria-expanded', expanded);
    if (!node.children.size) element.removeAttribute('aria-expanded');
    element.style.setProperty('--problem-depth', depth - 1);
    const label = element.lastElementChild;
    const text = node.kind === 'card' ? node.value.name || L`Unnamed card` : node.label;
    label.textContent = text;
    if (node.kind === 'card') label.prepend(...cardIcons(node.value));
    if (node.kind === 'branch') label.append(' ', branchCount(node.count));
}
