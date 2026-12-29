import platform from '../../../shared/platformAdapter.js';
import ArtAsset from '../ArtAsset.js';
import { ArtLibrary } from '../ArtLibrary.js';
import LibraryRoot from '../LibraryRoot.js';
import InboxRoot from '../courier/InboxRoot.js';
import MoveOperation from './MoveOperation.js';

const PIXELS = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
const CREDITS = {
    title: 'Ember Drake', artist: 'Jane Doe', platform: 'ArtStation',
    sourceUrl: 'https://www.artstation.com/artwork/aBc12'
};

function sidecarText(fields = CREDITS) {
    return JSON.stringify({ format: 'art-courier', version: 1, ...fields });
}

describe('Moving art between libraries', () => {
    let folder;
    let inbox;
    let root;
    let library;

    async function exists(...parts) {
        return platform.checkFileExists(await platform.getJoinedPath(...parts));
    }

    async function deliver(name, fields) {
        const imagePath = await inbox.filePath(name);
        await platform.writeBinaryFile(imagePath, PIXELS);
        await platform.writeFile(`${imagePath}.json`, sidecarText(fields));
    }

    async function scanInbox() {
        await library.scan(inbox);
        return library.assetsOf(inbox);
    }

    function move(assets, target = root) {
        return new MoveOperation(library, target).plan(assets).execute();
    }

    beforeEach(async () => {
        const { data } = appEnvironment.paths;
        folder = await platform.getJoinedPath(data, crypto.randomUUID());
        const rootPath = await platform.getJoinedPath(folder, 'library');
        await platform.createDirectory(rootPath);
        library = new ArtLibrary();
        library.save = () => {};
        library.indexer = { enqueue() {} };
        inbox = new InboxRoot(await platform.getJoinedPath(folder, 'Art Courier'));
        await inbox.prepare();
        root = new LibraryRoot({ path: rootPath });
        library.roots = [root];
        library.inbox = inbox;
    });

    afterEach(async () => {
        await platform.rmrf(folder);
    });

    it('lists inbox images with the credits from their sidecars', async () => {
        await deliver('ember.jpg');
        const [asset] = await scanInbox();
        expect(asset.path).toBe('ember.jpg');
        expect(asset.root).toBe(inbox);
        expect(asset).toEqual(jasmine.objectContaining(CREDITS));
    });

    it('moves an image and its sidecar into another library', async () => {
        await deliver('ember.jpg');
        const [asset] = await scanInbox();
        const { done } = await move([asset]);
        expect(done.length).toBe(1);
        expect(asset.root).toBe(root);
        expect(asset.path).toBe('ember.jpg');
        expect(library.assetsOf(root)).toEqual([asset]);
        expect(library.assetsOf(inbox)).toEqual([]);
        expect(await exists(root.path, 'ember.jpg')).toBeTrue();
        expect(await exists(root.path, 'ember.jpg.json')).toBeTrue();
        expect(await exists(inbox.path, 'ember.jpg')).toBeFalse();
    });

    it('places the image with the library organize pattern', async () => {
        root.organizePattern = '{artist}/{filename}{ext}';
        await deliver('ember.png');
        const [asset] = await scanInbox();
        await move([asset]);
        expect(asset.path).toBe('Jane Doe/ember.png');
        expect(await exists(root.path, 'Jane Doe', 'ember.png.json')).toBeTrue();
    });

    it('numbers the image when its name is taken', async () => {
        await platform.writeFile(await root.filePath('ember.png'), 'old');
        await deliver('ember.png');
        const [asset] = await scanInbox();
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

    it('fills missing credits on an identical image, trashing the copy', async () => {
        await deliver('ember.png');
        const [arrival] = await scanInbox();
        const hash = await platform.hashFile(await arrival.filePath());
        const kept = new ArtAsset({
            rootId: root.id, path: 'kept.png', hash, title: 'My title'
        });
        library.addAssets([kept]);
        const trashed = [];
        spyOn(platform, 'trashItem').and.callFake(async path => trashed.push(path));
        const { skipped } = await move([arrival]);
        expect(skipped).toEqual([{ asset: arrival, reason: 'duplicate' }]);
        expect(kept.title).toBe('My title');
        expect(kept.artist).toBe('Jane Doe');
        expect(trashed.length).toBe(2);
        expect(library.assets).toEqual([kept]);
    });
});
