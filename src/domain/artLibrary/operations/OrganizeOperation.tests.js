import ArtAsset from '../ArtAsset.js';
import OrganizeOperation from './OrganizeOperation.js';
import { renderOrganizePath } from './organizePattern.js';

const root = { id: 'root' };

function asset(path, data = {}) {
    const result = new ArtAsset({ path, rootId: root.id, ...data });
    result.root = root;
    return result;
}

function libraryOf(assets) {
    return { assetsOf: () => assets };
}

describe('Organizing art', () => {
    it('renders patterns from credits and file names', () => {
        const elf = asset('downloads/IMG 1.JPG', {
            artist: 'Jane Doe', title: 'Elf: Queen'
        });
        expect(renderOrganizePath('{platform}/{artist}/{title}{ext}', elf))
            .toBe('_Unknown/Jane Doe/Elf_ Queen.jpg');
        expect(renderOrganizePath('{artist}/{filename}', elf)).toBe('Jane Doe/IMG 1.jpg');
        expect(renderOrganizePath('{artist}/{nope}{ext}', elf))
            .toBe('Jane Doe/{nope}.jpg');
    });

    it('uses the file name when an image has no title', () => {
        const sketch = asset('a/sketch.png');
        expect(renderOrganizePath('{title}{ext}', sketch)).toBe('sketch.png');
    });

    it('plans moves, numbering paths other images already use', () => {
        const kept = asset('Jane/a.jpg', { artist: 'Jane' });
        const moved = asset('new/a.jpg', { artist: 'Jane' });
        const assets = [kept, moved];
        const pattern = '{artist}/{filename}{ext}';
        const operation = new OrganizeOperation(libraryOf(assets), pattern).plan(assets);
        expect(operation.skipped).toEqual([{ asset: kept, reason: 'unchanged' }]);
        expect(operation.items)
            .toEqual([{ asset: moved, from: 'new/a.jpg', to: 'Jane/a (2).jpg' }]);
    });

    it('keeps a numbered image where it is when organizing again', () => {
        const first = asset('Jane/a.jpg', { artist: 'Jane', title: 'a' });
        const second = asset('Jane/a (2).jpg', { artist: 'Jane', title: 'a' });
        const assets = [first, second];
        const pattern = '{artist}/{title}{ext}';
        const operation = new OrganizeOperation(libraryOf(assets), pattern).plan(assets);
        expect(operation.items).toEqual([]);
        expect(operation.skipped.length).toBe(2);
    });
});
