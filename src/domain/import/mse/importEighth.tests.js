import { importCard, importMseFile } from './importMse.js';
import eighthImporters from './cardImporters/eighth/eighthImporters.js';
import M15FlipImporter from './cardImporters/M15FlipImporter.js';
import MseFileAdapter from './MseFileAdapter.js';
import { importFront } from '../../../shared/testing/mseFixture.js';
import { useGame } from '../../../shared/testing/gameFixture.js';
import '../../../ui/systems/dialogSystem.js';

const LIGHTNING_HELIX = {
    name: 'Lightning Helix', casting_cost: 'RW',
    super_type: '<word-list-type-en>Instant</word-list-type-en>',
    rule_text: 'Lightning Helix deals 3 damage to any target.',
    border_color: 'rgb(255,255,255)', watermark: 'guild symbol The Boros Legion (R/W)'
};

describe('MSE 2003 style recognition', () => {
    useGame('magic');

    const versionsByStylesheet = {
        'new': '2024-05-29',
        'new-clear': '2024-05-29',
        'new-god': '2024-05-29',
        'new-miracle': '2024-05-29',
        'new-promo': '2024-05-29',
        'new-promo-dka': '2024-05-29',
        'planeshifted': '2024-05-29',
        'new-leveler': '2024-05-29',
        'new-doublefaced': '2024-05-29',
        'new-doublefaced-sparker': '2024-05-29',
        'new-token': '2024-05-29',
        'new-token-clear': '2024-05-29',
        'new-token-nyx': '2024-05-29',
        'new-emblem': '2026-09-06',
        'new-split': '2024-05-29',
        'new-split-fuse': '2024-05-29',
        'new-flip': '2024-05-29',
        'new-planeswalker': '2024-05-29',
        'new-planeswalker-4abil': '2024-05-29',
        'new-planeswalker-doublefaced': '2024-05-29',
        'new-planeswalker-promo-black': '2024-05-30',
        'new-textless': '2024-05-29',
        'new-textless-land': '2024-05-29',
        'new-unland': '2024-05-29'
    };

    it('expects the installed version of every mapped style', () => {
        const versions = Object.fromEntries(eighthImporters.map(importer => {
            return [importer.expectedStylesheet, importer.expectedVersion];
        }));
        expect(versions).toEqual(versionsByStylesheet);
        expect(M15FlipImporter.expectedVersion).toBe('2024-06-06');
    });

    it('accepts a set whose base stylesheet is a 2003 style', async () => {
        const confirm = spyOn(dialog, 'confirm').and.resolveTo(true);
        spyOn(MseFileAdapter, 'load').and.resolveTo({
            setInfo: async () => ({
                card: [{ name: 'Shock' }], mse_version: '2.6.0', game: 'magic',
                game_version: '2026-09-06', stylesheet: 'new',
                stylesheet_version: '2024-05-29', set_info: {},
                styling: { 'magic-new': { center_text: 'always' } }
            })
        });
        const [project] = await importMseFile('test.mse-set');
        expect(confirm).not.toHaveBeenCalled();
        expect(project.cards[0].front.template).toBe('magic/Eighth/Main');
    });

    it('warns about an unknown base stylesheet or version', async () => {
        const confirm = spyOn(dialog, 'confirm').and.resolveTo(true);
        const setInfo = {
            card: [{ name: 'Shock' }], mse_version: '2.6.0', game: 'magic',
            game_version: '2026-09-06', set_info: {}
        };
        const load = spyOn(MseFileAdapter, 'load');
        load.and.resolveTo({
            setInfo: async () => ({ ...setInfo, stylesheet: 'other' })
        });
        await importMseFile('test.mse-set');
        load.and.resolveTo({
            setInfo: async () => ({
                ...setInfo, stylesheet: 'new', stylesheet_version: '2020-01-01'
            })
        });
        await importMseFile('test.mse-set');
        const [[unknown], [untested]] = confirm.calls.allArgs();
        expect(unknown).toContain('unrecognized base stylesheet other');
        expect(untested).toContain('2020-01-01');
    });
});

