import { Oracle } from 'oracle-of-pie';
import CreaturePoints from './CreaturePoints.js';

describe('Creature points', () => {
    const oracle = new Oracle({ recoverClauses: true });

    function parse(text, power = '2', toughness = '2', typeLine = 'Creature — Beast') {
        return oracle.parseFace({
            name: 'Beast', typeLine, manaCost: '{3}{G}',
            text, power, toughness
        });
    }

    function lines(text, power, toughness, typeLine) {
        return new CreaturePoints(parse(text, power, toughness, typeLine)).lines;
    }

    it('counts +1/+1 counters the creature enters with as power and toughness', () => {
        const text = 'This creature enters with four +1/+1 counters on it.';
        expect(lines(text, '0', '0')).toEqual([
            'Power +4', 'Toughness +4', 'Power 4 or more +1'
        ]);
    });

    it('assumes +1/+1 counters when the counters are chosen', () => {
        const text = 'This creature enters with three counters on it chosen from among '
            + '+1/+1 counters, flying counters, and trample counters.';
        expect(lines(text, '0', '0')).toEqual(['Power +3', 'Toughness +3']);
    });

    it('counts keyword counters like keywords', () => {
        const text = 'This creature enters with a flying counter on it.';
        expect(lines(text)).toEqual(['Power +2', 'Toughness +2', 'Keyword counters +1']);
    });

    it('subtracts two points for each counter that disables the creature', () => {
        const stunned = 'This creature enters tapped with three stun counters on it.';
        expect(lines(stunned, '3', '3')).toEqual([
            'Power +3', 'Toughness +3', 'Enters disabled -6'
        ]);
        const hungry = 'This creature enters with three hunger counters on it.\n'
            + 'This creature can\'t attack or block while it has a hunger counter '
            + 'on it.\n'
            + 'Sacrifice a nonland permanent: Remove a counter from this creature.';
        expect(lines(hungry, '3', '3')).toEqual([
            'Power +3', 'Toughness +3', 'Abilities +1', 'Repeatable abilities +1',
            'Enters disabled -6'
        ]);
    });

    it('subtracts a point for entering tapped', () => {
        expect(lines('This creature enters tapped.')).toEqual([
            'Power +2', 'Toughness +2', 'Enters disabled -1'
        ]);
    });

    it('does not penalize creatures for making other permanents enter tapped', () => {
        const text = 'Creatures your opponents control enter tapped.';
        expect(lines(text)).not.toContain('Enters disabled -1');
    });

    it('does not score creatures whose stats are not printed numbers', () => {
        expect(CreaturePoints.scores(parse('Trample', '*', '*'))).toBeFalse();
        expect(CreaturePoints.scores(parse('Trample'))).toBeTrue();
    });

    it('subtracts crew cost for Vehicles without counting crew as an ability', () => {
        const vehicle = 'Artifact — Vehicle';
        expect(lines('Flying\nCrew 2', '3', '3', vehicle)).toEqual([
            'Power +3', 'Toughness +3', 'Abilities +1', 'Crew -2'
        ]);
        expect(lines('Flying, crew 2', '3', '3', vehicle)).toEqual([
            'Power +3', 'Toughness +3', 'Abilities +1', 'Crew -2'
        ]);
        expect(lines('Crew 3\nCrew 1', '3', '3', vehicle)).toEqual([
            'Power +3', 'Toughness +3', 'Crew -1'
        ]);
    });

    it('does not penalize creatures or non-numeric crew costs', () => {
        expect(lines('Crew 2', '3', '3', 'Artifact Creature — Vehicle')).toEqual([
            'Power +3', 'Toughness +3'
        ]);
        expect(lines('Crew X', '3', '3', 'Artifact — Vehicle')).toEqual([
            'Power +3', 'Toughness +3'
        ]);
    });
});
