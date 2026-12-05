import platform from '../platformAdapter.js';
import ProjectCollectionManager from './ProjectCollectionManager.js';
import ImageFieldValue from '../../domain/card/ImageFieldValue.js';
import { readFileEntries } from '../fsUtils.js';
import { openContext, restoreContext } from '../../ui/systems/objectUrlSystem.js';

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="18"/>';

function svgImage() {
    const url = URL.createObjectURL(new Blob([SVG], { type: 'image/svg+xml' }));
    const image = new ImageFieldValue(url, 12, 18);
    image.dirty = true;
    return image;
}

describe('ProjectCollectionManager', () => {
    let folder;
    let project;
    let manager;
    let onRename;
    let previousContext;

    const stampsPath = (...parts) =>
        platform.getJoinedPath(folder, 'custom', 'stamps', ...parts);
    const storedFiles = async () =>
        (await readFileEntries(await stampsPath())).map(({ entry }) => entry).sort();

    async function reload() {
        const reloaded = new ProjectCollectionManager(manager.options);
        await reloaded.bind(project);
        return reloaded;
    }

    beforeEach(async () => {
        spyOn(window.actions, 'get').and.callThrough()
            .withArgs('set-status').and.returnValue(() => {});
        previousContext = openContext();
        folder = await platform.getJoinedPath(appEnvironment.paths.data, 'collections');
        await platform.rmrf(folder);
        project = { folderPath: folder };
        onRename = jasmine.createSpy('onRename');
        manager = new ProjectCollectionManager({
            name: 'stamps',
            matches: (item, name) => item.name === name,
            create: name => ({ name, backing: 'round' }),
            reservedNames: () => ['standard'],
            onRename
        });
        await manager.bind(project);
    });

    afterEach(async () => {
        await manager.flush();
        await platform.rmrf(folder);
        restoreContext(previousContext);
    });

    it('stores each item as a named YAML file with its image beside it', async () => {
        const stamp = manager.create('Phoenix');
        stamp.image = svgImage();
        await manager.write();
        expect(stamp.id).toBe('Phoenix');
        expect(await storedFiles()).toEqual(['Phoenix.svg', 'Phoenix.yml']);
        const yaml = await platform.readFile(await stampsPath('Phoenix.yml'));
        expect(yaml).toContain('backing: round');
        expect(yaml).not.toContain('Phoenix');

        const [loaded] = (await reload()).collection;
        expect(loaded.id).toBe('Phoenix');
        expect(loaded.name).toBe('Phoenix');
        expect(await (await fetch(loaded.image.imageUrl)).text()).toBe(SVG);
    });

    it('names images by field when an item has several', async () => {
        const stamp = manager.create('Phoenix');
        stamp.image = svgImage();
        stamp.mask = svgImage();
        await manager.write();
        expect(await storedFiles())
            .toEqual(['Phoenix - image.svg', 'Phoenix - mask.svg', 'Phoenix.yml']);
    });

    it('loads files copied or renamed outside the app', async () => {
        manager.create('Phoenix').image = svgImage();
        await manager.write();
        for (const extension of ['.yml', '.svg']) {
            const source = await stampsPath(`Phoenix${extension}`);
            await platform.moveFile(source, await stampsPath(`Owl${extension}`));
        }
        const [owl] = (await reload()).collection;
        expect(owl.name).toBe('Owl');
        expect(await (await fetch(owl.image.imageUrl)).text()).toBe(SVG);
    });

    it('renames files and reports the new name when an item is renamed', async () => {
        const stamp = manager.create('Phoenix');
        stamp.image = svgImage();
        await manager.write();
        stamp.name = 'Firebird';
        await manager.write();
        expect(stamp.id).toBe('Firebird');
        expect(await storedFiles()).toEqual(['Firebird.svg', 'Firebird.yml']);
        expect(onRename).toHaveBeenCalledWith('Phoenix', 'Firebird');
    });

    it('keeps names unique among items and reserved names', () => {
        expect(manager.create('Phoenix').id).toBe('Phoenix');
        expect(manager.create('phoenix').id).toBe('phoenix-2');
        expect(manager.create('Standard').id).toBe('Standard-2');
    });

    it('deletes only the files of a removed item', async () => {
        const phoenix = manager.create('Phoenix');
        phoenix.image = svgImage();
        manager.create('Dragon').image = svgImage();
        await manager.write();
        const notes = await stampsPath('notes.txt');
        await platform.writeFile(notes, 'mine');
        manager.remove(phoenix);
        await manager.write();
        expect(await storedFiles()).toEqual(['Dragon.svg', 'Dragon.yml', 'notes.txt']);
    });

    it('names adopted items and reports their previous ids', () => {
        const renames = manager.adopt([{ id: 'custom_owl', name: 'Owl' }]);
        expect(manager.collection.map(item => item.id)).toEqual(['Owl']);
        expect(renames).toEqual([['custom_owl', 'Owl']]);
    });

    it('keeps items in memory for a project without a folder', async () => {
        await manager.bind({});
        manager.create('Phoenix');
        await manager.write();
        expect(manager.collection.map(item => item.name)).toEqual(['Phoenix']);
        expect(manager.isStored).toBeFalse();
        expect(await platform.checkFolderExists(await stampsPath())).toBeFalse();
    });
});
