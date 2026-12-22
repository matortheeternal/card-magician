import ArtAsset from './ArtAsset.js';
import { matchMoves, reconcileScan } from './scanReconciliation.js';

function asset(path, { size = 10, modifiedAt = 1, hash = null, tags = [] } = {}) {
    return new ArtAsset({ rootId: 'root', path, size, modifiedAt, hash, tags });
}

function image(path, size = 10, modifiedAt = 1) {
    return { path, size, modifiedAt };
}

describe('Art library scan reconciliation', () => {
    it('sorts assets into unchanged, modified, added, and missing', () => {
        const same = asset('same.jpg');
        const edited = asset('edited.jpg');
        const gone = asset('gone.jpg');
        const result = reconcileScan([same, edited, gone], [
            image('same.jpg'), image('edited.jpg', 20, 2), image('new.jpg')
        ]);
        expect(result.unchanged).toEqual([same]);
        expect(result.modified.map(change => change.asset)).toEqual([edited]);
        expect(result.added.map(added => added.path)).toEqual(['new.jpg']);
        expect(result.missing).toEqual([gone]);
    });

    it('keeps an asset through a rename when its content matches', () => {
        const tagged = asset('old/elf.jpg', { hash: 'abc', tags: ['elf'] });
        const unindexed = asset('lost.jpg');
        const result = matchMoves([tagged, unindexed], [
            { scanned: image('new/elf.jpg'), hash: 'abc' },
            { scanned: image('fresh.jpg'), hash: 'def' }
        ]);
        expect(result.moves).toEqual([{ asset: tagged, scanned: image('new/elf.jpg') }]);
        expect(result.added).toEqual([image('fresh.jpg')]);
        expect(result.removed).toEqual([unindexed]);
    });

    it('moves an asset only once when its content was copied', () => {
        const original = asset('elf.jpg', { hash: 'abc' });
        const result = matchMoves([original], [
            { scanned: image('a.jpg'), hash: 'abc' },
            { scanned: image('b.jpg'), hash: 'abc' }
        ]);
        expect(result.moves.length).toBe(1);
        expect(result.added.length).toBe(1);
        expect(result.removed).toEqual([]);
    });
});
