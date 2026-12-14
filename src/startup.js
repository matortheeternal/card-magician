import { mountExtensions } from './shared/extensionManager.js';
import { flushBeforeExit, setupExitHandling } from './lifecycle.js';
import { loadTemplates } from './domain/template/templateRegistry.js';
import { loadGames, setGame } from './domain/game/gameManager.js';
import { chooseMseImport } from './domain/import/mse/importMseProject.js';
import { MSE_GAME } from './domain/import/mse/importMse.js';
import {
    chooseCardImageImport,
    getCardImageImportGames
} from './domain/import/images/importCardImages.js';
import imageCache from './domain/graphics/ImageCache.js';
import platform from './shared/platformAdapter.js';
import { loadExporters } from './domain/export/exporterManager.js';
import { loadCardskins } from './domain/cardskins/cardskinRegistry.js';
import { loadScripts } from './domain/scripts/scriptManager.js';
import { initializeAppearance } from './ui/appearance/appearance.js';
import { initializeLayout } from './ui/layout/workspaceLayout.js';
import { initializeColumnPreferences } from './ui/cardListColumns/columnPreferences.js';
import { initializeHotkeyBindings } from './ui/systems/hotkeyBindings.js';
import { startHotkeyDispatch } from './ui/systems/hotkeySystem.js';
import { maximizeAndRepaint } from './ui/systems/windowMaximize.js';
import { applyDeviceLayout } from './ui/systems/deviceLayout.js';
import { resetNavigationState } from './ui/systems/navigationSystem.js';
import { tagManager } from './domain/game/tagManager.js';
import {
    hideLoading,
    showLoading,
    showLoadingError
} from './ui/systems/loadingService.js';
import { emit } from './shared/htmlUtils.js';
import { serveRenderJobs } from './domain/export/renderWorkers/renderWorker.js';
import { registerAction } from './ui/systems/actionSystem.js';
import { createProjectAt, switchProject } from './domain/projects/projectManager.js';
import YAMLSerializer from './domain/projects/serializers/YAMLSerializer.js';
import { showWorkspaceUpdateNotices } from './ui/systems/updateNotices.js';
import { startInboxWatcher } from './domain/artLibrary/courier/InboxWatcher.js';
import { checkForApplicationUpdate } from './ui/systems/applicationUpdateCheck.js';
import {
    checkForExtensionUpdates, showWorkspaceExtensionUpdates
} from './ui/systems/extensionUpdateCheck.js';

const L = localize('main');
const startupLog = log('startup');
const report = createReporter({ unit: 'startup' });
let preparedGameId;
let loadedWorkspaceResources = false;

async function ensureDirectories() {
    await platform.createDirectory(appEnvironment.paths.data + '/cache/images');
    await platform.createDirectory(imageCache.cachePath);
}

async function setupPlatform() {
    await setupExitHandling();
    startupLog.debug('Platform initialized');
    startupLog.debug('Ensuring directories exist');
    await ensureDirectories();
    startupLog.debug('Directories created');
    startupLog.debug('Mounting directories');
    await mountExtensions();
    await platform.mount('/cache', appEnvironment.paths.data + '/cache');
    startupLog.debug('Mounts done');
}

function setupDevState() {
    if (!appEnvironment.isDevelopment) return;
    startupLog.info('Development mode detected');
    const devState = document.createElement('dev-state');
    document.body.appendChild(devState);
    return devState;
}

function artWorkspaceTab() {
    if (!platform.canManageArtLibrary) return { tab: '', panel: '' };
    return {
        tab: `<ltc-tab value="art">${L`Art`}</ltc-tab>`,
        panel: `<ltc-view value="art">
            <cm-art-workspace></cm-art-workspace>
        </ltc-view>`
    };
}

function showMainUI() {
    const art = artWorkspaceTab();
    document.querySelector('main').innerHTML = (
        `<cm-title-bar></cm-title-bar>
        <ltc-tabs id="workspace-tabs" publish="workspace" no-scroll-controls>
            <ltc-tab value="cards" active>${L`Cards`}</ltc-tab>
            ${art.tab}
            <ltc-tab value="statistics">${L`Statistics`}</ltc-tab>
            <ltc-tab value="settings">${L`Settings`}</ltc-tab>
        </ltc-tabs>
        <ltc-router id="workspace-router" subscribe="workspace">
            <ltc-view value="cards" active>
                <cm-display-card class="drawer-left"></cm-display-card>
                <cm-pane-resizer></cm-pane-resizer>
                <cm-card-list></cm-card-list>
                <cm-card-form class="drawer-right"></cm-card-form>
            </ltc-view>
            ${art.panel}
            <ltc-view value="statistics">
                <cm-project-stats></cm-project-stats>
            </ltc-view>
            <ltc-view value="settings">
                <cm-settings-workspace></cm-settings-workspace>
            </ltc-view>
        </ltc-router>`
    );
    const tabs = document.querySelector('#workspace-tabs');
    const router = document.querySelector('#workspace-router');
    const tabWorkspaces = {
        art: 'cm-art-workspace',
        settings: 'cm-settings-workspace',
        statistics: 'cm-project-stats'
    };
    tabs.addEventListener('ltc-selection-change', event => {
        if (event.target !== tabs) return;
        const selector = tabWorkspaces[event.detail.selection[0]];
        if (selector) router.querySelector(selector)?.activate();
    });
    const mobileActions = document.createElement('cm-mobile-actions');
    document.body.append(mobileActions);
    const floatingStatus = document.createElement('cm-floating-status');
    document.body.append(floatingStatus);
}

