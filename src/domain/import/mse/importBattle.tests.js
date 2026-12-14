import { createImporter } from './cardImporterRegistry.js';
import { useGame } from '../../../shared/testing/gameFixture.js';

const invasionOfTarkir = {
    stylesheet: 'm15-mainframe-battles',
    stylesheet_version: '2026-09-06',
    has_styling: 'true',
    styling_data: {
        image_style: 'boxed',
        frames: 'nyx, universes beyond'
    },
    name: 'Invasion of Tarkir',
    casting_cost: '1R',
    super_type: 'Battle',
    sub_type: 'Siege',
    rule_text: 'When Invasion of Tarkir enters, reveal any number of Dragon cards.',
    loyalty: '5'
};

async function importBattle(mseCard, adapter = {}) {
    const mseSet = {
        stylesheet: 'm15-mainframe-battles',
        stylesheet_version: '2026-09-06',
        styling: {}
    };
    const cmCard = { front: {} };
    const importer = createImporter(mseSet, mseCard, cmCard, adapter);
    await importer.import();
    return cmCard;
}

describe('MSE Battle import', () => {
    useGame('magic');

    it('imports an M15 Battle card with defense and frame options', async () => {
        const { front } = await importBattle(invasionOfTarkir);
        expect(front.template).toBe('magic/M15/Battle');
        expect(front.name).toBe('Invasion of Tarkir');
        expect(String(front.manaCost)).toBe('1R');
        expect(front.superType).toBe('Battle');
        expect(front.subType).toBe('Siege');
        expect(front.defense).toBe('5');
        expect(front.loyalty).toBeUndefined();
        expect(front.artSize).toBe('boxed');
        expect(front.nyxStyle).toBe('standard');
        expect(front.ubStyle).toBe('standard');
    });

    it('defaults artSize to auto when no image_style is specified', async () => {
        const { front } = await importBattle({
            ...invasionOfTarkir,
            has_styling: 'false',
            styling_data: undefined
        });
        expect(front.template).toBe('magic/M15/Battle');
        expect(front.artSize).toBe('auto');
    });
});
