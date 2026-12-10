import { symbolRegistry } from 'mana-scribe';
import { useGame } from '../../../../../../src/shared/testing/gameFixture.js';
import Cardskin from '../../../../../../src/domain/cardskins/Cardskin.js';
import CustomColoredMana from '../symbols/custom/CustomColoredMana.js';
import CardInspector from './CardInspector.js';

function card(front) {
    const result = { front };
    front.parent = () => result;
    return result;
}

function instant(rulesText, manaCost, name = 'Test Spell') {
    return card({ name, superType: 'Instant', manaCost, rulesText });
}

function creature(rulesText, manaCost) {
    return card({
        name: 'Bear',
        superType: 'Creature',
        power: '2',
        toughness: '2',
        rarity: 'common',
        manaCost,
        rulesText
    });
}

function withSilver(item, run) {
    const silver = new CustomColoredMana({
        symbol: 'O', name: 'Silver', color: '#9c92b3', ...item
    });
    const previous = activeGame.customManaSymbols;
    silver.register(symbolRegistry);
    activeGame.customManaSymbols = { customColors: [silver], customColor: () => silver };
    try {
        run();
    } finally {
        activeGame.customManaSymbols = previous;
        symbolRegistry.remove('O');
    }
}

describe('Custom color pie inspections', () => {
    useGame('magic');

    it('leaves unconfigured custom colors unjudged without crashing', () => {
        withSilver({}, () => {
            const target = instant('Destroy target creature.', '{1}{O}');
            const result = new CardInspector().inspect(target, {});
            const removal = result
                .filter(item => item.inspectionId === 'destroy-creature');
            expect(removal).toEqual([]);
        });
    });

    it('uses cardskin pie definitions and project overrides for custom colors', () => {
        const skin = new Cardskin(null, {
            id: 'magic/test-silver',
            colors: {
                i: {
                    name: 'Silver',
                    pie: {
                        tiers: {
                            primary: ['keyword-flying'],
                            tertiary: ['counterspell']
                        },
                        exceptions: {
                            'destroy-creature': ['flying', 'token-exchange']
                        }
                    }
                }
            }
        }, new Set());
        spyOn(activeGame, 'getCardskin')
            .and.callFake(id => (id === skin.id ? skin : null));

        withSilver({ cardskin: { id: 'magic/test-silver', color: 'i' } }, () => {
            const inspector = new CardInspector();
            const flyer = creature('Flying', '{O}');
            const counter = instant('Counter target spell.', '{O}{O}');
            const removal = instant('Destroy target creature.', '{1}{O}');
            const antiFlyer = instant('Destroy target creature with flying.', '{1}{O}');
            const tokenExchange = instant(
                'Destroy target creature. Its controller creates a 3/3 green Beast'
                + ' creature token.',
                '{1}{O}'
            );

            const flagsOf = (target, id, project = {}) => inspector
                .inspect(target, project)
                .filter(item => item.inspectionId === id);

            expect(flagsOf(flyer, 'keyword-flying')).toEqual([]);
            expect(flagsOf(counter, 'counterspell').map(item => item.message))
                .toEqual(['Pie bend in silver.']);
            expect(flagsOf(removal, 'destroy-creature').map(item => item.message))
                .toEqual(['Pie break in silver.']);
            expect(flagsOf(antiFlyer, 'destroy-creature')).toEqual([]);
            expect(flagsOf(tokenExchange, 'destroy-creature')).toEqual([]);

            const overridden = {
                inspectionOverrides: { 'destroy-creature': { tiers: { O: 'primary' } } }
            };
            expect(flagsOf(removal, 'destroy-creature', overridden)).toEqual([]);
        });
    });

    it('checks custom colors that opt in via checkColorPie', () => {
        withSilver({ checkColorPie: true }, () => {
            const inspector = new CardInspector();
            const removal = instant('Destroy target creature.', '{1}{O}');
            const flags = inspector.inspect(removal, {})
                .filter(item => item.inspectionId === 'destroy-creature');
            expect(flags.map(item => item.message)).toEqual(['Pie break in silver.']);
        });
    });
});
