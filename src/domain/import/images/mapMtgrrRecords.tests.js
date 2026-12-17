import {
    filterAndSortImageEntries,
    formatImportSummary,
    mapMtgrrRecords,
    parseMtgrrJsonl,
    splitTypeLine
} from './mapMtgrrRecords.js';
import { IMPORT_TEST_JSONL } from '../../../shared/testing/importTest.fixture.js';

describe('MTGRR image import mapping', () => {
    it('filters and sorts top-level image files by name', () => {
        const entries = [
            { entry: 'notes.txt', type: 'FILE' },
            { entry: 'subdir', type: 'DIRECTORY' },
            { entry: 'B.JPG', type: 'FILE' },
            { entry: 'a.webp', type: 'FILE' },
            { entry: 'c.jpeg', type: 'FILE' },
            { entry: 'a.png', type: 'FILE' }
        ];
        const names = filterAndSortImageEntries(entries).map(e => e.entry);
        expect(names).toEqual(['a.png', 'a.webp', 'B.JPG', 'c.jpeg']);
    });

    it('splits type lines into superType and subType', () => {
        expect(splitTypeLine('Legendary Creature — Avatar')).toEqual({
            superType: 'Legendary Creature',
            subType: 'Avatar'
        });
        expect(splitTypeLine('Instant')).toEqual({ superType: 'Instant' });
        expect(splitTypeLine(null)).toEqual({});
    });

    describe('import-test.jsonl fixture', () => {
        let result;

        beforeEach(() => {
            const records = parseMtgrrJsonl(IMPORT_TEST_JSONL);
            result = mapMtgrrRecords(records);
        });

        it('produces 15 cards from 17 images with 2 double-faced pairs', () => {
            expect(result.cards.length).toBe(15);
            expect(result.summary.importedCount).toBe(15);
            expect(result.summary.pairCount).toBe(2);
            expect(result.summary.skipped).toEqual([]);
            expect(result.summary.renderers).toEqual({
                'card-magician': 14,
                'card-conjurer': 1,
                mse: 2
            });
        });

        it('maps saga, class, walker, saga creature, and token templates', () => {
            const byName = name => result.cards.find(c => c.front.name === name);

            const saga = byName('Arthur Learns the Truth');
            expect(saga.front.template).toBe('magic/M15/Saga');
            expect(saga.front.manaCost).toEqual({
                __type: 'ManaCost', symbols: '{4}{U}'
            });
            expect(saga.front.superType).toBe('Enchantment');
            expect(saga.front.subType).toBe('Saga');
            expect(saga.front.preText).toBeUndefined();
            expect(saga.front.showPT).toBeUndefined();

            const cls = byName('Awe Inspired Faith');
            expect(cls.front.template).toBe('magic/M15/Class');
            expect(cls.front.rarity).toBe('rare');

            const walker = byName('Beheaded, the Nomad');
            expect(walker.front.template).toBe('magic/M15/Walker');
            expect(walker.front.loyalty).toBe('3');
            expect(walker.front.rarity).toBe('mythic');

            const sagaCreature = byName('CB05 Voidborn Tendrils');
            expect(sagaCreature.front.template).toBe('magic/M15/SagaCreature');
            expect(sagaCreature.front.power).toBe('5');
            expect(sagaCreature.front.toughness).toBe('5');
            expect(sagaCreature.front.showPT).toBeTrue();

            const token = byName('ZT16 Desert');
            expect(token.front.template).toBe('magic/M15/Token');
            expect(token.front.manaCost).toBeUndefined();
            expect(token.front.rarity).toBeUndefined();
        });

        it('maps adventure sub-card fields', () => {
            const zooble = result.cards.find(c => c.front.name === 'Zooble');
            expect(zooble.front.template).toBe('magic/M15/Adventure');
            expect(zooble.front.power).toBe('3');
            expect(zooble.front.toughness).toBe('3');
            expect(zooble.front.showPT).toBeTrue();
            expect(zooble.front.adventure).toEqual({
                name: 'Therapy',
                manaCost: { __type: 'ManaCost', symbols: '{1}' },
                superType: 'Instant',
                subType: 'Adventure',
                rulesText: 'Draw a card, then discard a card.'
            });
            expect(zooble.notes).toBe('Imported from: Zooble 399db8b3.jpg');
        });

        it('pairs adjacent modal and transform faces with correct faceSymbols', () => {
            const modal = result.cards.find(
                c => c.front.name === 'Myrkalt, Shade-Bound_REV'
            );
            expect(modal.front.faceSymbol).toBe('modal_front/autodetect');
            expect(modal.back.name).toBe('Legend of Myrkalt_REV');
            expect(modal.back.template).toBe('magic/M15/Saga');
            expect(modal.back.faceSymbol).toBe('modal_back/autodetect');
            expect(modal.back.colorOverride).toEqual(['b']);

            const transform = result.cards.find(
                c => c.front.name === 'Savathûn, Lucent Mother'
            );
            expect(transform.front.faceSymbol).toBe('day');
            expect(transform.back.name).toBe('Immaru, First Ghost');
            expect(transform.back.faceSymbol).toBe('night');
            expect(transform.back.colorOverride).toEqual(['u', 'b']);
            expect(transform.back.flavorText).toContain('First Ghost Immaru');
            expect(transform.notes).toContain('Front: Savathûn');
            expect(transform.notes).toContain('Back: Savathûn');
        });

        it('creates split and room cards and flags rotated text for attention', () => {
            const split = result.cards.find(c => c.front.template === 'magic/M15/Split');
            const room = result.cards.find(c => c.front.template === 'magic/M15/Room');
            expect(split.front.top).toEqual({});
            expect(split.front.bottom).toEqual({});
            expect(room.front.top).toEqual({});
            expect(room.front.bottom).toEqual({});
            expect(result.summary.needsAttention).toEqual([
                { fileName: 'Cooked + Cooking 99317887.jpg', reason: 'rotated text' },
                {
                    fileName: 'Stocked Pantry + Busy Kitchen e4212fba.jpg',
                    reason: 'rotated text'
                }
            ]);
        });
    });

    it('handles front-then-back pairing, preText, postText, errors, and blanks', () => {
        const records = [
            {
                image: '/dir/01 front.jpg',
                renderer: 'card-magician',
                template: 'magic/M15/SagaCreature',
                faceSymbol: 'day',
                fields: {
                    name: 'Saga Front',
                    manaCost: '{2}{G}',
                    typeLine: 'Enchantment Creature — Saga',
                    rulesText: 'I — Draw a card.',
                    preText: '(Custom reminder.)',
                    postText: 'Trample',
                    power: '2',
                    toughness: '2',
                    rarity: 'rare'
                }
            },
            {
                image: '/dir/02 back.jpg',
                renderer: 'card-magician',
                template: 'magic/M15/Main',
                faceSymbol: 'night',
                fields: {
                    name: 'Saga Back',
                    manaCost: null,
                    typeLine: 'Creature',
                    rulesText: 'Vigilance',
                    colorIndicator: ['G'],
                    power: '4',
                    toughness: '4',
                    rarity: 'rare'
                }
            },
            { image: '/dir/corrupt.png', error: 'cannot identify image file' },
            {
                image: '/dir/blank.png',
                renderer: 'mse',
                template: 'magic/M15/Main',
                faceSymbol: null,
                fields: { name: null, typeLine: 'Artifact', rarity: 'common' }
            }
        ];

        const { cards, summary } = mapMtgrrRecords(records);
        expect(cards.length).toBe(2);
        expect(cards[0].front.preText).toBe('(Custom reminder.)');
        expect(cards[0].front.postText).toBe('Trample');
        expect(cards[0].back.name).toBe('Saga Back');
        expect(summary.pairCount).toBe(1);
        expect(summary.skipped).toEqual([
            { fileName: 'corrupt.png', reason: 'cannot identify image file' }
        ]);
        expect(summary.needsAttention).toEqual([
            { fileName: 'corrupt.png', reason: 'cannot identify image file' },
            { fileName: 'blank.png', reason: 'no name read' }
        ]);

        const text = formatImportSummary(summary);
        expect(text).toContain('Imported 2 cards (1 double-faced pair).');
        expect(text).toContain('Rarity is a best guess');
        expect(text).toContain('Saga Front // Saga Back');
        expect(text).toContain('Skipped files (1):');
        expect(text).toContain('corrupt.png — cannot identify image file');
        expect(text).toContain('Needs attention (2):');
        expect(text).toContain('blank.png — no name read');
    });
});
