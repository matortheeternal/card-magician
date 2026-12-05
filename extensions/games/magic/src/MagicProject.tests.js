import platform from '../../../../src/shared/platformAdapter.js';
import { installProject } from '../../../../src/domain/projects/projectManager.js';
import { buildCard } from '../../../../src/domain/card/cardBuilder.js';
import RenderScheduler from '../../../../src/domain/template/renderScheduler.js';
import { useGame } from '../../../../src/shared/testing/gameFixture.js';

describe('Magic auto numbering', () => {
    useGame('magic');

    function addCard(project, name) {
        const card = new activeGame.Card({ front: { template: 'magic/M15/Main', name } });
        project.cards.push(card);
        changed(project, 'cards');
        return card;
    }

    it('renumbers cards and the open editor as soon as cards change', async () => {
        const project = new activeGame.Project({ collectorNumberFormat: 'four' });
        installProject(project);
        const zebra = addCard(project, 'Zebra');
        expect(zebra.front.autoCollectorNumber).toBe('0001');
        const editor = await buildCard(zebra);
        try {
            expect(editor.front.autoCollectorNumber).toBe('0001');
            addCard(project, 'Aardvark');
            expect(zebra.front.autoCollectorNumber).toBe('0002');
            expect(editor.front.autoCollectorNumber).toBe('0002');
            zebra.front.name = 'Aaa';
            changed(project, 'cards');
            expect(editor.front.autoCollectorNumber).toBe('0001');
        } finally {
            await RenderScheduler.settle();
            await editor.front.pendingWork.settled();
            editor.front.dispose();
        }
    });
});

describe('Magic project stamp defaults', () => {
    useGame('magic');

    it('holostamps rares in new projects', () => {
        expect(new activeGame.Project().stampBehavior).toBe('raresHolo');
    });

    it('leaves projects from before stamps unstamped', () => {
        const project = new activeGame.Project({ version: 1 });
        expect(project.stampBehavior).toBe('none');
        expect(project.version).toBe(3);
        const chosen = new activeGame.Project({ version: 1, stampBehavior: 'allHolo' });
        expect(chosen.stampBehavior).toBe('allHolo');
    });
});

describe('Magic project collections', () => {
    useGame('magic');

    const userBorders = [{ id: 'custom_teal', name: 'Teal', color: '#008080' }];
    let folder;
    let previousProject;
    let userFile;

    async function projectAt(data) {
        const project = new activeGame.Project(data);
        await project.setFilePath(await platform.getJoinedPath(folder, 'set.cmproj'));
        return project;
    }

    beforeEach(async () => {
        spyOn(window.actions, 'get').and.callThrough()
            .withArgs('set-status').and.returnValue(() => {});
        previousProject = window.activeProject;
        const { data } = appEnvironment.paths;
        folder = await platform.getJoinedPath(data, 'collections-set');
        await platform.rmrf(folder);
        userFile = activeGame.manageCollection({
            path: () => [appEnvironment.paths.data, 'magic', 'customBorderColors.yml']
        });
        userFile.collection = userBorders;
        await userFile.write();
    });

    afterEach(async () => {
        await activeGame.useProjectCollections(previousProject);
        await platform.rmrf(folder);
        await platform.rmrf(await userFile.path);
    });

    it('copies per-user items into projects saved before collections moved', async () => {
        const project = await projectAt({ version: 2, title: 'Old' });
        await project.prepareForCards();
        const names = activeGame.borderColors.custom.map(border => border.name);
        expect(names).toEqual(['Teal']);
        await activeGame.customBorderColorManager.flush();
        const saved = await platform.getJoinedPath(
            folder, 'custom', 'borderColors', 'Teal.yml'
        );
        expect(await platform.readFile(saved)).toContain('#008080');
    });

    it('leaves current projects with only their own items', async () => {
        const project = await projectAt({ version: 3, title: 'Current' });
        await project.prepareForCards();
        expect(activeGame.borderColors.custom).toEqual([]);
    });
});
