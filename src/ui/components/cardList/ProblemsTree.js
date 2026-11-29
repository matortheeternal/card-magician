const L = localize('card-list');
let nextId = 0;

function findingsByType(findings) {
    const groups = new Map();
    for (const finding of findings) {
        const id = finding.inspectionId;
        if (!groups.has(id)) groups.set(id, []);
        groups.get(id).push(finding);
    }
    return groups;
}

class ProblemNode {
    children = new Map();
    id = `problem-row-${++nextId}`;
    count = 0;

    constructor(kind, label, parent, key, value) {
        Object.assign(this, { kind, label, parent, key, value });
    }

    child(key, kind, label, value) {
        if (!this.children.has(key))
            this.children.set(key, new ProblemNode(kind, label, this, key, value));
        return this.children.get(key);
    }

    prune() {
        if (this.children.size || !this.parent) return;
        this.parent.children.delete(this.key);
        this.parent.prune();
    }
}

export default class ProblemsTree {
    #cardGroups = new Map();
    #types = new Map();

    constructor(label, inspections) {
        this.root = new ProblemNode('branch', label);
        this.inspections = inspections;
    }

    typeGroup(id, title) {
        const existing = this.#types.get(id);
        if (existing) return existing;
        const { category, group, subgroup } = this.inspections.get(id) ?? {};
        let parent = this.root;
        for (const label of [category, group, subgroup].filter(Boolean))
            parent = parent.child(`section:${label}`, 'section', label);
        const node = parent.child(`type:${id}`, 'type', title, id);
        this.#types.set(id, node);
        return node;
    }

    setCard(card, findings) {
        const previous = this.#cardGroups.get(card);
        const groups = findingsByType(findings);
        for (const [id, node] of previous ?? []) {
            this.root.count -= node.children.size;
            if (groups.has(id)) continue;
            node.children.clear();
            node.prune();
            if (!node.parent.children.size) this.#types.delete(id);
        }
        this.#cardGroups.delete(card);
        if (!groups.size) return;
        const next = new Map();
        for (const [id, matches] of groups) {
            const type = this.typeGroup(id, matches[0].title);
            const node = type.child(card, 'card', '', card);
            this.setFindings(node, matches);
            this.root.count += node.children.size;
            next.set(id, node);
        }
        this.#cardGroups.set(card, next);
    }

    setFindings(node, matches) {
        const children = new Map();
        for (const finding of matches) {
            const { message, key } = finding;
            const label = finding.side === 'back' ? L`Back — ${message}` : message;
            const child = node.child(key, 'finding', label, finding);
            child.label = label;
            child.value = finding;
            children.set(key, child);
        }
        node.children = children;
    }
}
