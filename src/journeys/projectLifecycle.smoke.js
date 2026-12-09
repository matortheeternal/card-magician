import { PDFDocument } from 'pdf-lib';
import platform from '../shared/platformAdapter.js';
import YAMLSerializer from '../domain/projects/serializers/YAMLSerializer.js';
import {
    createCard, eventually, expectFilesToMatch, flushCard, setCardFields
} from '../shared/testing/testUtils.js';
import { finishProgress } from '../shared/testing/steps/progress.js';
import { getActiveModal } from '../ui/modals/modalManager.js';
import PrintPage from '../domain/export/PrintPdfExporter/PrintPage.js';
import { executeAction } from '../ui/systems/actionSystem.js';
import { checkForApplicationUpdate } from '../ui/systems/applicationUpdateCheck.js';
import { trackAvailableUpdates } from '../domain/extensions/updateAvailability.js';

const PROJECT_NAME = 'Lifecycle Set';

function nextEvent(target, eventName) {
    return new Promise(resolve => {
        target.addEventListener(eventName, resolve, { once: true });
    });
}

function typeInto(input, value) {
    input.value = value;
    input.dispatchEvent(new Event('sl-input', { bubbles: true, composed: true }));
}

function findMenuItem(menuId, label) {
    const items = document.querySelectorAll(
        `title-bar-menu[data-menu-id="${menuId}"] sl-menu-item`
    );
    return [...items].find(item => {
        return item.querySelector('.menu-item > div')?.textContent.trim() === label;
    });
}

async function dismissUpdateNotice(notice) {
    const later = notice.querySelector('[data-click-action="later"]');
    await later.updateComplete;
    later.click();
    await eventually(() => !notice.isConnected);
}

async function verifyStartScreenUpdateNotices() {
    const start = document.querySelector('cm-start-screen');
    spyOn(platform, 'checkApplicationUpdate').and.resolveTo({ version: '9.0.0' });
    const download = spyOn(platform, 'downloadApplicationUpdate').and.resolveTo();
    const restart = spyOn(platform, 'restartForApplicationUpdate').and.resolveTo();
    const installed = [{ id: 'frame', type: 'cardpart', version: '1.0.0', metadata: {} }];
    const catalog = [{ id: 'frame', type: 'cardpart', metadata: { version: '1.1.0' } }];
    const extensionTab = start.querySelector('[data-tab-id="extensions"]');
    trackAvailableUpdates(installed, catalog);
    expect(extensionTab.textContent).toBe('Extensions (1)');
    expect(getComputedStyle(start).visibility).toBe('visible');
    expect(document.querySelector('cm-extension-update-notice')).toBeNull();
    await checkForApplicationUpdate();
    const application = document.querySelector('cm-application-update-notice');
    try {
        expect(getComputedStyle(start).visibility).toBe('hidden');
        expect(application.alert).toBeNull();
        expect(download).not.toHaveBeenCalled();
        const install = application.querySelector('[data-click-action="install"]');
        await install.updateComplete;
        install.click();
        const restartButton = await eventually(() => {
            return application.querySelector('[data-click-action="restart"]');
        });
        await restartButton.updateComplete;
        expect(download).toHaveBeenCalledTimes(1);
        restartButton.click();
        expect(restart).toHaveBeenCalledTimes(1);
        await dismissUpdateNotice(application);
        expect(getComputedStyle(start).visibility).toBe('visible');
    } finally {
        application?.remove();
        trackAvailableUpdates(installed, []);
        expect(extensionTab.textContent).toBe('Extensions');
    }
}

async function createProjectFromStartScreen(folder) {
    const startScreen = await eventually(() => {
        return document.querySelector('cm-start-screen cm-project-select');
    });
    startScreen.querySelector('[data-click-action="newProject"]').click();
    const form = await eventually(() => document.querySelector('cm-new-project-form'));
    const fields = form.locationFields;
    await eventually(() => fields.folderInput.value);
    typeInto(fields.nameInput, PROJECT_NAME);
    fields.setFolder(folder);
    expect(form.gameSelect.selectedGameId).toBe('magic');
    await form.createButton.updateComplete;
    const loaded = nextEvent(document.body, 'cm-loaded');
    form.createButton.click();
    await loaded;
}

async function exportAll() {
    findMenuItem('export', 'Export All').click();
    await finishProgress('export');
}

async function cancelImageExport() {
    const exportRun = executeAction('run-exporter', 'CardImagesExporter');
    const button = getActiveModal().querySelector('[data-click-action="cancel"]');
    await button.updateComplete;
    button.click();
    await exportRun;
    expect(getActiveModal()).toBeNull();
}

