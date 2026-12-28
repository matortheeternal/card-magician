import { featherAlpha, featherReach } from './featherAlpha.js';

const TILE_SIZE = 64;

function copyRegion(source, sourceWidth, region) {
    const copy = new Uint8ClampedArray(region.width * region.height);
    for (let index = 0; index < copy.length; index++) {
        const x = region.x + index % region.width;
        const y = region.y + Math.floor(index / region.width);
        copy[index] = source[y * sourceWidth + x];
    }
    return copy;
}

export default class FeatheredTiles {
    constructor({ alpha, width, height, radius }) {
        this.alpha = alpha;
        this.width = width;
        this.height = height;
        this.radius = radius;
        this.reach = featherReach(radius);
        this.columns = Math.ceil(width / TILE_SIZE);
        this.ready = new Uint8Array(this.columns * Math.ceil(height / TILE_SIZE));
        this.values = new Uint8ClampedArray(alpha.length);
    }

    prepare({ x, y, width, height }) {
        if (!width || !height) return;
        const left = Math.floor(x / TILE_SIZE);
        const top = Math.floor(y / TILE_SIZE);
        const across = Math.floor((x + width - 1) / TILE_SIZE) - left + 1;
        const down = Math.floor((y + height - 1) / TILE_SIZE) - top + 1;
        for (let index = 0; index < across * down; index++)
            this.prepareTile(left + index % across, top + Math.floor(index / across));
    }

    prepareTile(column, row) {
        const index = row * this.columns + column;
        if (this.ready[index]) return;
        this.ready[index] = 1;
        const tile = this.tileBounds(column, row);
        const region = this.expanded(tile);
        const crop = copyRegion(this.alpha, this.width, region);
        const blurred = featherAlpha(crop, region.width, region.height, this.radius);
        this.paste(blurred, region, tile);
    }

    tileBounds(column, row) {
        const x = column * TILE_SIZE;
        const y = row * TILE_SIZE;
        const width = Math.min(TILE_SIZE, this.width - x);
        return { x, y, width, height: Math.min(TILE_SIZE, this.height - y) };
    }

    expanded({ x, y, width, height }) {
        const left = Math.max(0, x - this.reach);
        const top = Math.max(0, y - this.reach);
        const right = Math.min(this.width, x + width + this.reach);
        const bottom = Math.min(this.height, y + height + this.reach);
        return { x: left, y: top, width: right - left, height: bottom - top };
    }

    paste(blurred, region, tile) {
        for (let index = 0; index < tile.width * tile.height; index++) {
            const x = tile.x + index % tile.width;
            const y = tile.y + Math.floor(index / tile.width);
            const source = (y - region.y) * region.width + x - region.x;
            this.values[y * this.width + x] = blurred[source];
        }
    }
}
