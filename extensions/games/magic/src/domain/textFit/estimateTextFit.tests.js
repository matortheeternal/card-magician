import { buildCard } from '../../../../../../src/domain/card/cardBuilder.js';
import { useGame } from '../../../../../../src/shared/testing/gameFixture.js';
import RenderScheduler from '../../../../../../src/domain/template/renderScheduler.js';
import '../../../../../../src/ui/components/cardFace/CardFace.js';
import { estimateTextFit } from './estimateTextFit.js';

const SIZE_TOLERANCE = 1;
const MINIMUM_SIZE = 16;
const LONG_RULES = [
    'Flying, vigilance, trample',
    'When this creature enters, exile target nonland permanent an opponent controls '
        + 'until this creature leaves the battlefield.',
    'At the beginning of your upkeep, you may pay {2}{W}. If you do, create a 1/1 '
        + 'white Spirit creature token with flying.',
    'Whenever another creature you control dies, put a +1/+1 counter on this creature.'
].join('\n');
const SHORT_RULES = 'Flying\nWhen this creature enters, draw a card.';

const FIT_CASES = [
    { name: 'Vanilla Lines', rulesText: 'Flying' },
    { name: 'Two Abilities', rulesText: SHORT_RULES },
    { name: 'Long Rules', rulesText: LONG_RULES },
    { name: 'Longer Rules', rulesText: `${LONG_RULES}\n${LONG_RULES}` },
    {
        name: 'Reminder Text',
        rulesText: 'Climbing (This creature can\'t be blocked by creatures with '
            + 'greater toughness.)\nRiposte (Whenever this creature is dealt damage by '
            + 'another creature, it deals that much damage back.)'
    },
    {
        name: 'Symbols',
        rulesText: '{T}: Add {W}, {U}, {B}, {R}, or {G}.\n{2}{G}{G}, {T}, Sacrifice '
            + 'this land: Search your library for up to two basic land cards.'
    },
    {
        name: 'Modal Spell',
        rulesText: 'Choose one —\n• Destroy target artifact.\n• Destroy target '
            + 'enchantment.\n• Target player gains 4 life and draws a card, then '
            + 'discards a card.'
    },
    {
        name: 'Modal After Rules',
        rulesText: 'Kicker {2}\nChoose two. If this spell was kicked, choose three '
            + 'instead —\n• Counter target spell.\n• Return target creature to its '
            + 'owner\'s hand.\n• Draw a card.\n• Tap all creatures your opponents '
            + 'control.'
    },
    {
        name: 'Ability Word',
        rulesText: 'Landfall — Whenever a land you control enters, you gain 2 life and '
            + 'scry 1. If you control seven or more lands, draw a card instead.'
    },
    {
        name: 'Card Name',
        rulesText: 'When ~ enters, ~ deals 3 damage to any target. CARDNAME can\'t '
            + 'block this turn.'
    },
    {
        name: 'Flavored',
        rulesText: 'When this creature enters, draw a card.',
        flavorText: '"The quiet ones always know the most." —Sela, archivist of the '
            + 'deep vaults'
    },
    {
        name: 'Flavored Long',
        rulesText: LONG_RULES,
        flavorText: 'Some stories are told twice, once in triumph and once in warning.'
    },
    {
        name: 'Flavor Only',
        rulesText: '',
        flavorText: 'A land of endless summer.\nOr so the brochures claimed.'
    },
    { name: 'Max Font', rulesText: SHORT_RULES, maxFontSize: 15 },
    { name: 'Chopped', rulesText: LONG_RULES, chopTop: 6, chopBottom: 4 },
    { name: 'Inverted Frame', rulesText: LONG_RULES, frame: 'inverted' },
    { name: 'Dark Frame', rulesText: LONG_RULES, frame: 'dka' },
    {
        name: 'Creature',
        superType: 'Creature', subType: 'Spirit', power: '3', toughness: '3',
        rulesText: LONG_RULES
    },
    {
        name: 'Creature Flavored',
        superType: 'Creature', subType: 'Spirit', power: '2', toughness: '1',
        rulesText: 'Flying\nWhen this creature enters, you may return target creature '
            + 'card with mana value 2 or less from your graveyard to your hand.',
        flavorText: 'It remembers every soldier who ever fell beneath its wings.'
    }
];

function faceData(testCase) {
    return { template: 'magic/M15/Main', superType: 'Instant', ...testCase };
}

function flavorLines(count) {
    return Array.from({ length: count }, () => 'Flavor.').join('\n');
}

function nextFrame() {
    return new Promise(resolve => {
        requestAnimationFrame(() => setTimeout(resolve, 50));
    });
}

async function renderedTextSize(face) {
    const card = await buildCard({ front: face });
    const element = document.createElement('cm-card-face');
    element.style.width = '375px';
    element.face = card.front;
    document.body.append(element);
    try {
        await element.rendered();
        await document.fonts.ready;
        await nextFrame();
        await RenderScheduler.settle();
        const text = card.front.dom.root.querySelector('[module="Text"] auto-fit-text');
        return parseFloat(text.style.fontSize || getComputedStyle(text).fontSize);
    } finally {
        element.remove();
        card.front.dispose();
        await RenderScheduler.settle();
    }
}

describe('Text fit estimate', () => {
    useGame('magic');

    for (const testCase of FIT_CASES) {
        it(`matches the rendered rules text size of ${testCase.name}`, async () => {
            const face = faceData(testCase);
            const rendered = await renderedTextSize(face);
            const estimated = estimateTextFit(face, MINIMUM_SIZE).textSize;
            expect(Math.abs(estimated - rendered))
                .withContext(`${testCase.name}: estimated ${estimated}px, `
                    + `rendered ${rendered}px`)
                .toBeLessThanOrEqual(SIZE_TOLERANCE);
        });
    }

    it('counts the flavor lines that fit at the minimum size', async () => {
        const rulesText = LONG_RULES.split('\n').slice(0, 2).join('\n');
        const withLines = count => faceData({
            name: 'Capacity', rulesText, flavorText: flavorLines(count)
        });
        const capacity = estimateTextFit(withLines(0), MINIMUM_SIZE).flavorLines;
        expect(capacity).toBeGreaterThan(0);
        const fitting = await renderedTextSize(withLines(capacity));
        const overflowing = await renderedTextSize(withLines(capacity + 1));
        expect(fitting).toBeGreaterThanOrEqual(MINIMUM_SIZE);
        expect(overflowing).toBeLessThan(MINIMUM_SIZE);
    });

    it('does not estimate templates without a text box profile', () => {
        const walker = { template: 'magic/M15/Walker', rulesText: 'Draw a card.' };
        expect(estimateTextFit(walker, MINIMUM_SIZE)).toBeNull();
    });

    it('does not estimate special text structures', () => {
        const leveler = faceData({
            rulesText: 'Level up {2}\nLEVEL 1-3 2/3\nFlying\nLEVEL 4+ 4/4\n'
                + 'Flying, lifelink'
        });
        expect(estimateTextFit(leveler, MINIMUM_SIZE)).toBeNull();
    });
});
