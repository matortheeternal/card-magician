const DIRECTIONS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const DIRECTION_COUNT = DIRECTIONS.length;
const REVERSE = DIRECTIONS.map((_, d) => (d + DIRECTION_COUNT / 2) % DIRECTION_COUNT);
const FREE = 0;
const SOURCE = 1;
const SINK = 2;
const NO_PARENT = -1;
const TERMINAL = DIRECTION_COUNT;
const INFINITE_DISTANCE = 1e9;

const ALL_DIRECTIONS = (1 << DIRECTION_COUNT) - 1;

function neighborMask(x, y, width, height) {
    let mask = 0;
    DIRECTIONS.forEach(([dx, dy], direction) => {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < width && ny < height) mask |= 1 << direction;
    });
    return mask;
}

function neighborMasks(width, height) {
    const masks = new Uint8Array(width * height).fill(ALL_DIRECTIONS);
    for (let x = 0; x < width; x++) {
        masks[x] = neighborMask(x, 0, width, height);
        masks[(height - 1) * width + x] = neighborMask(x, height - 1, width, height);
    }
    for (let y = 0; y < height; y++) {
        masks[y * width] = neighborMask(0, y, width, height);
        masks[y * width + width - 1] = neighborMask(width - 1, y, width, height);
    }
    return masks;
}

export default class GridMaxFlow {
    static DIRECTIONS = DIRECTIONS;

    constructor(width, height) {
        const count = width * height;
        this.width = width;
        this.height = height;
        this.offsets = Int32Array.from(DIRECTIONS, ([dx, dy]) => dy * width + dx);
        this.validDirections = neighborMasks(width, height);
        this.capacity = new Float32Array(count * DIRECTION_COUNT);
        this.terminal = new Float64Array(count);
        this.tree = new Uint8Array(count);
        this.parent = new Int8Array(count).fill(NO_PARENT);
        this.timestamp = new Int32Array(count);
        this.distance = new Int32Array(count);
        this.time = 0;
        this.flow = 0;
        this.active = [];
        this.activeHead = 0;
        this.orphans = [];
    }

    neighbor(index, direction) {
        if (!(this.validDirections[index] & (1 << direction))) return -1;
        return index + this.offsets[direction];
    }

    setEdge(index, direction, weight) {
        const neighbor = this.neighbor(index, direction);
        if (neighbor < 0) return;
        this.capacity[index * DIRECTION_COUNT + direction] = weight;
        this.capacity[neighbor * DIRECTION_COUNT + REVERSE[direction]] = weight;
    }

    setTerminals(index, toSource, toSink) {
        this.flow += Math.min(toSource, toSink);
        this.terminal[index] = toSource - toSink;
    }

    isSourceSide(index) {
        return this.tree[index] === SOURCE;
    }

    solve() {
        this.initializeTrees();
        for (;;) {
            const path = this.grow();
            if (!path) return this.flow;
            this.time++;
            this.augment(path);
            this.adopt();
        }
    }

    initializeTrees() {
        for (let index = 0; index < this.terminal.length; index++) {
            if (this.terminal[index] === 0) continue;
            this.tree[index] = this.terminal[index] > 0 ? SOURCE : SINK;
            this.parent[index] = TERMINAL;
            this.distance[index] = 1;
            this.active.push(index);
        }
    }

    residualToward(from, direction, tree) {
        const to = this.neighbor(from, direction);
        if (tree === SOURCE) return this.capacity[from * DIRECTION_COUNT + direction];
        return this.capacity[to * DIRECTION_COUNT + REVERSE[direction]];
    }

    nextActive() {
        while (this.activeHead < this.active.length) {
            const index = this.active[this.activeHead];
            if (this.tree[index] !== FREE) return index;
            this.activeHead++;
        }
        this.active = [];
        this.activeHead = 0;
        return -1;
    }

    grow() {
        for (let index = this.nextActive(); index >= 0; index = this.nextActive()) {
            const path = this.growFrom(index);
            if (path) return path;
            this.activeHead++;
        }
        return null;
    }

    growFrom(index) {
        const tree = this.tree[index];
        for (let direction = 0; direction < DIRECTION_COUNT; direction++) {
            const neighbor = this.neighbor(index, direction);
            if (neighbor < 0) continue;
            if (this.residualToward(index, direction, tree) <= 0) continue;
            if (this.tree[neighbor] === FREE) {
                this.claim(neighbor, index, REVERSE[direction], tree);
                continue;
            }
            if (this.tree[neighbor] === tree) continue;
            return tree === SOURCE
                ? { from: index, direction }
                : { from: neighbor, direction: REVERSE[direction] };
        }
        return null;
    }

    claim(index, parent, directionToParent, tree) {
        this.tree[index] = tree;
        this.parent[index] = directionToParent;
        this.timestamp[index] = this.timestamp[parent];
        this.distance[index] = this.distance[parent] + 1;
        this.active.push(index);
    }

    parentOf(index) {
        return index + this.offsets[this.parent[index]];
    }

    sourceBottleneck(start) {
        let amount = Infinity;
        let index = start;
        while (this.parent[index] !== TERMINAL) {
            const parent = this.parentOf(index);
            const edge = parent * DIRECTION_COUNT + REVERSE[this.parent[index]];
            amount = Math.min(amount, this.capacity[edge]);
            index = parent;
        }
        return Math.min(amount, this.terminal[index]);
    }

