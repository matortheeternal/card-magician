import {
    importCard, importCards, addCardsToProject, importMseFile
} from './importMse.js';
import MseFileAdapter from './MseFileAdapter.js';
import CardImageFileDefinition from '../../card/CardImageFileDefinition.js';
import { imageExtensionForData } from '../../../shared/imageUtils.js';
import { registerProgressEndpoint } from '../../../ui/systems/progressSystem.js';
import { useGame } from '../../../shared/testing/gameFixture.js';

describe('partial MSE card import', () => {
    let previousGame;
    beforeEach(() => {
        previousGame = window.activeGame;
        window.activeGame = {
            Card: class { front = {}; },
            Project: class { cards = []; afterCardsChanged() {} },
            ColorIdentity: { normalizeColorOverride: () => {} },
            addComputedProps: () => {}
        };
    });
    afterEach(() => window.activeGame = previousGame);

    async function run(card) {
        const project = { cards: [] };
        const onFailure = jasmine.createSpy('onFailure');
        const onProgress = jasmine.createSpy('onProgress');
        const unregister = registerProgressEndpoint({
            incrementProgress: onProgress, setOperation: () => {}
        });
        const mseSet = {
            card, stylesheet: 'm15-altered', stylesheet_version: '2026-09-06'
        };
        for (const entry of card)
            if (entry.fail) entry.image = 'broken.png';
        const adapter = { getImage: async () => { throw new Error('Broken card'); } };
        try {
            const cardMap = await importCards(mseSet, adapter, onFailure);
            addCardsToProject(cardMap, project, onFailure);
        } finally {
            unregister();
        }
        return { project, mseSet, onFailure, onProgress };
    }

    it('converts a single card', async () => {
        const source = { name: 'Single' };
        const card = await importCard({
            card: [source], stylesheet: 'm15-altered',
            stylesheet_version: '2026-09-06'
        }, source, {});
        expect(card.front.name).toBe('Single');
    });

    it('replaces angled apostrophes in card names', async () => {
        const card = await importSingle({
            name: 'Worldsoul\u2019s Vigor', name_2: '\u2018Urza\u2019s\u2019 Echo'
        }, 'm15-mainframe-dfc');
        expect(card.front.name).toBe('Worldsoul\'s Vigor');
        expect(card.back.name).toBe('\'Urza\'s\' Echo');
    });

    async function importSingle(source, stylesheet = 'm15-altered') {
        return importCard({
            card: [source], stylesheet, stylesheet_version: '2026-09-06'
        }, source, {});
    }

    it('imports the mechanics credit and vorthos box', async () => {
        const card = await importSingle({
            name: 'Credited',
            additional_credit: 'Mator',
            additional_credit_brush: 'mechanics',
            vorthos_box: 'vorthos'
        });
        expect(card.front.designer).toBe('Mator');
        expect(card.front.footnote).toBe('vorthos');
    });

    it('ignores additional credits without a mechanics brush', async () => {
        const card = await importSingle({
            name: 'Flavor', additional_credit: 'Writer', additional_credit_brush: 'flavor'
        });
        expect(card.front.designer).toBeUndefined();
    });

    it('imports a mechanics credit from a later credit slot', async () => {
        const card = await importSingle({
            name: 'Second Slot',
            additional_credit: 'Writer', additional_credit_brush: 'flavor',
            additional_credit_2: 'Mator', additional_credit_brush_2: 'wide mechanics'
        });
        expect(card.front.designer).toBe('Mator');
    });

    it('imports each double-faced credit with its own face', async () => {
        const card = await importSingle({
            name: 'Front', name_2: 'Back',
            additional_credit_2: 'Front Designer',
            additional_credit_brush_2: 'mechanics',
            additional_credit_4: 'Back Designer',
            additional_credit_brush_4: 'mechanics',
            vorthos_box_2: 'back note'
        }, 'm15-mainframe-dfc');
        expect(card.front.designer).toBe('Front Designer');
        expect(card.back.designer).toBe('Back Designer');
        expect(card.back.footnote).toBe('back note');
    });

    it('imports split card credits for the whole card', async () => {
        const card = await importSingle({
            name: 'Fire', name_2: 'Ice',
            additional_credit_2: 'Mator', additional_credit_brush_2: 'mechanics',
            vorthos_box: 'note', vorthos_box_2: 'second note'
        }, 'm15-split-fusable');
        expect(card.front.designer).toBe('Mator');
        expect(card.front.footnote).toBe('note');
        expect(card.front.top.designer).toBeUndefined();
        expect(card.front.top.footnote).toBeUndefined();
    });

    it('reports the card name and preserves the original error and stack', async () => {
        const source = { name: 'Broken', image: 'broken.png' };
        const mseSet = {
            card: [source], stylesheet: 'm15-altered',
            stylesheet_version: '2026-09-06'
        };
        const originalError = new Error('Image read failed');
        const originalStack = originalError.stack;
        const onFailure = jasmine.createSpy('onFailure');
        const adapter = { getImage: async () => { throw originalError; } };

        const card = await importCard(mseSet, source, adapter, onFailure);

        expect(card).toBeNull();
        expect(onFailure).toHaveBeenCalledTimes(1);
        expect(onFailure).toHaveBeenCalledWith(originalError, 'Broken');
        expect(originalError.stack).toBe(originalStack);
        expect(originalError.importContext).toBeUndefined();
    });

    it('keeps successful cards and reports the failed card', async () => {
        const result = await run([
            { name: 'First' },
            { name: 'Broken', uid: 'bad', fail: true },
            { name: 'Last' }
        ]);
        expect(result.project.cards.map(card => card.front.name))
            .toEqual(['First', 'Last']);
        expect(result.onProgress).toHaveBeenCalledTimes(3);
        expect(result.onFailure).toHaveBeenCalledTimes(1);
        const [error, cardName] = result.onFailure.calls.first().args;
        expect(error.message).toBe('Broken card');
        expect(cardName).toBe('Broken');
    });

    it('skips a front whose back failed and continues with unrelated cards', async () => {
        const result = await run([
            {
                name: 'Front', uid: 'f',
                linked_relation_1: 'Back Face', linked_card_1: 'b'
            },
            { name: 'Back', uid: 'b', fail: true, linked_relation_1: 'Front Face' },
            { name: 'Other' }
        ]);
        expect(result.project.cards.map(card => card.front.name)).toEqual(['Other']);
        expect(result.onFailure).toHaveBeenCalledTimes(2);
        const [error, cardName] = result.onFailure.calls.argsFor(1);
        expect(error.message).toContain('Could not find back face');
        expect(cardName).toBe('Front');
    });

    it('assembles linked faces without importing the back separately', async () => {
        const result = await run([
            {
                name: 'Front', uid: 'f',
                linked_relation_1: 'Back Face', linked_card_1: 'b'
            },
            { name: 'Back', uid: 'b', linked_relation_1: 'Front Face' }
        ]);
        expect(result.project.cards.length).toBe(1);
        expect(result.project.cards[0].back.name).toBe('Back');
        expect(result.onFailure).not.toHaveBeenCalled();
    });

    it('returns failures without inserting partially converted cards', async () => {
        const result = await run([{ name: 'Broken', fail: true }]);
        expect(result.project.cards).toEqual([]);
        expect(result.onFailure).toHaveBeenCalledTimes(1);
    });

    async function importFile(card) {
        const mseSet = {
            card, mse_version: '2.6.0', game: 'magic', game_version: '2026-09-06',
            stylesheet: 'm15-altered', stylesheet_version: '2026-09-06', set_info: {}
        };
        spyOn(MseFileAdapter, 'load').and.resolveTo({
            setInfo: async () => mseSet,
            getImage: async () => { throw new Error('Broken card'); }
        });
        return importMseFile(new File([], 'test.mse-set'));
    }

    it('returns a project and no failures for a complete import', async () => {
        const [project, failures] = await importFile([{ name: 'Good' }]);
        expect(project.cards.map(card => card.front.name)).toEqual(['Good']);
        expect(failures).toEqual([]);
    });

    it('returns partial results with card names and errors', async () => {
        const [project, failures] = await importFile([
            { name: 'Good' }, { name: 'Broken', uid: 'bad', image: 'broken.png' }
        ]);
        expect(project.cards.map(card => card.front.name)).toEqual(['Good']);
        expect(failures.length).toBe(1);
        expect(failures[0].error.message).toBe('Broken card');
        expect(failures[0]).toEqual({ cardName: 'Broken', error: jasmine.any(Error) });
    });

    it('rejects a nonempty set when no cards import successfully', async () => {
        await expectAsync(importFile([
            { name: 'Broken', image: 'broken.png' }
        ])).toBeRejectedWithError(
            'No cards could be imported. See the error report for details.'
        );
    });

});

