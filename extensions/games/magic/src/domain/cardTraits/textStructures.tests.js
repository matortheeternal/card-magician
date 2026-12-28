import { initializeCardFace } from './initializeCardFace.js';
import {
    matchForcedLevels, matchForcedStation, matchForcedStatBox,
    computeAutoTextStructure, resolveActiveTextStructure
} from './textStructures.js';

describe('Forced text structures', () => {
    it('parses forced levelers with custom labels, symbols, and blank lines', () => {
        const text = [
            'Activate only as a sorcery.',
            '',
            'TIER {R}',
            '3/3',
            '',
            'FINAL STAGE {2}{R}',
            '6/6',
            'First strike'
        ].join('\n');
        const match = matchForcedLevels(text);
        expect(match[0]).toBe(text);
        expect(match.startText).toBe('Activate only as a sorcery.');
        expect(match.levels).toEqual([
            { label: 'TIER', range: '{R}', pt: '3/3', content: '' },
            { label: 'FINAL STAGE', range: '{2}{R}', pt: '6/6', content: 'First strike' }
        ]);
        expect(matchForcedLevels('Flying\nHaste')).toBeNull();
    });

    it('parses forced stations with short custom badges or symbols', () => {
        const text = [
            'Charge up.',
            'I | Flying',
            'MAX | Vigilance',
            'First strike',
            '{W} | Lifelink'
        ].join('\n');
        const match = matchForcedStation(text);
        expect(match[0]).toBe(text);
        expect(match.startText).toBe('Charge up.');
        expect(match.levels).toEqual([
            { range: 'I', content: 'Flying' },
            { range: 'MAX', content: 'Vigilance\nFirst strike' },
            { range: '{W}', content: 'Lifelink' }
        ]);
        expect(matchForcedStation('Intro\nTooLong | Nope')).toBeNull();
    });

    it('parses forced stat boxes with flexible keywords and separators', () => {
        const compact = matchForcedStatBox('Boss-4/4 (Reminder.)\nDeathtouch');
        expect({ ...compact.groups }).toEqual({
            keyword: 'Boss',
            cost: undefined,
            pt: '4/4',
            reminder: ' (Reminder.)',
            rules: 'Deathtouch'
        });
        const numbered = matchForcedStatBox('Tier 2 {1}{B}-5/5\nTrample');
        expect({ ...numbered.groups }).toEqual({
            keyword: 'Tier 2',
            cost: '{1}{B}',
            pt: '5/5',
            reminder: '',
            rules: 'Trample'
        });
        expect(matchForcedStatBox('Flying\nHaste')).toBeNull();
    });

    it('resolves active text structure across auto, none, and forced modes', () => {
        const face = { rulesText: 'Boss-4/4\nDeathtouch', textStructure: 'auto' };
        initializeCardFace(face);
        expect(computeAutoTextStructure(face)).toBe('none');
        expect(resolveActiveTextStructure(face)).toBe('none');

        face.textStructure = 'statBox';
        expect(resolveActiveTextStructure(face)).toBe('statBox');

        face.rulesText = 'Prototype {1}{B} — 3/3';
        face.textStructure = 'auto';
        expect(resolveActiveTextStructure(face)).toBe('statBox');

        face.textStructure = 'none';
        expect(resolveActiveTextStructure(face)).toBe('none');

        face.rulesText = 'Flying';
        face.textStructure = 'leveler';
        expect(resolveActiveTextStructure(face)).toBe('none');

        face.rulesText = 'Mutate {G}\nReach';
        face.textStructure = 'auto';
        face.mutateStyle = 'disabled';
        expect(resolveActiveTextStructure(face)).toBe('none');
    });
});
