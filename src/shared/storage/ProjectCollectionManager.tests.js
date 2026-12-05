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
    let previousContext;

    const customPath = (...parts) => platform.getJoinedPath(folder, 'custom', ...parts);
    const imageFiles = async () =>
        (await readFileEntries(await customPath('stamps'))).map(({ entry }) => entry);

    beforeEach(async () => {
        spyOn(window.actions, 'get').and.callThrough()
            .withArgs('set-status').and.returnValue(() => {});
        previousContext = openContext();
        folder = await platform.getJoinedPath(appEnvironment.paths.data, 'collections');
        await platform.rmrf(folder);
        project = { folderPath: folder };
        manager = new ProjectCollectionManager({
            name: 'stamps',
            matches: (item, name) => item.name === name,
            create: name => ({ id: `custom_${name.toLowerCase()}`, name })
        });
        await manager.bind(project);
    });

    afterEach(async () => {
        await manager.flush();
        await platform.rmrf(folder);
        restoreContext(previousContext);
    });

    it('saves items as YAML and their images as files beside the project', async () => {
        const stamp = manager.create('Phoenix');
        stamp.image = svgImage();
        await manager.write();
        const yaml = await platform.readFile(await customPath('stamps.yml'));
        expect(yaml).toContain('file: custom_phoenix-image.svg');
        expect(yaml).not.toContain('base64');
        expect(await imageFiles()).toEqual(['custom_phoenix-image.svg']);

        const reloaded = new ProjectCollectionManager(manager.options);
        await reloaded.bind(project);
        const [loaded] = reloaded.collection;
        expect(loaded.name).toBe('Phoenix');
        expect(loaded.image.file).toBe('custom_phoenix-image.svg');
        expect(await (await fetch(loaded.image.imageUrl)).text()).toBe(SVG);
        expect(reloaded.isStored).toBeTrue();
    });

    it('removes image files no longer used by any item', async () => {
        const phoenix = manager.create('Phoenix');
        phoenix.image = svgImage();
        manager.create('Dragon').image = svgImage();
        await manager.write();
        manager.remove(phoenix);
        await manager.write();
        expect(await imageFiles()).toEqual(['custom_dragon-image.svg']);
    });

    it('keeps items in memory for a project without a folder', async () => {
        await manager.bind({});
        manager.create('Phoenix');
        await manager.write();
        expect(manager.collection.map(item => item.name)).toEqual(['Phoenix']);
        expect(manager.isStored).toBeFalse();
        expect(await platform.checkFolderExists(await customPath())).toBeFalse();
    });
});
