import platform from '../shared/platformAdapter.js';
import YAMLSerializer from '../domain/projects/serializers/YAMLSerializer.js';
import {
    createTestProject, deleteTestProject, eventually, flushCard
} from '../shared/testing/testUtils.js';
import { loadImageFixture } from '../shared/testing/steps/fixtures.js';
import {
    cardFilePaths, expectFileContent, expectFilesExist, expectFilesRemoved
} from '../shared/testing/steps/disk.js';
import { hotkeyBindings } from '../ui/systems/hotkeyBindings.js';
import { addNamedCard, selectCard } from '../shared/testing/steps/cardList.js';
import { undo } from '../shared/testing/steps/editMenu.js';
import {
    clickContextMenuItem, openCardContextMenu,
    submitProjectChooser
} from '../shared/testing/steps/contextMenu.js';

describe('Move cards', () => {
    let art, target;

    beforeAll(async () => {
        art = await loadImageFixture('art.jpg');
    });

    beforeEach(async () => {
        target = await createTestProject();
        await addNamedCard('Lightning Bolt', { artImage: art });
        await createTestProject();
    });

    afterEach(async () => {
        await flushCard();
        await deleteTestProject();
        try { await platform.rmrf(target.folderPath); } catch {}
    });

    function targetPath(card, key, baseName) {
        const filename = card.files.resolveDefinition(key).formatFilename(baseName);
        return platform.getJoinedPath(target.cardsFolderPath, filename);
    }

    async function waitUntilMoved(card) {
        await eventually(() => !activeProject.cards.includes(card));
    }

    async function moveWithProjectChooser(card) {
        const sourcePaths = cardFilePaths([card]);
        await openCardContextMenu(card);
        clickContextMenuItem('Choose project…');
        await submitProjectChooser(target.filePath);
        await waitUntilMoved(card);
        await expectFilesRemoved(sourcePaths);
    }

    async function expectDeduplicatedBolt(bolt) {
        const dataPath = await targetPath(bolt, 'data', 'Lightning Bolt-2');
        const artPath = await targetPath(bolt, 'front.artImage', 'Lightning Bolt-2');
        await expectFilesExist([dataPath]);
        await expectFileContent(artPath, art);
        const data = await YAMLSerializer.load(dataPath);
        expect(data.front.name).toBe('Lightning Bolt');
        expect(data.sequence).withContext('target numbers moved cards').toBeUndefined();
    }

    async function moveToMostRecentTarget(card) {
        await selectCard(card);
        const dropdown = document.querySelector(
            'title-bar-menu[data-menu-id="edit"] ltc-dropdown'
        );
        await dropdown.show();
        await dropdown.hide();
        await dropdown.show();

        const moveTo = [...dropdown.querySelectorAll('ltc-menu-item')]
            .find(item => item.hasSubmenu);
        const [firstTarget] = moveTo.submenu.querySelectorAll('ltc-menu-item');
        firstTarget.click();
        await eventually(() => !dropdown.open);
        await waitUntilMoved(card);
        await expectFilesExist([await targetPath(card, 'data', 'Shock')]);
    }

    it('reuses a context-menu move destination in Edit', async () => {
        const bolt = await addNamedCard('Lightning Bolt', { artImage: art });
        const shock = await addNamedCard('Shock');

        await moveWithProjectChooser(bolt);
        expect(activeProject.cards).toEqual([shock]);
        await expectDeduplicatedBolt(bolt);

        await moveToMostRecentTarget(shock);
        const bindings = [...hotkeyBindings.values()];
        for (const shortcut of ['Ctrl+C', 'Ctrl+V', 'Ctrl+D', 'Delete']) {
            const matches = bindings.filter(entry => entry.shortcuts.includes(shortcut));
            expect(matches.length)
                .withContext(shortcut).toBe(1);
        }
        await undo();
        expect(activeProject.cards).toEqual([shock]);
        await expectFilesExist([shock.files.get('data')]);
    }, 30000);
});
