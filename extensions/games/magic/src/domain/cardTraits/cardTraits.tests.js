import { initializeCardFace } from './initializeCardFace.js';
import {
    getCardTypes, getPrimaryType, isLand, isBasicLand, isPermanent
} from './cardTypes.js';
import {
    matchChoices, parseList, matchLevels, parseLevels, matchStation,
    parseStationLevels, matchAbilityWord, matchAbilityWordCandidate,
    matchMutate, matchPrototype, matchStatBox
} from './textStructures.js';

describe('Magic card face traits', () => {
    it('provides methods before fields are loaded and reads subsequent edits', () => {
        const face = {};
        initializeCardFace(face);
        expect(face.isLand()).toBeFalse();
        expect(face.hasNoText()).toBeTrue();
        expect(face.isTransform()).toBeFalse();
        face.superType = 'Legendary Snow Land';
        face.subType = 'Plains Island';
        face.rulesText = 'Daybound';
        expect(face.isLand()).toBeTrue();
        expect(face.isLegendary()).toBeTrue();
        expect(face.isSnow()).toBeTrue();
        expect(face.getPrimaryType()).toBe('Land');
        expect(face.isTransform()).toBeTrue();
        expect(face.getImplicitLandSymbols()).toEqual([
            { colors: ['w'] }, { colors: ['u'] }
        ]);
        face.superType = 'Creature';
        expect(face.isLand()).toBeFalse();
        expect(face.getImplicitLandSymbols()).toEqual([]);
    });

    it('preserves the existing type and keyword method names', () => {
        const face = {};
        initializeCardFace(face);
        const cases = [
            ['isCreature', 'superType', 'Creature'],
            ['isArtifact', 'superType', 'Artifact'],
            ['isEnchantment', 'superType', 'Enchantment'],
            ['isVehicle', 'subType', 'Vehicle'],
            ['isConspiracy', 'superType', 'Conspiracy'],
            ['isToken', 'superType', 'Token'],
            ['isEmblem', 'superType', 'Emblem'],
            ['isBasicLand', 'superType', 'Basic Land'],
            ['isCompanion', 'rulesText', 'Companion — A condition.'],
            ['isMiracle', 'rulesText', 'Miracle {W}'],
            ['isMutate', 'rulesText', 'Mutate {G}'],
            ['isPathbound', 'rulesText', 'Pathbound — {1}, Exile a card.'],
            ['isSpree', 'rulesText', 'Spree (Choose one or more additional costs.)'],
            ['isPrepared', 'rulesText', 'This creature enters prepared.'],
            ['isCase', 'subType', 'Case'],
            ['isPrototype', 'rulesText', 'Prototype {1}{B}{B} — 3/3'],
            ['hasStatBox', 'rulesText', 'Boss — 4/4']
        ];
        for (const [method, field, value] of cases) {
            face[field] = '';
            expect(face[method]()).withContext(method).toBeFalse();
            face[field] = value.toLowerCase();
            expect(face[method]()).withContext(method).toBeTrue();
        }
        for (const rulesText of [
            'Transform this card.', 'Transformed', 'Daybound',
            'Disturb {U}', 'More Than Meets the Eye {2}'
        ]) {
            face.rulesText = rulesText;
            expect(face.isTransform()).withContext(rulesText).toBeTrue();
        }
    });

    it('keeps methods out of copied data and supports rebuilding', () => {
        const face = { superType: 'Land' };
        initializeCardFace(face);
        initializeCardFace(face);
        expect({ ...face }).toEqual({ superType: 'Land' });
        expect(JSON.stringify(face)).toBe('{"superType":"Land"}');
        expect(face.isLand()).toBeTrue();
        face.isLand = () => false;
        expect(face.isLand()).toBeFalse();
    });

    it('shares type semantics with plain saved faces', () => {
        expect(isLand({ superType: 'Island creature' })).toBeFalse();
        expect(isBasicLand({ superType: 'Basic Land' })).toBeTrue();
        expect(isPermanent({ superType: 'Battle' })).toBeTrue();
        expect(getCardTypes({ superType: 'Tribal Artifact Creature' }))
            .toEqual(['Creature', 'Artifact', 'Kindred']);
        expect(getCardTypes({ superType: 'Tribal Kindred Instant' }))
            .toEqual(['Instant', 'Kindred']);
        expect(getCardTypes({})).toEqual(['Other']);
    });

    it('names primary types without supertypes', () => {
        expect(getPrimaryType({ superType: 'Legendary Artifact Creature' }))
            .toBe('Artifact Creature');
        expect(getPrimaryType({ superType: 'Basic Snow Land' })).toBe('Land');
        expect(getPrimaryType({ superType: 'token enchantment creature' }))
            .toBe('Enchantment Creature');
        expect(getPrimaryType({ superType: 'Legendary' })).toBe('');
        expect(getPrimaryType({})).toBe('');
    });

    it('recognizes choices repeatedly without changing parser state', () => {
        const face = { rulesText: '- Draw a card.\n- Gain life.' };
        initializeCardFace(face);
        for (let i = 0; i < 3; i++) {
            expect(face.hasChoices()).toBeTrue();
            expect(parseList(matchChoices(face.rulesText)[0]))
                .toEqual(['Draw a card.', 'Gain life.']);
        }
        face.rulesText = 'Ordinary rules text.';
        expect(face.hasChoices()).toBeFalse();
    });

    it('recognizes choices written with bullet characters', () => {
        const text = '\u2022 Draw a card.\n\u2022 Gain life.';
        expect(parseList(matchChoices(text)[0]))
            .toEqual(['Draw a card.', 'Gain life.']);
    });

    it('parses level-up bands with and without abilities', () => {
        const finalEmpty = [
            'Lifelink',
            'Level up {W}',
            'LEVEL 2-3',
            '3/3',
            'LEVEL 4+',
            '4/4'
        ].join('\n');
        const face = { rulesText: finalEmpty };
        initializeCardFace(face);
        expect(face.hasLevels()).toBeTrue();
        const finalEmptyMatch = matchLevels(finalEmpty);
        expect(finalEmptyMatch[1]).toBe('Lifelink\nLevel up {W}\n');
        expect(parseLevels(finalEmptyMatch[2])).toEqual([
            { range: '2-3', pt: '3/3', content: '' },
            { range: '4+', pt: '4/4', content: '' }
        ]);

        const middleEmpty = [
            'Level up {2}{G}',
            'LEVEL 1-3',
            '4/4',
            'LEVEL 4+',
            '6/6',
            'Trample'
        ].join('\n');
        expect(parseLevels(matchLevels(middleEmpty)[2])).toEqual([
            { range: '1-3', pt: '4/4', content: '' },
            { range: '4+', pt: '6/6', content: 'Trample' }
        ]);

        const singleEmpty = 'Level up {W}\nLEVEL 4+\n10/10';
        const singleMatch = matchLevels(singleEmpty);
        expect(singleMatch[1]).toBe('Level up {W}\n');
        expect(singleMatch[2]).toBe('LEVEL 4+\n10/10');
        expect(parseLevels(singleMatch[2])).toEqual([
            { range: '4+', pt: '10/10', content: '' }
        ]);

        const trailingWhitespace = 'Level up {W}\nLEVEL 2-3\n3/3   \nLEVEL 4+\n4/4  \n ';
        expect(parseLevels(matchLevels(trailingWhitespace)[2])).toEqual([
            { range: '2-3', pt: '3/3', content: '' },
            { range: '4+', pt: '4/4', content: '' }
        ]);
    });

    it('shares station recognition and parsing with rendering', () => {
        const face = { rulesText: 'Station 2\n2+ | Flying\n5+ | Vigilance' };
        initializeCardFace(face);
        expect(face.isStation()).toBeTrue();
        expect(parseStationLevels(matchStation(face.rulesText)[2])).toEqual([
            { range: '2+', content: 'Flying\n' },
            { range: '5+', content: 'Vigilance' }
        ]);
    });

    it('splits the mutate ability from the remaining rules text', () => {
        const face = { rulesText: 'Mutate {1}{G}{G} (Reminder.)\nReach\nTrample' };
        initializeCardFace(face);
        expect(face.isMutate()).toBeTrue();
        const [, mutateText, rulesText] = matchMutate(face.rulesText);
        expect(mutateText).toBe('Mutate {1}{G}{G} (Reminder.)');
        expect(rulesText).toBe('Reach\nTrample');
        expect(matchMutate('Mutate {G}')[2]).toBeUndefined();
        expect(matchMutate('Flying\nMutate {G}')).toBeNull();
    });

    it('recognizes pathbound only in the first paragraph', () => {
        const face = { rulesText: 'Flying\nPathbound — {1}' };
        initializeCardFace(face);
        expect(face.isPathbound()).toBeFalse();
        face.rulesText = 'Pathbound — {1}\nFlying';
        expect(face.isPathbound()).toBeTrue();
        face.rulesText = '_Pathbound_ — {1}\nFlying';
        expect(face.isPathbound()).toBeTrue();
    });

    it('splits the prototype cost, power and toughness from its rules text', () => {
        const face = {
            rulesText: 'Prototype {1}{B}{B} — 3/3 (Reminder.)\nMenace\nWard {2}'
        };
        initializeCardFace(face);
        expect(face.isPrototype()).toBeTrue();
        expect({ ...matchPrototype(face.rulesText).groups }).toEqual({
            keyword: 'Prototype',
            cost: '{1}{B}{B}',
            pt: '3/3',
            reminder: ' (Reminder.)',
            rules: 'Menace\nWard {2}'
        });
        expect(matchPrototype('Prototype {2}{R} - 3/2').groups.rules).toBeUndefined();
        expect(matchPrototype('Menace\nPrototype {2}{R} — 3/2')).toBeNull();
    });

    it('splits a stat box with any keyword and an optional cost', () => {
        const reminder = ' (As long as it’s your turn, this Boss is a creature.)';
        const face = { rulesText: `Boss - 4/4${reminder}\nDeathtouch` };
        initializeCardFace(face);
        expect(face.hasStatBox()).toBeTrue();
        expect(face.isPrototype()).toBeFalse();
        expect({ ...matchStatBox(face.rulesText).groups }).toEqual({
            keyword: 'Boss',
            cost: undefined,
            pt: '4/4',
            reminder,
            rules: 'Deathtouch'
        });
        const costed = { ...matchStatBox('Grand Boss {2}{B} — 5/5').groups };
        expect(costed).toEqual(jasmine.objectContaining({
            keyword: 'Grand Boss', cost: '{2}{B}', pt: '5/5'
        }));
        expect(matchPrototype('Boss {1}{B} — 4/4')).toBeNull();
        expect(matchPrototype('Prototype — 4/4')).toBeNull();
        expect(matchStatBox('Landfall — Whenever a land enters, draw.')).toBeNull();
        expect(matchStatBox('Deathtouch\nBoss — 4/4')).toBeNull();
        expect(matchStatBox('Target creature gets -2/-2 until end of turn.')).toBeNull();
    });

    it('matches only recognized ability words while exposing candidate headers', () => {
        const known = new Set(['landfall', 'trailblaze']);
        const isAbilityWord = name => known.has(name.toLowerCase());
        const label = text => matchAbilityWord(text, isAbilityWord)?.[1];
        expect(label('Landfall — Whenever a land you control enters, scry 1.'))
            .toBe('Landfall');
        expect(label('Trailblaze - Draw a card.')).toBe('Trailblaze');
        expect(label('Mark of Chaos Ascendant — During your turn, you win.'))
            .toBeUndefined();
        expect(label('Ward — Pay 3 life.')).toBeUndefined();
        expect(label('Cumulative upkeep — Pay 1 life.')).toBeUndefined();
        expect(label('Draw a card. Then — discard a card.')).toBeUndefined();
        expect(label('+{1} — Draw a card.')).toBeUndefined();
        expect(matchAbilityWordCandidate(
            'Mark of Chaos Ascendant — During your turn, you win.'
        )?.[1]).toBe('Mark of Chaos Ascendant');
        expect(matchAbilityWordCandidate('Hero’s Reward - Draw a card.')?.[1])
            .toBe('Hero’s Reward');
        expect(matchAbilityWordCandidate('lowercase — Draw a card.')).toBeNull();
    });
});
