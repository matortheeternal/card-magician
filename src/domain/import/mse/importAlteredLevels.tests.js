import { importFront } from '../../../shared/testing/mseFixture.js';
import { useGame } from '../../../shared/testing/gameFixture.js';

const ULTIMATE_INSECT = {
    name: 'Ultimate Insect', casting_cost: 'BG',
    super_type: '<word-list-type-en>Creature</word-list-type-en>',
    rule_text: 'Creatures your opponent’s control get -2/-2.',
    level_1: '1-4', level_2: '5+',
    level_1_text: '<kw-0><key>Level up—<param-cost>Sacrifice an Insect or pay '
        + '<sym>3</sym></param-cost></key></kw-0>',
    level_2_text: '<kw-a><key>Flying</key></kw-a>, <kw-0><key>ward '
        + '<param-cost><sym-auto>1</sym-auto></param-cost></key></kw-0>',
    level_3_text: 'Flying, ward <sym-auto>2</sym-auto>\n'
        + 'Creatures your opponents control get -2/-2.   ',
    power: '3', power_2: '4', power_3: '7',
    toughness: '3', toughness_2: '4', toughness_3: '7'
};

const SPACECRAFT = {
    name: 'Test Ship',
    super_type: 'Artifact',
    sub_type: '<word-list-artifact>Spacecraft</word-list-artifact>',
    level_1_text: 'Station',
    level_1: '3+', level_2_text: 'Flying',
    level_2: '8+', level_3_text: 'Vigilance',
    power_3: '5', toughness_3: '4'
};

function textStructures() {
    return activeGame.textStructures;
}

describe('MSE m15-altered level layouts', () => {
    useGame('magic');

    it('imports leveler sections even when the leveler frame is unset', async () => {
        const front = await importFront('m15-altered', ULTIMATE_INSECT);
        expect(front.template).toBe('magic/M15/Main');
        expect(front.rulesText).toBe(
            'Level up—Sacrifice an Insect or pay {3}\n'
            + 'LEVEL 1-4\n4/4\nFlying, ward {1}\n'
            + 'LEVEL 5+\n7/7\nFlying, ward {2}\n'
            + 'Creatures your opponents control get -2/-2.'
        );
        expect([front.power, front.toughness]).toEqual(['3', '3']);
        expect(textStructures().matchLevels(front.rulesText)).toBeTruthy();
    });

    it('imports the fourth level and its separate power fields', async () => {
        const front = await importFront('m15-altered', {
            level_1_text: 'Level up {1}',
            level_1: '1', level_2_text: 'A', power_2: '1', toughness_2: '1',
            level_2: '2', level_3_text: 'B', power_3: '2', toughness_3: '2',
            level_3: '3+', level_4_text: 'C', power_7: '3', toughness_7: '3'
        }, { frames: 'leveler' });
        expect(front.rulesText).toBe(
            'Level up {1}\nLEVEL 1\n1/1\nA\nLEVEL 2\n2/2\nB\nLEVEL 3+\n3/3\nC'
        );
    });

    it('imports station sections of leveler frames with station containers', async () => {
        const front = await importFront('m15-altered', SPACECRAFT, {
            frames: 'leveler', level_containers: 'station'
        });
        expect(front.rulesText).toBe('Station\n3+ | Flying\n8+ | Vigilance');
        expect([front.power, front.toughness]).toEqual(['5', '4']);
        expect(textStructures().matchStation(front.rulesText)).toBeTruthy();
        expect(front.showPT).toBeTrue();
    });

    it('imports station sections of auto spacecraft', async () => {
        const front = await importFront('m15-altered', SPACECRAFT, {
            other_options: 'auto spacecraft'
        });
        expect(front.rulesText).toBe('Station\n3+ | Flying\n8+ | Vigilance');
    });

    it('puts the mutate ability before the rules text', async () => {
        const front = await importFront('m15-altered', {
            level_1_text: 'Mutate <sym>1GG</sym>', rule_text: 'Reach'
        }, { frames: 'mutate' });
        expect(front.rulesText).toBe('Mutate {1}{G}{G}\nReach');
        expect(textStructures().matchMutate(front.rulesText)).toBeTruthy();
    });

    it('injects the prototype cost and stats before the reminder text', async () => {
        const front = await importFront('m15-altered', {
            level_1_text: 'Prototype <i-auto>(Reminder.)</i-auto>',
            casting_cost_2: '1BB', power_2: '3', toughness_2: '3',
            rule_text: 'Menace'
        }, { frames: 'prototype' });
        expect(front.rulesText).toBe('Prototype {1}{B}{B} — 3/3 (Reminder.)\nMenace');
        expect(textStructures().matchPrototype(front.rulesText)).toBeTruthy();
    });

    it('keeps the rules text of cards without level data', async () => {
        const front = await importFront('m15-altered', { rule_text: 'Flying' });
        expect(front.rulesText).toBe('Flying');
    });
});