    sinkBottleneck(start) {
        let amount = Infinity;
        let index = start;
        while (this.parent[index] !== TERMINAL) {
            const edge = index * DIRECTION_COUNT + this.parent[index];
            amount = Math.min(amount, this.capacity[edge]);
            index = this.parentOf(index);
        }
        return Math.min(amount, -this.terminal[index]);
    }

    bottleneck({ from, direction }) {
        const bridge = this.capacity[from * DIRECTION_COUNT + direction];
        const sinkStart = this.neighbor(from, direction);
        const sourceSide = this.sourceBottleneck(from);
        return Math.min(bridge, sourceSide, this.sinkBottleneck(sinkStart));
    }

    pushAlong(edgeFrom, direction, amount) {
        const to = this.neighbor(edgeFrom, direction);
        this.capacity[edgeFrom * DIRECTION_COUNT + direction] -= amount;
        this.capacity[to * DIRECTION_COUNT + REVERSE[direction]] += amount;
        return this.capacity[edgeFrom * DIRECTION_COUNT + direction] <= 0;
    }

    augment(path) {
        const amount = this.bottleneck(path);
        const sinkStart = this.neighbor(path.from, path.direction);
        this.pushAlong(path.from, path.direction, amount);
        this.augmentSourceSide(path.from, amount);
        this.augmentSinkSide(sinkStart, amount);
        this.flow += amount;
    }

    augmentSourceSide(start, amount) {
        let index = start;
        while (this.parent[index] !== TERMINAL) {
            const parent = this.parentOf(index);
            const saturated = this.pushAlong(parent, REVERSE[this.parent[index]], amount);
            if (saturated) this.orphan(index);
            index = parent;
        }
        this.terminal[index] -= amount;
        if (this.terminal[index] <= 0) this.orphan(index);
    }

    augmentSinkSide(start, amount) {
        let index = start;
        while (this.parent[index] !== TERMINAL) {
            const parent = this.parentOf(index);
            if (this.pushAlong(index, this.parent[index], amount)) this.orphan(index);
            index = parent;
        }
        this.terminal[index] += amount;
        if (this.terminal[index] >= 0) this.orphan(index);
    }

    orphan(index) {
        this.parent[index] = NO_PARENT;
        this.orphans.push(index);
    }

    adopt() {
        while (this.orphans.length) this.adoptOrphan(this.orphans.pop());
    }

    originDistance(index) {
        let distance = 0;
        let current = index;
        while (this.timestamp[current] !== this.time) {
            const parent = this.parent[current];
            if (parent === NO_PARENT) return INFINITE_DISTANCE;
            distance++;
            if (parent === TERMINAL) {
                this.timestamp[current] = this.time;
                this.distance[current] = 1;
                return distance;
            }
            current = this.parentOf(current);
        }
        return distance + this.distance[current];
    }

    markPath(index, distance) {
        let current = index;
        let remaining = distance;
        while (this.timestamp[current] !== this.time) {
            this.timestamp[current] = this.time;
            this.distance[current] = remaining--;
            current = this.parentOf(current);
        }
    }

    sameTreeNeighbor(index, direction, tree) {
        const neighbor = this.neighbor(index, direction);
        return neighbor >= 0 && this.tree[neighbor] === tree ? neighbor : -1;
    }

    residualIntoTree(index, direction, tree) {
        return this.residualToward(index, direction, tree === SOURCE ? SINK : SOURCE);
    }

    isChildOf(index, parent) {
        const direction = this.parent[index];
        if (direction === NO_PARENT || direction === TERMINAL) return false;
        return this.parentOf(index) === parent;
    }

    parentCandidate(index, direction, tree) {
        const neighbor = this.sameTreeNeighbor(index, direction, tree);
        if (neighbor < 0) return null;
        if (this.residualIntoTree(index, direction, tree) <= 0) return null;
        const distance = this.originDistance(neighbor);
        return distance < INFINITE_DISTANCE ? { neighbor, direction, distance } : null;
    }

    bestParent(index, tree) {
        let best = null;
        for (let direction = 0; direction < DIRECTION_COUNT; direction++) {
            const candidate = this.parentCandidate(index, direction, tree);
            const isCloser = candidate && (!best || candidate.distance < best.distance);
            if (isCloser) best = candidate;
        }
        return best;
    }

    adoptOrphan(index) {
        const tree = this.tree[index];
        const best = this.bestParent(index, tree);
        if (best) {
            this.parent[index] = best.direction;
            this.markPath(best.neighbor, best.distance);
            this.timestamp[index] = this.time;
            this.distance[index] = best.distance + 1;
            return;
        }
        this.release(index, tree);
    }

    release(index, tree) {
        for (let direction = 0; direction < DIRECTION_COUNT; direction++) {
            const neighbor = this.sameTreeNeighbor(index, direction, tree);
            if (neighbor < 0) continue;
            const canRegrow = this.residualIntoTree(index, direction, tree) > 0;
            if (canRegrow) this.active.push(neighbor);
            if (this.isChildOf(neighbor, index)) this.orphan(neighbor);
        }
        this.tree[index] = FREE;
    }
}
