import { useGame } from '../../../../../../src/shared/testing/gameFixture.js';
import { scryfallCardData } from './layouts/scryfallLayouts.js';
import JsonFileCache from './JsonFileCache.js';
import { cardRecord } from '../../statistics/cardRecord.js';

describe('Scryfall card conversion', () => {
    useGame('magic');

    function record(scryfallCard) {
        const card = new activeGame.Card(scryfallCardData(scryfallCard));
        return cardRecord(card, activeGame);
    }

    function face(name, manaCost, typeLine, fields = {}) {
        return { name, mana_cost: manaCost, type_line: typeLine, ...fields };
    }

    it('reads card types, subtypes, costs, and stats from single-faced cards', () => {
        const result = record({
            layout: 'normal', rarity: 'uncommon', oracle_text: 'Flying',
            ...face('Elf Scout', '{1}{G}', 'Legendary Creature — Elf Warrior', {
                power: '2', toughness: '1'
            })
        });
        expect(result.name).toBe('Elf Scout');
        expect(result.rarity).toBe('uncommon');
        expect(result.types).toEqual(['Creature']);
        expect(result.isLegendary).toBeTrue();
        expect(result.creatureTypes).toEqual(['Elf', 'Warrior']);
        expect(result.manaValue).toBe(2);
        expect(result.color).toBe('g');
        expect(result.power).toBe(2);
    });

    it('colors cards without a mana cost by their color indicator', () => {
        const result = record({
            layout: 'normal', rarity: 'common', color_indicator: ['G'],
            ...face('Dryad Arbor', undefined, 'Land Creature — Forest Dryad')
        });
        expect(result.color).toBe('g');
        expect(result.isLand).toBeTrue();
    });

    it('combines both halves of split cards in printed order', () => {
        const result = record({
            layout: 'split', rarity: 'uncommon', card_faces: [
                face('Fire', '{1}{R}', 'Instant'), face('Ice', '{1}{U}', 'Instant')
            ]
        });
        expect(result.name).toBe('Fire // Ice');
        expect(result.manaValue).toBe(4);
        expect(result.color).toBe('m');
    });

    it('reads aftermath halves from top to bottom', () => {
        const result = record({
            layout: 'split', rarity: 'uncommon', keywords: ['Aftermath'], card_faces: [
                face('Driven', '{1}{G}', 'Sorcery'), face('Despair', '{1}{B}', 'Sorcery')
            ]
        });
        expect(result.name).toBe('Driven // Despair');
    });

    it('reads flip cards from top to bottom in the template of their frame', () => {
        const flip = {
            layout: 'flip', rarity: 'uncommon', card_faces: [
                face('Nezumi Graverobber', '{1}{B}', 'Creature — Rat Rogue', {
                    power: '2', toughness: '1'
                }),
                face('Nighteyes the Desecrator', '', 'Legendary Creature — Rat Wizard', {
                    power: '4', toughness: '2'
                })
            ]
        };
        const { front } = scryfallCardData({ ...flip, frame: '2003' });
        expect(front.template).toBe('magic/Eighth/Flip');
        expect([front.top.name, front.bottom.name])
            .toEqual(['Nezumi Graverobber', 'Nighteyes the Desecrator']);
        expect(scryfallCardData({ ...flip, frame: '2015' }).front.template)
            .toBe('magic/M15/Flip');
        const result = record({ ...flip, frame: '2003' });
        expect(result.name).toBe('Nezumi Graverobber // Nighteyes the Desecrator');
        expect(result.manaValue).toBe(2);
        expect(result.color).toBe('b');
        expect(result.power).toBe(2);
        expect(result.rarity).toBe('uncommon');
    });

    it('treats an adventure as part of its creature card', () => {
        const result = record({
            layout: 'adventure', rarity: 'rare', card_faces: [
                face('Bonecrusher Giant', '{2}{R}', 'Creature — Giant', {
                    power: '4', toughness: '3'
                }),
                face('Stomp', '{1}{R}', 'Instant — Adventure')
            ]
        });
        expect(result.name).toBe('Bonecrusher Giant // Stomp');
        expect(result.types).toEqual(['Creature', 'Instant']);
        expect(result.manaValue).toBe(3);
    });

    it('preserves the Scryfall card page URL when present', () => {
        const uri = 'https://scryfall.com/card/tst/1/elf-scout?utm_source=api';
        const withUri = scryfallCardData({
            layout: 'normal', rarity: 'common', scryfall_uri: uri,
            ...face('Elf Scout', '{1}{G}', 'Creature — Elf')
        });
        expect(withUri.scryfallUrl).toBe(uri);
        const withoutUri = scryfallCardData({
            layout: 'normal', rarity: 'common',
            ...face('Elf Scout', '{1}{G}', 'Creature — Elf')
        });
        expect(withoutUri.scryfallUrl).toBeUndefined();
    });

    it('measures double-faced cards by their front face', () => {
        const card = new activeGame.Card(scryfallCardData({
            layout: 'transform', rarity: 'mythic', card_faces: [
                face('Day Seer', '{1}{W}', 'Creature — Human Cleric'),
                face('Night Seer', '', 'Creature — Human Horror', {
                    color_indicator: ['B']
                })
            ]
        }));
        expect(card.back.name).toBe('Night Seer');
        const result = cardRecord(card, activeGame);
        expect(result.name).toBe('Day Seer');
        expect(result.color).toBe('w');
        expect(result.rarity).toBe('mythic');
    });

    it('wraps Scryfall flavor words in underscores while keeping ability words plain',
       () => {
           const data = scryfallCardData({
               layout: 'normal', rarity: 'rare',
               ...face('Champion', '{2}{R}', 'Creature — Human', {
                   oracle_text: 'Landfall — Draw a card.\n'
                       + 'Mark of Chaos Ascendant — During your turn, you win.\n'
                       + 'Ward — Pay 3 life.'
               })
           });
           expect(data.front.rulesText).toBe(
               'Landfall — Draw a card.\n'
               + '_Mark of Chaos Ascendant_ — During your turn, you win.\n'
               + 'Ward — Pay 3 life.'
           );
       });
});

describe('JSON file cache', () => {
    let segments;

    beforeEach(() => {
        segments = ['json-file-cache-test', crypto.randomUUID()];
    });

    afterEach(async () => {
        const folder = await activeGame.platform.getJoinedPath(
            appEnvironment.paths.data, segments[0]
        );
        await activeGame.platform.rmrf(folder);
    });

    useGame('magic');

    it('reuses fresh downloads and falls back to stale ones when offline', async () => {
        const cache = new JsonFileCache({ segments, version: 1, freshness: 60_000 });
        const download = jasmine.createSpy('download').and.resolveTo(['first']);
        expect(await cache.get('sets', download)).toEqual(['first']);
        expect(await cache.get('sets', download)).toEqual(['first']);
        expect(download).toHaveBeenCalledTimes(1);

        const stale = new JsonFileCache({ segments, version: 1, freshness: 0 });
        const offline = () => Promise.reject(new Error('offline'));
        expect(await stale.get('sets', offline)).toEqual(['first']);
        await expectAsync(stale.get('missing', offline)).toBeRejectedWithError('offline');
    });

    it('downloads again when the cached format version changes', async () => {
        const cache = new JsonFileCache({ segments, version: 1, freshness: 60_000 });
        await cache.get('sets', () => Promise.resolve(['old']));
        const upgraded = new JsonFileCache({ segments, version: 2, freshness: 60_000 });
        const download = () => Promise.resolve(['new']);
        expect(await upgraded.get('sets', download)).toEqual(['new']);
    });
});
