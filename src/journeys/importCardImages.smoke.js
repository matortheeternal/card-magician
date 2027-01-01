import platform from '../shared/platformAdapter.js';
import { executeAction } from '../ui/systems/actionSystem.js';
import { mtgrrPreferences } from '../domain/import/images/mtgrrPreferences.js';
import { createProject } from '../domain/projects/projectManager.js';
import { eventually, expectCardData } from '../shared/testing/testUtils.js';
import { expectFileContent } from '../shared/testing/steps/disk.js';
import { dismissDialog } from '../shared/testing/steps/dialogs.js';
import { emptyDataFolder, reopenProject } from '../shared/testing/steps/projects.js';

const ONE_PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwAD'
    + 'hgGAWjR9awAAAABJRU5ErkJggg==';

function pngBytes() {
    return Uint8Array.from(atob(ONE_PIXEL), char => char.charCodeAt(0));
}

function cardRecord(imagePath, png) {
    return {
        image: imagePath,
        renderer: 'card-magician',
        layout: 'main',
        template: 'magic/M15/Main',
        faceSymbol: null,
        art: [{ slot: 'artImage', box: [56, 116, 636, 469], png }],
        fields: {
            name: 'Fixture Bear', manaCost: '{1}{G}', typeLine: 'Creature — Bear',
            power: '2', toughness: '2', rarity: 'uncommon'
        },
        rarityFrom: 'footer'
    };
}

async function chooseDestination(label) {
    const button = await eventually(() => {
        const buttons = document.querySelectorAll(
            'ltc-dialog.service-dialog [data-slot="footer"] ltc-button'
        );
        return [...buttons].find(button => button.textContent.trim() === label);
    });
    button.click();
}

async function prepareImages(folder, png) {
    const images = await platform.getJoinedPath(folder, 'images');
    await platform.createDirectory(folder);
    await platform.createDirectory(images);
    const imagePath = await platform.getJoinedPath(images, 'bear.png');
    await platform.writeBinaryFile(imagePath, png.buffer);
    spyOn(platform, 'openFolderDialog').and.resolveTo(images);
}

function stubCardReader(png) {
    const records = [];
    spyOnProperty(mtgrrPreferences, 'executable').and.returnValue('/bin/mtgrr');
    spyOn(platform, 'cardReaderStart').and.callFake(async (executable, imagePaths) => {
        records.push(...imagePaths.map(path => cardRecord(path, png)));
    });
    spyOn(platform, 'cardReaderNext').and.callFake(async () => records.shift() ?? null);
    spyOn(platform, 'cardReaderClose').and.resolveTo();
}

describe('Card image import', () => {
    let folder;

    afterEach(async () => {
        if (folder) await platform.rmrf(folder);
    });

    it('saves the art the card reader cut out as the card art', async () => {
        folder = await emptyDataFolder('imported-card-images');
        const png = pngBytes();
        await prepareImages(folder, png);
        stubCardReader(png);
        await createProject(await platform.getJoinedPath(folder, 'current.cmproj'));

        const importing = executeAction('import-card-images');
        await chooseDestination('Add to current project');
        await dismissDialog();
        await importing;

        const [bear] = (await reopenProject()).cards;
        expectCardData(bear.front, { name: 'Fixture Bear', manaCost: '1G' });
        const artPath = bear.files.get('front.artImage');
        expect(artPath).toMatch(/\.png$/);
        await expectFileContent(artPath, new File([png], 'art.png'));
    }, 30000);
});
