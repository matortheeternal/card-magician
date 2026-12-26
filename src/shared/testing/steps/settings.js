import { eventually } from '../testUtils.js';

async function expandTreeItems(item) {
    const ancestors = [];
    for (let parent = item.parentElement.closest('ltc-tree-item'); parent;
        parent = parent.parentElement.closest('ltc-tree-item'))
        ancestors.unshift(parent);
    for (const ancestor of ancestors) {
        if (ancestor.expanded) continue;
        const expand = ancestor.querySelector(':scope > [data-slot="body"] > .ltc-icon');
        await window.cmTest.click(expand);
        await eventually(() => ancestor.expanded);
    }
}

export async function selectSettingsTab(modal, id) {
    const item = modal.querySelector(`ltc-tree-item[value="${CSS.escape(id)}"]`);
    await expandTreeItems(item);
    await window.cmTest.click(item.querySelector(':scope > [data-slot="body"]'));
    return eventually(() => modal.querySelector(id));
}
