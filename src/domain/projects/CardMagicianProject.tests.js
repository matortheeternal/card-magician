import platform from '../../shared/platformAdapter.js';
import ImageFieldValue from '../card/ImageFieldValue.js';
import YAMLSerializer from './serializers/YAMLSerializer.js';
import { useGame } from '../../shared/testing/gameFixture.js';
import { useProjectOnDisk } from '../../shared/testing/projectFixture.js';

describe('Project loading', () => {
    useGame('magic');
    useProjectOnDisk('project-loading');

    async function writeCard(fileName, data) {
        const folder = activeProject.cardsFolderPath;
        const path = await platform.getJoinedPath(folder, fileName);
        await YAMLSerializer.save(path, { front: { name: fileName }, ...data });
    }

    async function loadProject() {
        await activeProject.save();
        return activeGame.Project.load(activeProject.filePath);
    }

    it('loads cards in creation order, then unnumbered cards by file name', async () => {
        await platform.createDirectory(activeProject.cardsFolderPath);
        await writeCard('Zebra.yml', { sequence: 2 });
        await writeCard('Lightning Bolt.yml', {});
        await writeCard('Ant.yml', { sequence: 1 });
        await writeCard('Lightning Bolt-2.yml', {});

        const project = await loadProject();

        expect(project.cards.map(card => card.front.name)).toEqual([
            'Ant.yml', 'Zebra.yml', 'Lightning Bolt-2.yml', 'Lightning Bolt.yml'
        ]);
        expect(project.cards.map(card => card.sequence)).toEqual([1, 2, 3, 4]);
        const next = new activeGame.Card();
        project.numberCard(next);
        expect(next.sequence).toBe(5);
    });

    it('indexes keywords across faces without saving them', async () => {
        await platform.createDirectory(activeProject.cardsFolderPath);
        const front = {
            rulesText: 'Flying, trample\nTarget creature gains haste.',
            adventure: { rulesText: 'Vigilance' }
        };
        await writeCard('Keywords.yml', { front, back: { rulesText: 'Trample' } });
        const project = await loadProject();
        const [card] = project.cards;

        expect(card.keywords).toEqual(['flying', 'trample', 'vigilance']);
        expect(activeGame.filter(project.cards, 'kw:trample')).toEqual([card]);
        expect(activeGame.filter(project.cards, 'kw:haste')).toEqual([]);

        card.front.rulesText = 'Flying';
        card.back.rulesText = '';
        await card.saveData();
        const path = await platform.getJoinedPath(
            project.cardsFolderPath, 'Keywords.yml'
        );
        const saved = await YAMLSerializer.load(path);
        expect(saved.keywords).toBeUndefined();
        expect(card.keywords).toEqual(['flying', 'vigilance']);
        expect(activeGame.filter(project.cards, 'kw:trample')).toEqual([]);
    });

    function createBackImageValue() {
        const canvas = document.createElement('canvas');
        canvas.width = 12;
        canvas.height = 16;
        canvas.getContext('2d').fillRect(0, 0, canvas.width, canvas.height);
        const value = new ImageFieldValue(canvas.toDataURL('image/png'), 12, 16);
        value.dirty = true;
        return value;
    }

    it('falls back to the game back image and drops defaultBackImage', async () => {
        await YAMLSerializer.save(activeProject.filePath, {
            game: 'magic',
            defaultBackImage: 'games/magic/assets/back.png'
        });
        const project = await activeGame.Project.load(activeProject.filePath);

        expect(project.defaultBackImage).toBeUndefined();
        expect(project.backImage.imageUrl).toBeNull();
        expect(project.backImageUrl).toBe('/extensions/games/magic/assets/back.webp');

        await project.save();
        const saved = await YAMLSerializer.load(project.filePath);
        expect(saved.defaultBackImage).toBeUndefined();
        expect(saved.backImage).toBeUndefined();
    });

    it('saves, autoloads, and removes a custom back.png', async () => {
        activeProject.backImage = createBackImageValue();
        const loaded = await loadProject();

        expect(await platform.checkFileExists(loaded.backImagePath)).toBe(true);
        expect(loaded.backImage.imageUrl).toBe('/project/back.png');
        expect(loaded.backImage.width).toBe(12);
        expect(loaded.backImage.height).toBe(16);
        expect(loaded.backImageUrl).toBe('/project/back.png');

        loaded.backImage = new ImageFieldValue();
        await loaded.save();
        expect(await platform.checkFileExists(loaded.backImagePath)).toBe(false);
        expect(loaded.backImageUrl).toBe('/extensions/games/magic/assets/back.webp');
    });
});
