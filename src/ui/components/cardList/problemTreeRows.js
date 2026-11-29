function appendRows(rows, nodes, depth, expanded) {
    let position = 0;
    for (const node of nodes.values()) {
        rows.push({ node, depth, position: ++position, siblings: nodes.size });
        if (expanded(node)) appendRows(rows, node.children, depth + 1, expanded);
    }
}

export default function problemTreeRows(roots, expanded) {
    const rows = [];
    appendRows(rows, new Map(roots.map(root => [root.id, root])), 1, expanded);
    return rows;
}
