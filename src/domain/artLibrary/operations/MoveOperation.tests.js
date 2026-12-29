import platform from '../../../shared/platformAdapter.js';
import ArtAsset from '../ArtAsset.js';
import { ArtLibrary } from '../ArtLibrary.js';
import LibraryRoot from '../LibraryRoot.js';
import MoveOperation from './MoveOperation.js';

const PIXELS = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);

describe('Moving art between libraries', () => {
    let folder;
    let source;
    let root;
    let library;

    async function exists(...parts) {
        return platform.checkFileExists(await platform.getJoinedPath(...parts));
    }

    async function addImage(name, data = {}) {
        const imagePath = await source.filePath(name);
        await platform.writeBinaryFile(imagePath, PIXELS);
        await platform.writeFile(`${imagePath}.json`, '{}');
        const asset = new ArtAsset({ rootId: source.id, path: name, ...data });
        library.addAssets([asset]);
        return asset;
    }

    function move(assets, target = root) {
        return new MoveOperation(library, target).plan(assets).execute();
    }

    async function createRoot(name) {
        const path = await platform.getJoinedPath(folder, name);
        await platform.createDirectory(path);
        return new LibraryRoot({ path });
    }

    beforeEach(async () => {
        const { data } = appEnvironment.paths;
        folder = await platform.getJoinedPath(data, crypto.randomUUID());
        library = new ArtLibrary();
        library.save = () => {};
        library.indexer = { enqueue() {} };
        source = await createRoot('source');
        root = await createRoot('library');
        library.roots = [source, root];
    });

    afterEach(async () => {
        await platform.rmrf(folder);
    });

    it('moves an image and its sidecar into another library', async () => {
        const asset = await addImage('ember.jpg');
        const { done } = await move([asset]);
        expect(done.length).toBe(1);
        expect(asset.root).toBe(root);
        expect(asset.path).toBe('ember.jpg');
        expect(library.assetsOf(root)).toEqual([asset]);
        expect(library.assetsOf(source)).toEqual([]);
        expect(await exists(root.path, 'ember.jpg')).toBeTrue();
        expect(await exists(root.path, 'ember.jpg.json')).toBeTrue();
        expect(await exists(source.path, 'ember.jpg')).toBeFalse();
    });

    it('places the image with the library organize pattern', async () => {
        root.organizePattern = '{artist}/{filename}{ext}';
        const asset = await addImage('ember.png', { artist: 'Jane Doe' });
        await move([asset]);
        expect(asset.path).toBe('Jane Doe/ember.png');
        expect(await exists(root.path, 'Jane Doe', 'ember.png.json')).toBeTrue();
    });

    it('numbers the image when its name is taken', async () => {
        await platform.writeFile(await root.filePath('ember.png'), 'old');
        const asset = await addImage('ember.png');
        await move([asset]);
        expect(asset.path).toBe('ember (2).png');
        expect(await exists(root.path, 'ember (2).png.json')).toBeTrue();
    });

    it('skips images already in the chosen library', async () => {
        const kept = new ArtAsset({ rootId: root.id, path: 'kept.png' });
        library.addAssets([kept]);
        const { done, skipped } = await move([kept]);
        expect(done).toEqual([]);
        expect(skipped).toEqual([{ asset: kept, reason: 'unchanged' }]);
    });
});