describe('MSE set import into a Magic project', () => {
    useGame('magic');

    it('assigns collector numbers to the imported cards', async () => {
        spyOn(MseFileAdapter, 'load').and.resolveTo({
            setInfo: async () => ({
                card: [{ name: 'Zebra' }, { name: 'Aardvark' }],
                mse_version: '2.6.0', game: 'magic', game_version: '2026-09-06',
                stylesheet: 'm15-altered', stylesheet_version: '2026-09-06',
                set_info: {}
            })
        });
        const [project] = await importMseFile('test.mse-set');
        const numbers = project.cards.map(card => card.front.autoCollectorNumber);
        expect(numbers.sort()).toEqual(['CC01', 'CC02']);
    });
});

describe('MSE security stamp import', () => {
    useGame('magic');

    async function importSet(setInfo, card) {
        spyOn(MseFileAdapter, 'load').and.resolveTo({
            setInfo: async () => ({
                card, mse_version: '2.6.0', game: 'magic', game_version: '2026-09-06',
                stylesheet: 'm15-altered', stylesheet_version: '2026-09-06',
                set_info: setInfo
            })
        });
        const [project] = await importMseFile('test.mse-set');
        return project;
    }

    it('imports the stamp each card chose', async () => {
        const project = await importSet({}, [
            { name: 'Holo', card_stamp: 'universes beyond' },
            { name: 'Flat', card_stamp: 'flatstamped heart' },
            { name: 'Retired', card_stamp: 'flatstamped alchemy old' },
            { name: 'Bare', card_stamp: 'none' },
            { name: 'Odd', card_stamp: 'iderp classicshifted teal' },
            { name: 'Default' }
        ]);
        const stamps = Object.fromEntries(project.cards.map(card => {
            return [card.front.name, card.front.cardStamp];
        }));
        expect(stamps).toEqual({
            Holo: 'universes-beyond', Flat: 'flat/heart',
            Retired: 'flat/standard', Bare: 'none',
            Odd: 'standard', Default: undefined
        });
    });

    it('imports the set stamp defaults', async () => {
        const project = await importSet({
            default_stamp: 'heart',
            stamp_behavior: 'UB, rares holostamped, others flatstamped'
        }, [{ name: 'Card' }]);
        expect(project.defaultStamp).toBe('heart');
        expect(project.stampBehavior).toBe('raresHoloOthersFlat');
    });

    it('leaves a set unstamped when its default stamp is none', async () => {
        const project = await importSet({
            default_stamp: 'none', stamp_behavior: 'All holostamped'
        }, [{ name: 'Card' }]);
        expect(project.stampBehavior).toBe('none');
    });

    it('falls back to the MSE filename stem when set title is missing', async () => {
        spyOn(MseFileAdapter, 'load').and.resolveTo({
            setInfo: async () => ({
                card: [{ name: 'Card' }], mse_version: '2.6.0', game: 'magic',
                game_version: '2026-09-06', stylesheet: 'm15-altered',
                stylesheet_version: '2026-09-06', set_info: {}
            })
        });
        const [project, , setInfo] = await importMseFile({
            name: 'The Founding of Ravnica.mse-set'
        });
        expect(project.title).toBe('The Founding of Ravnica');
        expect(setInfo.title).toBe('The Founding of Ravnica');
    });

    it('keeps an explicit MSE set title over the filename', async () => {
        const project = await importSet({ title: 'Custom Title' }, [{ name: 'Card' }]);
        expect(project.title).toBe('Custom Title');
    });
});

describe('image format extensions', () => {
    it('detects PNG and JPEG extensions from magic bytes', () => {
        const png = new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
        const jpeg = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0]);
        expect(imageExtensionForData(png.buffer)).toBe('.png');
        expect(imageExtensionForData(jpeg.buffer)).toBe('.jpg');
        expect(imageExtensionForData(new Uint8Array([1, 2, 3]).buffer)).toBe('.jpg');
    });

    it('finds card image files across supported image extensions', () => {
        const def = new CardImageFileDefinition('front.artImage');
        const filesByName = new Map([['bolt.png', '/cards/Bolt.png']]);
        expect(def.findFile({ baseName: 'Bolt' }, filesByName)).toBe('/cards/Bolt.png');
    });
});
