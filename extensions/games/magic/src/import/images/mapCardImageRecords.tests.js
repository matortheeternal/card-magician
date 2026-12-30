import { ManaCost } from 'mana-scribe';
import ColorIdentity from '../../domain/ColorIdentity.js';
import { mapCardImageRecords } from './mapCardImageRecords.js';
import { formatImportSummary } from './importSummary.js';

const options = {
    parseManaCost: cost => ManaCost.parse(cost),
    normalizeColors: face => ColorIdentity.normalizeColorOverride(face)
};

function record(name, extra = {}) {
    const { fields, ...rest } = extra;
    return {
        image: `/cards/${name}.png`,
        renderer: 'card-magician',
        layout: 'main',
        template: 'magic/M15/Main',
        faceSymbol: null,
        fields: { name, manaCost: null, typeLine: null, rarity: 'common', ...fields },
        ...rest
    };
}

function mapOne(entry) {
    return mapCardImageRecords([entry], options).cards[0];
}

describe('card image records', () => {
    it('maps a creature face', () => {
        const fields = {
            manaCost: '{1}{G}', typeLine: 'Creature — Bear', power: '2', toughness: '2',
            illustrator: 'Ota Pic'
        };
        const { front, notes } = mapOne(record('Bear', { fields }));
        expect(front.manaCost.toString()).toBe('1G');
        expect(front.superType).toBe('Creature');
        expect(front.subType).toBe('Bear');
        expect(front.showPT).toBe(true);
        expect(front.rarity).toBe('common');
        expect(front.illustrator).toBe('Ota Pic');
        expect(notes).toBe('Imported from: Bear.png');
    });

    it('pairs double-faced faces in either order', () => {
        const back = record('Night', { faceSymbol: 'night' });
        const front = record('Day', { faceSymbol: 'day' });
        const { cards, summary } = mapCardImageRecords([back, front], options);
        expect(cards.length).toBe(1);
        expect(cards[0].front.faceSymbol).toBe('day');
        expect(cards[0].back.name).toBe('Night');
        expect(summary.pairs[0].frontName).toBe('Day');
    });

    it('pairs a transforming battle with its back', () => {
        const front = record('Siege', { layout: 'transform', faceSymbol: 'battle' });
        const back = record('Ruin', { layout: 'transform', faceSymbol: 'back_triangle' });
        const { cards } = mapCardImageRecords([back, front], options);
        expect(cards.length).toBe(1);
        expect(cards[0].front.faceSymbol).toBe('battle');
        expect(cards[0].back.faceSymbol).toBe('back_triangle');
    });

    it('maps split halves and battle defense', () => {
        const parts = { top: { name: 'Report' }, bottom: { name: 'Block' } };
        const split = mapOne(record(null, { template: 'magic/Classic/Split', parts }));
        expect(split.front.top.name).toBe('Report');
        expect(split.front.bottom.name).toBe('Block');
        const battle = mapOne(record('Siege', { fields: { defense: '5' } }));
        expect(battle.front.defense).toBe('5');
    });

    it('keeps a meld half and the frame color its text does not show', () => {
        const half = record('Cleanser', { meldStyle: 'bottom', frameColor: 'w' });
        const { front } = mapOne(half);
        expect(front.meldStyle).toBe('bottom');
        expect(front.colorOverride).toEqual(['w']);
    });

    it('takes colors from the cost when one is read', () => {
        const fields = { manaCost: '{W}' };
        const { front } = mapOne(record('Cleric', { fields, frameColor: 'w' }));
        expect(front.colorOverride).toBeUndefined();
    });

    it('turns a color indicator into a color override', () => {
        const fields = { colorIndicator: ['U', 'B'] };
        const { front } = mapOne(record('Ghost', { fields }));
        expect(front.colorOverride).toEqual(['u', 'b']);
    });

    it('passes each art cut on as the image of its field', () => {
        const png = name => new Uint8Array([name.length]);
        const cut = slot => ({ slot, box: [0, 0, 1, 1], png: png(slot) });
        const art = slots => slots.map(cut);
        const front = record('Day', { faceSymbol: 'day', art: art(['artImage']) });
        const back = record('Night', { faceSymbol: 'night', art: art(['artImage']) });
        const [card] = mapCardImageRecords([front, back], options).cards;
        expect(card.images).toEqual({
            'front.artImage': png('artImage'), 'back.artImage': png('artImage')
        });
        const parts = { top: { name: 'Report' }, bottom: { name: 'Block' } };
        const halves = art(['top.artImage', 'bottom.artImage']);
        const template = 'magic/M15/Split';
        const split = mapOne(record(null, { template, parts, art: halves }));
        const fields = ['front.top.artImage', 'front.bottom.artImage'];
        expect(Object.keys(split.images)).toEqual(fields);
    });

    it('leaves images off cards whose art was not cut out', () => {
        const boxes = [{ slot: 'artImage', box: [0, 0, 1, 1] }];
        expect(mapOne(record('Bear', { art: boxes })).images).toBeUndefined();
    });

    it('maps both halves of split and flip templates', () => {
        const parts = { top: { name: 'Upper' }, bottom: { name: 'Lower' } };
        const templates = ['magic/Eighth/Split', 'magic/Eighth/Flip', 'magic/M15/Flip'];
        for (const template of templates) {
            const { front } = mapOne(record(null, { template, parts }));
            expect([front.top.name, front.bottom.name])
                .withContext(template).toEqual(['Upper', 'Lower']);
        }
    });

    it('leaves rarity off 2003 tokens and widens tall 2003 planeswalkers', () => {
        const token = mapOne(record('Soldier', { template: 'magic/Eighth/Token' }));
        const rulesText = ['+1: A', '0: B', '-1: C', '-2: D', '-3: E'].join('\n');
        const walker = mapOne(record('Walker', {
            template: 'magic/Eighth/Walker', fields: { rulesText }
        }));
        expect(token.front.rarity).toBeUndefined();
        expect(walker.front.otherFrameOptions).toEqual({ tall: true });
    });

    it('leaves rarity off tokens', () => {
        const { front } = mapOne(record('Soldier', { template: 'magic/M15/Token' }));
        expect(front.rarity).toBeUndefined();
    });

    it('wraps flavor words in imported card image rules text', () => {
        const rulesText = 'Landfall — Draw a card.\n'
            + 'Plot Armor — Prevent all damage.\n'
            + 'Ward — Pay 2 life.';
        const { front } = mapOne(record('Hero', { fields: { rulesText } }));
        expect(front.rulesText).toBe(
            'Landfall — Draw a card.\n'
            + '_Plot Armor_ — Prevent all damage.\n'
            + 'Ward — Pay 2 life.'
        );
    });

    it('skips unreadable images and lists cards to check', () => {
        const records = [
            { image: '/cards/blank.png', error: 'not a card' },
            record(null),
            record('Guess', { rarityUncertain: true })
        ];
        const { cards, summary } = mapCardImageRecords(records, options);
        expect(cards.length).toBe(2);
        const skipped = { fileName: 'blank.png', reason: 'not a card' };
        expect(summary.skipped).toEqual([skipped]);
        expect(summary.needsAttention.map(item => item.reason)).toEqual([
            'not a card', 'no name read', 'rarity guessed from the set symbol'
        ]);
    });
});

describe('card image import summary', () => {
    it('lists pairs, skipped files and cards to check', () => {
        const records = [
            record('Day', { faceSymbol: 'day' }),
            record('Night', { faceSymbol: 'night' }),
            { image: '/cards/blank.png', error: 'not a card' }
        ];
        const { summary } = mapCardImageRecords(records, options);
        const text = formatImportSummary(summary);
        expect(text).toContain('Imported 1 cards (1 double-faced pairs).');
        expect(text).toContain('Detected renderers: card-magician: 2.');
        expect(text).toContain('  • Day // Night (Day.png, Night.png)');
        expect(text).toContain('  • blank.png — not a card');
    });
});
