export class ExtensionTreeNode {
    children = new Map();
    row = null;
    count = 0;

    constructor(key, segment) {
        this.key = key;
        this.segment = segment;
    }

    get sortedChildren() {
        return [...this.children.values()]
            .sort((a, b) => a.segment.localeCompare(b.segment));
    }

    get hasChildren() {
        return this.children.size > 0;
    }

    contains(key) {
        return key?.startsWith(`${this.key}/`) ?? false;
    }

    child(segment) {
        if (this.children.has(segment)) return this.children.get(segment);
        const node = new ExtensionTreeNode(`${this.key}/${segment}`, segment);
        this.children.set(segment, node);
        return node;
    }

    add(row, segments) {
        this.count++;
        if (!segments.length) {
            this.row = row;
            return;
        }
        const [segment, ...rest] = segments;
        this.child(segment).add(row, rest);
    }
}

export function extensionNodeKey(row) {
    return row ? `${row.type}/${row.id}` : null;
}

export function buildExtensionTree(rows) {
    const roots = new Map();
    for (const row of rows) {
        if (!roots.has(row.type))
            roots.set(row.type, new ExtensionTreeNode(row.type, row.type));
        roots.get(row.type).add(row, row.id.split('/'));
    }
    return roots;
}
