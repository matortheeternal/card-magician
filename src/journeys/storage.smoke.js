import platform from '../shared/platformAdapter.js';
import imageCache from '../domain/graphics/ImageCache.js';
import { eventually } from '../shared/testing/testUtils.js';
import {
    clearStorage, findStorageEntry, openStorageSettings, storageUsage
} from '../shared/testing/steps/storage.js';

async function seedFile(...segments) {
    const filePath = await platform.getJoinedPath(...segments);
    await platform.writeBinaryFile(filePath, new Uint8Array(2048));
    return filePath;
}

async function expectCleared(settings, id, folder) {
    expect(await storageUsage(findStorageEntry(settings, id))).not.toBe('Empty');
    expect(await clearStorage(settings, id)).toBe('Empty');
    expect(await platform.getDiskUsage(folder)).toEqual({ size: 0, fileCount: 0 });
}

async function manageExtensions(workspace, settings) {
    const open = spyOn(workspace, 'open');
    const entry = findStorageEntry(settings, 'extensions');
    expect(await storageUsage(entry)).toContain('files');
    await window.cmTest.click(entry.actionButton);
    await eventually(() => open.calls.count() === 1);
    expect(open).toHaveBeenCalledWith('cm-extension-settings');
}

describe('Storage settings', () => {
    it('reports storage, clears what can be cleared, and links to extensions',
       async () => {
           const { data } = appEnvironment.paths;
           const errors = await platform.getJoinedPath(data, 'errors');
           await seedFile(imageCache.cachePath, 'img-seed.png');
           await seedFile(errors, 'errors-seed.md');
           const { workspace, settings } = await openStorageSettings();
           try {
               await expectCleared(settings, 'image-cache', imageCache.cachePath);
               await expectCleared(settings, 'error-reports', errors);
               await manageExtensions(workspace, settings);
           } finally {
               await window.cmTest.closeSettings();
           }
       }, 30000);
});
