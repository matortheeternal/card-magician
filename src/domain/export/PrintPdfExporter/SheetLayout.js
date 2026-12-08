const PAGE_MARGIN = 5;
const POSITION_PRECISION = 1000;

function roundPosition(position) {
    return Math.round(position * POSITION_PRECISION) / POSITION_PRECISION;
}

function cutPositions(start, count, pitch, size) {
    const positions = new Set();
    for (let index = 0; index < count; index++) {
        positions.add(roundPosition(start + index * pitch));
        positions.add(roundPosition(start + index * pitch + size));
    }
    return [...positions];
}

export default class SheetLayout {
    constructor(pageSize, printSize, gap) {
        this.pageSize = pageSize;
        this.printSize = printSize;
        this.gap = gap;
    }

    get bleed() {
        return this.gap / 2;
    }

    get pitchX() {
        return this.printSize.width + this.gap;
    }

    get pitchY() {
        return this.printSize.height + this.gap;
    }

    get columns() {
        const usableWidth = this.pageSize.width - PAGE_MARGIN * 2 + this.gap;
        return Math.floor(usableWidth / this.pitchX);
    }

    get rows() {
        const usableHeight = this.pageSize.height - PAGE_MARGIN * 2 + this.gap;
        return Math.floor(usableHeight / this.pitchY);
    }

    get slotsPerPage() {
        return this.columns * this.rows;
    }

    get gridWidth() {
        return this.columns * this.pitchX - this.gap;
    }

    get gridHeight() {
        return this.rows * this.pitchY - this.gap;
    }

    get left() {
        return (this.pageSize.width - this.gridWidth) / 2;
    }

    get top() {
        return (this.pageSize.height - this.gridHeight) / 2;
    }

    get right() {
        return this.left + this.gridWidth;
    }

    get bottom() {
        return this.top + this.gridHeight;
    }

    get cutsX() {
        return cutPositions(this.left, this.columns, this.pitchX, this.printSize.width);
    }

    get cutsY() {
        return cutPositions(this.top, this.rows, this.pitchY, this.printSize.height);
    }

    mirroredSlotIndex(index) {
        const column = index % this.columns;
        const row = Math.floor(index / this.columns);
        return row * this.columns + (this.columns - 1 - column);
    }

    slot(index) {
        const column = index % this.columns;
        const row = Math.floor(index / this.columns);
        return {
            x: this.left + column * this.pitchX,
            y: this.top + row * this.pitchY,
            width: this.printSize.width,
            height: this.printSize.height
        };
    }

    printedArea(index) {
        const slot = this.slot(index);
        return {
            x: slot.x - this.bleed,
            y: slot.y - this.bleed,
            width: slot.width + this.gap,
            height: slot.height + this.gap
        };
    }
}
