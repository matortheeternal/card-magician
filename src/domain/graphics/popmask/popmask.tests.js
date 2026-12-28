import PopmaskDraft, { popmaskSize } from './PopmaskDraft.js';
import { openContext, restoreContext } from '../../../ui/systems/objectUrlSystem.js';

function fill(draft, isLifted = () => true) {
    draft.alpha = Uint8ClampedArray.from(
        { length: draft.width * draft.height },
        (_, index) => (isLifted(index) ? 255 : 0)
    );
}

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
        fill(draft, index => index % 20 < 10);
        const value = await draft.toImageValue();
        const loaded = await PopmaskDraft.create(20, 10, value.imageUrl);
        expect(loaded.alpha[0]).toBe(255);
        expect(loaded.alpha[15]).toBe(0);
        expect([value.width, value.height]).toEqual([20, 10]);
    });

    it('undoes and redoes edits', async () => {
        const draft = await PopmaskDraft.create(4, 4);
        draft.beginEdit();
        fill(draft);
        expect(draft.isEmpty).toBeFalse();
        expect(draft.undo()).toBeTrue();
        expect(draft.isEmpty).toBeTrue();
        expect(draft.redo()).toBeTrue();
        expect(draft.isEmpty).toBeFalse();
        expect(draft.redo()).toBeFalse();
    });

    it('erases where a stroke erases', async () => {
        const draft = await PopmaskDraft.create(20, 20);
        fill(draft);
        draft.stroke({ x: 10, y: 10 }, { x: 10, y: 10 }, 6, true);
        expect(draft.alpha[10 * 20 + 10]).toBe(0);
        expect(draft.alpha[0]).toBe(255);
    });
});
