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

    it('numbers custom mono-colored cards after green and before gold', () => {
        const { symbolRegistry } = activeGame.ManaScribe;
        symbolRegistry.addColor({ id: 'O', name: 'Orange' });
        try {
            const project = new activeGame.Project({ collectorNumberFormat: 'four' });
            installProject(project);
            const cards = ['{W}{U}', '{O}', '{G}', '{W}'].map((manaCost, index) => {
                const card = addCard(project, `Card ${index}`);
                card.front.manaCost = activeGame.ManaScribe.ManaCost.parse(manaCost);
                return card;
            });
            changed(project, 'cards');
            expect(cards.map(card => card.front.autoCollectorNumber))
                .toEqual(['0004', '0003', '0002', '0001']);
        } finally {
            symbolRegistry.remove('O');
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
        expect(project.version).toBe(2);
        const chosen = new activeGame.Project({ version: 1, stampBehavior: 'allHolo' });
        expect(chosen.stampBehavior).toBe('allHolo');
    });
});

describe('Magic project collections', () => {
    useGame('magic');

    let folder;
    let previousProject;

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
    });

    afterEach(async () => {
        await activeGame.useProjectCollections(previousProject);
        await platform.rmrf(folder);
    });

    it('loads the custom items stored with the project', async () => {
        const borders = await platform.getJoinedPath(folder, 'custom', 'borderColors');
        await platform.createDirectory(borders);
        await platform.writeFile(
            await platform.getJoinedPath(borders, 'Teal.yml'), 'color: "#008080"\n'
        );
        const project = await projectAt({ title: 'Stored' });
        await project.prepareForCards();
        expect(activeGame.borderColors.custom)
            .toEqual([jasmine.objectContaining({ id: 'Teal', color: '#008080' })]);
    });

    it('starts projects without custom items empty', async () => {
        const project = await projectAt({ title: 'Empty' });
        await project.prepareForCards();
        expect(activeGame.borderColors.custom).toEqual([]);
    });
});
