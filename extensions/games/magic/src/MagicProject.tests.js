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

    it('replaces a retired default stamp', () => {
        const defaultStamp = data => new activeGame.Project(data).defaultStamp;
        expect(defaultStamp({ defaultStamp: 'alchemy' })).toBe('standard');
        expect(defaultStamp({ defaultStamp: 'universes-beyond-rabbit' }))
            .toBe('universes-beyond');
        expect(defaultStamp({ defaultStamp: 'heart' })).toBe('heart');
        expect(defaultStamp({})).toBe('standard');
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

    it('adopts legacy hex border colors before set-status is registered', async () => {
        window.actions.get.withArgs('set-status').and.returnValue(undefined);
        const cardsFolder = await platform.getJoinedPath(folder, 'cards');
        await platform.createDirectory(cardsFolder);
        const projectPath = await platform.getJoinedPath(folder, 'set.cmproj');
        await platform.writeFile(projectPath, 'game: magic\ntitle: Legacy Borders\n');
        await platform.writeFile(
            await platform.getJoinedPath(cardsFolder, 'Bear.yml'),
            [
                'front:',
                '  template: magic/M15/Main',
                '  name: Bear',
                '  superType: Creature',
                '  subType: Bear',
                '  power: "2"',
                '  toughness: "2"',
                '  showPT: true',
                '  borderColor: "#9f1bec"',
                ''
            ].join('\n')
        );

        const project = await activeGame.Project.load(projectPath);
        expect(project.cards.length).toBe(1);
        const [bear] = project.cards;
        expect(activeGame.borderColors.custom).toEqual([
            jasmine.objectContaining({ id: '#9f1bec', name: '#9f1bec', color: '#9f1bec' })
        ]);
        expect(bear.front.borderColor).toBe('#9f1bec');
        expect(activeGame.borderColors.colorFor(bear.front.borderColor)).toBe('#9f1bec');

        await activeGame.customBorderColorManager.flush();
        const savedPreset = await platform.readFile(
            await platform.getJoinedPath(folder, 'custom', 'borderColors', '#9f1bec.yml')
        );
        expect(savedPreset).toContain('color: \'#9f1bec\'');
    });
});
