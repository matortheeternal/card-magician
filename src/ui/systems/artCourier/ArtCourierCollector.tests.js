import platform from '../../../shared/platformAdapter.js';
import { ArtLibrary } from '../../../domain/artLibrary/ArtLibrary.js';
import LibraryRoot from '../../../domain/artLibrary/LibraryRoot.js';
import { ArtCourierCollector } from './ArtCourierCollector.js';

const project = { filePath: '/sets/forest.cmproj' };

describe('Art Courier collector', () => {
    let folder;
    let inbox;
    let library;
    let collector;

    beforeEach(async () => {
        const data = appEnvironment.paths.data;
        folder = await platform.getJoinedPath(data, crypto.randomUUID());
        inbox = await platform.getJoinedPath(folder, 'inbox');
        await platform.createDirectory(inbox);
        const sidecar = JSON.stringify({ format: 'art-courier', version: 1 });
        const imagePath = await platform.getJoinedPath(inbox, 'ember.png');
        await platform.writeFile(imagePath, 'pixels');
        await platform.writeFile(`${imagePath}.json`, sidecar);
        library = new ArtLibrary();
        library.save = () => {};
        library.open = async () => {};
        library.indexer = { enqueue() {} };
        const preferences = { ready: async () => {}, isCollecting: true, folder: inbox };
        collector = new ArtCourierCollector({ library, preferences });
        spyOn(toast, 'info');
        spyOn(toast, 'success');
    });

    afterEach(async () => {
        await platform.rmrf(folder);
    });

    it('waits, and says so once, until the project has a primary folder', async () => {
        await collector.collect(project);
        await collector.collect(project);
        expect(toast.info).toHaveBeenCalledTimes(1);
        expect(await platform.checkFileExists(
            await platform.getJoinedPath(inbox, 'ember.png')
        )).toBeTrue();
    });

    it('collects into the project primary folder', async () => {
        const rootPath = await platform.getJoinedPath(folder, 'library');
        await platform.createDirectory(rootPath);
        const root = new LibraryRoot({ path: rootPath });
        library.roots = [root];
        library.togglePrimaryRoot(project, root);
        await collector.collect(project);
        expect(library.assetsOf(root).map(asset => asset.path)).toEqual(['ember.png']);
        expect(toast.success).toHaveBeenCalledTimes(1);
    });
});
