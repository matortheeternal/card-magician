import platform from '../shared/platformAdapter.js';
import imageCache from '../domain/graphics/ImageCache.js';
import { eventually } from '../shared/testing/testUtils.js';
import { selectSettingsTab } from '../shared/testing/steps/settings.js';

const MEASURE_TIMEOUT = 20000;

function measured(entry) {
    return eventually(() => !entry.usageElement.textContent.includes('Measuring'), {
        timeout: MEASURE_TIMEOUT
    });
}

function findEntry(settings, id) {
    return [...settings.querySelectorAll('cm-storage-entry')]
        .find(entry => entry.location.id === id);
}

async function seedImageCache() {
    const filePath = await platform.getJoinedPath(imageCache.cachePath, 'img-seed.png');
    await platform.writeBinaryFile(filePath, new Uint8Array(2048));
}

async function clearImageCache(settings) {
    const entry = findEntry(settings, 'image-cache');
    await measured(entry);
    expect(entry.usageElement.textContent).not.toBe('Empty');
    await window.cmTest.click(entry.actionButton);
    await eventually(() => entry.usageElement.textContent === 'Empty');
}

async function manageExtensions(workspace, settings) {
    const open = spyOn(workspace, 'open');
    await window.cmTest.click(findEntry(settings, 'extensions').actionButton);
    await eventually(() => open.calls.count() === 1);
    expect(open).toHaveBeenCalledWith('cm-extension-settings');
}

describe('Storage settings', () => {
    it('reports storage, clears the image cache, and links to extensions', async () => {
        await seedImageCache();
        const workspace = await window.cmTest.openSettings();
        try {
            const settings = await selectSettingsTab(workspace, 'cm-storage-settings');
            await clearImageCache(settings);
            expect(await platform.getDiskUsage(imageCache.cachePath))
                .toEqual({ size: 0, fileCount: 0 });
            const extensions = findEntry(settings, 'extensions');
            await measured(extensions);
            expect(extensions.usageElement.textContent).toContain('files');
            await manageExtensions(workspace, settings);
        } finally {
            await window.cmTest.closeSettings();
        }
    }, 30000);
});
