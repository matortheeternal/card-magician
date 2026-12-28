const NEIGHBOR_OFFSETS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function includePoint(box, x, y) {
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, y);
    box.bottom = Math.max(box.bottom, y);
}

function unvisitedNeighbors(grid, x, y) {
    const neighbors = [];
    for (const [dx, dy] of NEIGHBOR_OFFSETS) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= grid.width || ny >= grid.height) continue;
        const neighbor = ny * grid.width + nx;
        if (!grid.labels[neighbor] && grid.isMember(neighbor)) neighbors.push(neighbor);
    }
    return neighbors;
}

function growRegion(grid, start, label) {
    const box = { label, left: grid.width, top: grid.height, right: 0, bottom: 0 };
    const stack = [start];
    grid.labels[start] = label;
    while (stack.length) {
        const index = stack.pop();
        const x = index % grid.width;
        const y = (index - x) / grid.width;
        includePoint(box, x, y);
        for (const neighbor of unvisitedNeighbors(grid, x, y)) {
            grid.labels[neighbor] = label;
            stack.push(neighbor);
        }
    }
    return box;
}

export function connectedRegions(isMember, width, height) {
    const grid = { isMember, width, height, labels: new Int32Array(width * height) };
    const regions = [];
    for (let index = 0; index < grid.labels.length; index++) {
        if (grid.labels[index] || !isMember(index)) continue;
        regions.push(growRegion(grid, index, regions.length + 1));
    }
    return { labels: grid.labels, regions };
}
