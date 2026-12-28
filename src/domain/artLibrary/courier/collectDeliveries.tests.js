import platform from '../../../shared/platformAdapter.js';
import ArtAsset from '../ArtAsset.js';
import { ArtLibrary } from '../ArtLibrary.js';
import LibraryRoot from '../LibraryRoot.js';
import { collectDeliveries } from './collectDeliveries.js';
import { listDeliveries } from './courierInbox.js';

const PIXELS = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
const CREDITS = {
    title: 'Ember Drake', artist: 'Jane Doe', platform: 'ArtStation',
    sourceUrl: 'https://www.artstation.com/artwork/aBc12'
};

function sidecarText(fields = CREDITS) {
    return JSON.stringify({ format: 'art-courier', version: 1, ...fields });
}

function temporaryFolder() {
    return platform.getJoinedPath(appEnvironment.paths.data, crypto.randomUUID());
}

describe('Collecting Art Courier downloads', () => {
    let folder;
    let inbox;
    let root;
    let library;

    function inboxPath(name) {
        return platform.getJoinedPath(inbox, name);
    }

    async function writeImage(name) {
        await platform.writeBinaryFile(await inboxPath(name), PIXELS);
    }

    async function deliver(imageName, fields) {
        await writeImage(imageName);
        const sidecarPath = await inboxPath(`${imageName}.json`);
        await platform.writeFile(sidecarPath, sidecarText(fields));
    }

    async function exists(...parts) {
        return platform.checkFileExists(await platform.getJoinedPath(...parts));
    }

    async function collectAll() {
        return collectDeliveries(await listDeliveries(inbox), library, root);
    }

    beforeEach(async () => {
        folder = await temporaryFolder();
        inbox = await platform.getJoinedPath(folder, 'Art Courier');
        const rootPath = await platform.getJoinedPath(folder, 'library');
        await platform.createDirectory(inbox);
        await platform.createDirectory(rootPath);
        library = new ArtLibrary();
        library.save = () => {};
        library.indexer = { enqueue() {} };
        root = new LibraryRoot({ path: rootPath });
        library.roots = [root];
    });

    afterEach(async () => {
        await platform.rmrf(folder);
    });

    it('lists only complete Art Courier pairs', async () => {
        await deliver('ember.jpg');
        await writeImage('lone.png');
        await platform.writeFile(await inboxPath('missing.png.json'), sidecarText());
        await deliver('notes.txt');
        await writeImage('other.png');
        await platform.writeFile(await inboxPath('other.png.json'), '{}');
        const deliveries = await listDeliveries(inbox);
        expect(deliveries.map(delivery => delivery.imageName)).toEqual(['ember.jpg']);
    });

    it('moves a new image and its sidecar into the folder with credits', async () => {
        await deliver('jane-doe-ember-drake.jpg');
        const [result] = await collectAll();
        expect(result.isDuplicate).toBeFalse();
        expect(result.asset.path).toBe('jane-doe-ember-drake.jpg');
        expect(result.asset).toEqual(jasmine.objectContaining(CREDITS));
        expect(result.asset.hash).toMatch(/^[0-9a-f]{64}$/);
        expect(library.assetsOf(root)).toEqual([result.asset]);
        expect(await exists(root.path, 'jane-doe-ember-drake.jpg')).toBeTrue();
        expect(await exists(root.path, 'jane-doe-ember-drake.jpg.json')).toBeTrue();
        expect(await listDeliveries(inbox)).toEqual([]);
    });

    it('places the image with the folder organize pattern', async () => {
        root.organizePattern = '{artist}/{filename}{ext}';
        await deliver('ember.png');
        const [{ asset }] = await collectAll();
        expect(asset.path).toBe('Jane Doe/ember.png');
        expect(await exists(root.path, 'Jane Doe', 'ember.png.json')).toBeTrue();
    });

    it('numbers the image when its name is taken', async () => {
        const taken = await platform.getJoinedPath(root.path, 'ember.png');
        await platform.writeFile(taken, 'old');
        await deliver('ember.png');
        const [{ asset }] = await collectAll();
        expect(asset.path).toBe('ember (2).png');
        expect(await exists(root.path, 'ember (2).png.json')).toBeTrue();
    });

    it('fills missing credits on an identical image, discarding it', async () => {
        await deliver('ember.png');
        const hash = await platform.hashFile(await inboxPath('ember.png'));
        const existing = new ArtAsset({
            rootId: root.id, path: 'kept.png', hash, title: 'My title'
        });
        library.addAssets([existing]);
        const trashed = [];
        spyOn(platform, 'trashItem')
            .and.callFake(async path => trashed.push(path));
        const [result] = await collectAll();
        expect(result).toEqual({ isDuplicate: true, asset: existing });
        expect(existing.title).toBe('My title');
        expect(existing.artist).toBe('Jane Doe');
        expect(trashed.length).toBe(2);
        expect(library.assets).toEqual([existing]);
    });
});
