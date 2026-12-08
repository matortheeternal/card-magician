import SheetLayout from './SheetLayout.js';
import { cropMarks } from './cropMarks.js';

const LETTER = { width: 215.9, height: 279.4 };
const A4 = { width: 210, height: 297 };
const MAGIC = { width: 63, height: 88 };

describe('SheetLayout', () => {
    it('fits a three by three grid of cards on letter and A4 pages', () => {
        for (const pageSize of [LETTER, A4]) {
            const layout = new SheetLayout(pageSize, MAGIC, 0);
            expect([layout.columns, layout.rows]).toEqual([3, 3]);
        }
    });

    it('keeps three rows on letter pages with a small gap', () => {
        const layout = new SheetLayout(LETTER, MAGIC, 2);
        expect([layout.columns, layout.rows]).toEqual([3, 3]);
    });

    it('centers the grid on the page', () => {
        const layout = new SheetLayout(LETTER, MAGIC, 0);
        expect(layout.slot(0).x).toBeCloseTo(13.45);
        expect(layout.slot(0).y).toBeCloseTo(7.7);
        expect(LETTER.width - layout.right).toBeCloseTo(layout.left);
    });

    it('places cards left to right, then top to bottom, separated by the gap', () => {
        const layout = new SheetLayout(A4, MAGIC, 2);
        const first = layout.slot(0);
        expect(layout.slot(1).x - first.x).toBeCloseTo(65);
        expect(layout.slot(3).x).toBeCloseTo(first.x);
        expect(layout.slot(3).y - first.y).toBeCloseTo(90);
    });

    it('extends each printed card halfway into the gap', () => {
        const layout = new SheetLayout(A4, MAGIC, 2);
        const slot = layout.slot(4);
        const printed = layout.printedArea(4);
        expect(printed.x).toBeCloseTo(slot.x - 1);
        expect(printed.width).toBeCloseTo(65);
        expect(printed.height).toBeCloseTo(90);
    });

    it('shares cut lines between touching cards', () => {
        const layout = new SheetLayout(LETTER, MAGIC, 0);
        expect(layout.cutsX.length).toBe(4);
        expect(layout.cutsY.length).toBe(4);
        expect(new SheetLayout(LETTER, MAGIC, 2).cutsX.length).toBe(6);
    });

    it('mirrors slot indices horizontally within each row', () => {
        const layout = new SheetLayout(A4, MAGIC, 2);
        const mirrored = Array.from({ length: 9 }, (_, i) => layout.mirroredSlotIndex(i));
        expect(mirrored).toEqual([2, 1, 0, 5, 4, 3, 8, 7, 6]);
    });

    it('aligns mirrored slots with their front slots when flipped horizontally', () => {
        const layout = new SheetLayout(LETTER, MAGIC, 2);
        for (let index = 0; index < layout.slotsPerPage; index++) {
            const front = layout.slot(index);
            const back = layout.slot(layout.mirroredSlotIndex(index));
            expect(back.y).toBeCloseTo(front.y);
            expect(back.x + front.x + MAGIC.width).toBeCloseTo(LETTER.width);
        }
    });
});

describe('cropMarks', () => {
    it('marks both ends of every cut line outside the printed area', () => {
        const layout = new SheetLayout(LETTER, MAGIC, 2);
        const marks = cropMarks(layout);
        expect(marks.length).toBe((layout.cutsX.length + layout.cutsY.length) * 2);
        for (const { from, to } of marks) {
            const insideX = Math.max(from.x, to.x) > layout.left - layout.bleed
                && Math.min(from.x, to.x) < layout.right + layout.bleed;
            const insideY = Math.max(from.y, to.y) > layout.top - layout.bleed
                && Math.min(from.y, to.y) < layout.bottom + layout.bleed;
            expect(insideX && insideY).toBe(false);
        }
    });
});
