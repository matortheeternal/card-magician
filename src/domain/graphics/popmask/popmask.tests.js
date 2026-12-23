import PopmaskDraft, { popmaskSize } from './PopmaskDraft.js';
import { selectByColor, selectContiguous } from './selectSimilar.js';
import { openContext, restoreContext } from '../../../ui/systems/objectUrlSystem.js';

function stripedPixels() {
    const colors = [[255, 0, 0], [0, 0, 255], [250, 5, 0]];
    const width = colors.length;
    const data = new Uint8ClampedArray(width * 4);
    colors.forEach((color, index) => data.set([...color, 255], index * 4));
    return { width, height: 1, data };
}

function selectedIndexes(selection) {
    return [...selection.keys()].filter(index => selection[index]);
}

describe('Popmask color selection', () => {
    it('selects only connected pixels of a similar color', () => {
        const selection = selectContiguous(stripedPixels(), { x: 0, y: 0 }, 0.1);
        expect(selectedIndexes(selection)).toEqual([0]);
    });

    it('selects every pixel of a similar color by color', () => {
        const selection = selectByColor(stripedPixels(), { x: 0, y: 0 }, 0.1);
        expect(selectedIndexes(selection)).toEqual([0, 2]);
    });

    it('selects nothing from a point outside the image', () => {
        const selection = selectContiguous(stripedPixels(), { x: 9, y: 0 }, 1);
        expect(selectedIndexes(selection)).toEqual([]);
    });
});

describe('Popmask drafts', () => {
    let previousContext;

    beforeEach(() => {
        previousContext = openContext();
    });

    afterEach(() => {
        restoreContext(previousContext);
    });

    it('limits the mask size while keeping the art proportions', () => {
        expect(popmaskSize(4096, 3072)).toEqual({ width: 2048, height: 1536 });
        expect(popmaskSize(600, 800)).toEqual({ width: 600, height: 800 });
    });

    it('saves painted pixels as a popmask that loads back the same', async () => {
        const draft = await PopmaskDraft.create(20, 10);
        draft.beginEdit();
        draft.applySelection(Uint8Array.from({ length: 200 }, (_, i) => i % 20 < 10));
        const value = await draft.toImageValue();
        const loaded = await PopmaskDraft.create(20, 10, value.imageUrl);
        expect(loaded.alpha[0]).toBe(255);
        expect(loaded.alpha[15]).toBe(0);
        expect([value.width, value.height]).toEqual([20, 10]);
    });

    it('undoes and redoes edits', async () => {
        const draft = await PopmaskDraft.create(4, 4);
        draft.beginEdit();
        draft.invert();
        expect(draft.isEmpty).toBeFalse();
        expect(draft.undo()).toBeTrue();
        expect(draft.isEmpty).toBeTrue();
        expect(draft.redo()).toBeTrue();
        expect(draft.isEmpty).toBeFalse();
        expect(draft.redo()).toBeFalse();
    });

    it('erases where a stroke erases', async () => {
        const draft = await PopmaskDraft.create(20, 20);
        draft.invert();
        draft.stroke({ x: 10, y: 10 }, { x: 10, y: 10 }, 6, true);
        expect(draft.alpha[10 * 20 + 10]).toBe(0);
        expect(draft.alpha[0]).toBe(255);
    });
});