describe('MSE 2003 main import', () => {
    useGame('magic');

    it('imports a card with its text, border and watermark', async () => {
        const front = await importFront('new', LIGHTNING_HELIX);
        expect(front.template).toBe('magic/Eighth/Main');
        expect(front.manaCost.toString()).toBe('RW');
        expect(front.superType).toBe('Instant');
        expect(front.rulesText).toBe(LIGHTNING_HELIX.rule_text);
        expect(front.borderColor).toBe('white');
        expect(front.watermark).toBe('ravnica/wr');
    });

    it('imports the plain frame with the style\'s MSE defaults', async () => {
        const front = await importFront('new');
        expect(front.frame).toBe('standard');
        expect(front.nyxStyle).toBe('disabled');
        expect(front.miracleStyle).toBe('disabled');
        expect(front.centerText).toBe('never');
        expect(front.commonSymbolStyle).toBe('standard');
        expect(front.hybridBlendStyle).toBe('grey');
        expect(front.tombstone).toBeUndefined();
    });

    it('imports the styling fields that have a matching option', async () => {
        const front = await importFront('new', { card_symbol: 'tombstone' }, {
            center_text: 'short text only', inverted_common_symbol: 'yes',
            grey_hybrid_name: 'no'
        });
        expect(front.centerText).toBe('short');
        expect(front.commonSymbolStyle).toBe('inverted');
        expect(front.hybridBlendStyle).toBe('hybrid');
        expect(front.tombstone).toBeTrue();
    });

    it('reads the set styling of cards without their own', async () => {
        const card = await importCard({
            stylesheet: 'new', stylesheet_version: '2024-05-29',
            styling: { 'magic-new': { center_text: 'always' } }
        }, { name: 'Test', has_styling: 'false', card_symbol: 'none' }, {});
        expect(card.front.centerText).toBe('always');
        expect(card.front.tombstone).toBeFalse();
    });

    it('imports each special look', async () => {
        const looks = {
            'new-clear': ['clear', 'disabled', 'disabled'],
            'new-god': ['standard', 'standard', 'disabled'],
            'new-miracle': ['standard', 'disabled', 'standard'],
            'new-promo': ['promo', 'disabled', 'disabled'],
            'new-promo-dka': ['dka', 'disabled', 'disabled'],
            'planeshifted': ['planeshifted', 'disabled', 'disabled']
        };
        for (const [stylesheet, look] of Object.entries(looks)) {
            const front = await importFront(stylesheet);
            expect(front.template).toBe('magic/Eighth/Main');
            expect([front.frame, front.nyxStyle, front.miracleStyle])
                .withContext(stylesheet).toEqual(look);
        }
    });

    it('imports textless spells', async () => {
        const front = await importFront('new-textless', LIGHTNING_HELIX);
        expect(front.template).toBe('magic/Eighth/Textless');
        expect(front.name).toBe('Lightning Helix');
        expect(front.hybridBlendStyle).toBe('grey');
    });
});

describe('MSE 2003 leveler import', () => {
    useGame('magic');

    const caravanEscort = {
        name: 'Caravan Escort', casting_cost: 'W', super_type: 'Creature',
        rule_text: 'Level up <sym>2</sym>', power: '1', toughness: '1',
        level_1: '1\u20134', power_2: '2', toughness_2: '2',
        level_2: '5+', power_3: '5', toughness_3: '5', rule_text_3: 'First strike'
    };

    it('writes the levels in the form the text module draws', async () => {
        const front = await importFront('new-leveler', caravanEscort);
        expect(front.template).toBe('magic/Eighth/Main');
        expect(front.rulesText).toBe(
            'Level up {2}\nLEVEL 1-4\n2/2\nLEVEL 5+\n5/5\nFirst strike'
        );
        expect([front.power, front.toughness]).toEqual(['1', '1']);
        const [, intro, levels] = activeGame.textStructures.matchLevels(front.rulesText);
        expect(intro.trim()).toBe('Level up {2}');
        expect(activeGame.textStructures.parseLevels(levels).map(level => level.range))
            .toEqual(['1-4', '5+']);
    });

    it('keeps the text of sections without a level', async () => {
        const front = await importFront('new-leveler', {
            rule_text: '', rule_text_2: 'Flying', rule_text_3: 'Haste'
        });
        expect(front.rulesText).toBe('Flying\nHaste');
    });
});