async function loadWorkspaceResources() {
    if (loadedWorkspaceResources) return;
    startupLog.debug('Loading templates');
    await loadTemplates();
    startupLog.debug('Loading exporters');
    await loadExporters();
    startupLog.debug('Loading cardskins');
    await loadCardskins();
    startupLog.debug('Loading scripts');
    await loadScripts();
    loadedWorkspaceResources = true;
}

async function prepareGameSession(gameId) {
    if (preparedGameId === gameId) return;
    startupLog.debug(`Setting game to ${gameId}`);
    await setGame(gameId);
    await loadWorkspaceResources();
    startupLog.debug('Loading tags');
    await tagManager.load();
    preparedGameId = gameId;
}

async function startGameSession(gameId, createProject, saveProject) {
    await prepareGameSession(gameId);
    startupLog.debug('Opening project');
    const project = await switchProject(createProject);
    await saveProject?.(project);
    await activeGame.config.addRecentProject();
    startupLog.info('Startup successful, loading UI');
    showMainUI();
    showWorkspaceUpdateNotices();
    startHotkeyDispatch();
    await maximizeAndRepaint();
    if (appEnvironment.args.includes('--test-exit')) {
        const { setupExitFixture } = await import('./shared/testing/exitFixture.js');
        await setupExitFixture();
    }
    hideLoading();
    emit(document.body, 'cm-loaded');
    void showWorkspaceExtensionUpdates();
}

function teardownWorkspaceChrome() {
    document.querySelector('cm-mobile-actions')?.remove();
    document.querySelector('cm-mobile-menu')?.remove();
    document.querySelector('cm-floating-status')?.remove();
    resetNavigationState();
}

function showStartScreen() {
    startupLog.info('Showing start screen');
    teardownWorkspaceChrome();
    document.querySelector('main').innerHTML = '<cm-start-screen></cm-start-screen>';
    hideLoading();
    return platform.compactWindow();
}

async function startApp() {
    startupLog.debug('Loading games');
    await loadGames();
    applyDeviceLayout();
    await showStartScreen();
}

async function startSession(start) {
    try {
        showLoading();
        await start();
    } catch (error) {
        startupLog.error('Startup error:', error);
        report('startup', error);
        showLoadingError();
    }
}

async function readProjectGame(filePath) {
    const { game } = await YAMLSerializer.load(filePath);
    return game;
}

registerAction('open-settings', section => {
    document.querySelector('cm-settings-workspace')?.open(section);
});

registerAction('return-to-start-screen', async () => {
    await flushBeforeExit();
    await showStartScreen();
});

registerAction('start-project', filePath => startSession(async () => {
    const gameId = await readProjectGame(filePath);
    await startGameSession(gameId, () => activeGame.Project.load(filePath));
}));

registerAction('start-mse-import', () => chooseMseImport((create, save) => {
    return startGameSession(MSE_GAME, create, save);
}));

function chooseCardImageGame() {
    const games = getCardImageImportGames();
    if (games.length < 2) return games[0]?.id;
    return dialog.choose(L`Which game are these card images for?`, {
        title: L`Import Card Images`,
        choices: games.map(game => ({ label: game.name, value: game.id }))
    });
}

registerAction('start-card-images-import', async () => {
    const gameId = await chooseCardImageGame();
    if (!gameId) return;
    return chooseCardImageImport((create, save) => {
        return startGameSession(gameId, create, save);
    });
});

registerAction('start-new-project', (gameId, filePath, options) => startSession(() => {
    return startGameSession(gameId, () => createProjectAt(filePath, options));
}));

window.addEventListener('resize', applyDeviceLayout.debounce(200));

// A hidden window that renders exports for the main window. It shows no
// interface and opens projects only for the jobs it is given.
async function startRenderWorker() {
    hideLoading();
    await initializeAppearance();
    await mountExtensions();
    await platform.mount('/cache', appEnvironment.paths.data + '/cache');
    await loadGames();
    applyDeviceLayout();
    await serveRenderJobs(prepareGameSession);
}

(async function() {
    try {
        if (appEnvironment.renderWorker) {
            await startRenderWorker();
            return;
        }
        await initializeAppearance();
        await initializeLayout();
        await initializeColumnPreferences();
        await initializeHotkeyBindings();
        await setupPlatform();
        const devState = setupDevState();
        await startApp();
        void checkForExtensionUpdates();
        void checkForApplicationUpdate();
        startInboxWatcher();
        if (devState) await devState.requestData();
        window.dispatchEvent(new CustomEvent('cm-loaded'));
        platform.ready();
    } catch (error) {
        startupLog.error('Startup error:', error);
        report('startup', error);
        showLoadingError();
    }
})();