async function cancelPrintAfterFirstFace() {
    const drawFace = PrintPage.prototype.drawFace;
    const draw = spyOn(PrintPage.prototype, 'drawFace');
    draw.and.callFake(async function(...args) {
        await drawFace.apply(this, args);
        getActiveModal().querySelector('[data-click-action="cancel"]').click();
    });
    await executeAction('run-exporter', 'PrintPdfExporter');
    draw.and.callThrough();
    expect(draw).toHaveBeenCalledTimes(1);
    expect(getActiveModal()).toBeNull();
    const pdfPath = await platform.getJoinedPath(
        activeProject.folderPath, 'dist', 'print', 'cards.pdf'
    );
    expect(await platform.checkFileExists(pdfPath)).toBeFalse();
}

async function closeDuringImageExport() {
    const write = platform.writeBinaryFile.bind(platform);
    const writeSpy = spyOn(platform, 'writeBinaryFile');
    writeSpy.and.callFake(async (...args) => {
        await write(...args);
        const modal = getActiveModal();
        modal.querySelector('.close-modal [data-click-action="close"]').click();
        expect(getActiveModal()).toBe(modal);
        expect(modal.title).toBe('Cancelling...');
    });

    await executeAction('run-exporter', 'CardImagesExporter');
    expect(writeSpy).toHaveBeenCalledTimes(1);
    writeSpy.and.callThrough();

    expect(getActiveModal()).toBeNull();
}

async function printProject() {
    const open = spyOn(platform, 'sysopen').and.resolveTo();
    findMenuItem('file', 'Print').click();
    await finishProgress('print');
    await eventually(() => open.calls.count() === 1);
    const [pdfPath] = open.calls.mostRecent().args;
    return PDFDocument.load(await platform.readBinaryFile(pdfPath));
}

async function reopenFromRecentProjects() {
    const previous = activeProject;
    findMenuItem('file', `${PROJECT_NAME}.cmproj`).click();
    await eventually(() => activeProject !== previous);
}

describe('Project lifecycle', () => {
    let folder, art;

    beforeAll(async () => {
        folder = await platform.getJoinedPath(appEnvironment.paths.data, 'lifecycle');
        try { await platform.rmrf(folder); } catch {}
        const response = await fetch('/tests/fixtures/art.jpg');
        art = new File([await response.blob()], 'art.jpg', { type: 'image/jpeg' });
    });

    afterAll(async () => {
        await platform.rmrf(folder);
    });

    const flow = 'creates a project from the start screen, exports it, and reopens it';

    it(flow, async () => {
        await verifyStartScreenUpdateNotices();
        await createProjectFromStartScreen(folder);
        const projectPath = await platform.getJoinedPath(
            folder, PROJECT_NAME, `${PROJECT_NAME}.cmproj`
        );
        expect(activeProject.filePath).toBe(projectPath);

        const card = await createCard();
        await setCardFields({ name: 'Lifecycle Bear', artImage: art });
        await flushCard();
        await createCard();
        await setCardFields({ name: 'Second Lifecycle Bear' });
        await flushCard();
        await cancelImageExport();
        expect(Object.keys(activeProject.exportInfo).length).toBe(0);
        await cancelPrintAfterFirstFace();

        await closeDuringImageExport();
        expect(Object.keys(activeProject.exportInfo).length).toBe(1);

        await exportAll();
        expect(Object.keys(activeProject.exportInfo).length).toBe(2);
        const exported = activeProject.exportInfo[card.baseName].imageExports.front;
        const exportedPath = await platform.getJoinedPath(
            activeProject.folderPath, 'dist', exported.filePath
        );
        expect(await platform.checkFileExists(exportedPath)).toBeTrue();
        expect(await platform.checkFileExists(activeProject.exportInfoPath)).toBeTrue();

        const printed = await printProject();
        expect(printed.getPageCount()).toBe(2);
        expect(printed.getPage(0).getWidth()).toBeCloseTo(612, 0);
        expect(printed.getPage(0).getHeight()).toBeCloseTo(792, 0);

        await activeProject.save();
        const savedProject = await YAMLSerializer.load(projectPath);
        expect(Object.hasOwn(savedProject, 'exportInfo')).toBeFalse();

        await reopenFromRecentProjects();
        expect(activeProject.filePath).toBe(projectPath);
        const reopened = activeProject.cards.find(card => {
            return card.front.name === 'Lifecycle Bear';
        });
        expect(reopened.front.name).toBe('Lifecycle Bear');
        const artPath = reopened.files.get('front.artImage');
        const artBytes = await platform.readBinaryFile(artPath);
        await expectFilesToMatch(new File([artBytes], ''), art);
        expect(activeProject.exportInfo[reopened.baseName].imageExports.front)
            .toEqual(exported);
    }, 60000);
});
