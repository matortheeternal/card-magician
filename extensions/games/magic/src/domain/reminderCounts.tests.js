import { countMechanicReminders } from './reminderCounts.js';

describe('countMechanicReminders', () => {
    it('counts cards matching each reminder variant including normalized quotes', () => {
        const its = 'It\'s an artifact with "{T}: Add {C}."';
        const itIs = 'It is an artifact with "{T}: Add {C}."';
        const definition = { name: 'Ichor', reminders: [its, itIs] };
        const project = {
            customTokens: [definition],
            cards: [
                { name: 'A', front: {
                    rulesText: 'Create an Ichor token. '
                        + '(It\u2019s an artifact  with \u201C{T}: Add {C}.\u201D)'
                } },
                { name: 'B', front: {
                    rulesText: `Create an Ichor token. (${its})`
                } },
                { name: 'C', front: {
                    rulesText: `Create an Ichor token. (${itIs})`
                } }
            ]
        };
        expect(countMechanicReminders(project, 'tokens', definition)).toEqual({
            [its]: 2,
            [itIs]: 1
        });
    });

    it('counts cards matching a {self} template across permanent types', () => {
        const template = 'Move a counter from this {self} onto it.';
        const definition = { name: 'Transfuse', reminder: template };
        const project = {
            customKeywords: [definition],
            cards: [
                { name: 'A', front: {
                    superType: 'Creature',
                    rulesText: 'Transfuse (Move a counter from this creature onto it.)'
                } },
                { name: 'B', front: {
                    superType: 'Artifact',
                    rulesText: 'Transfuse (Move a counter from this artifact onto it.)'
                } }
            ]
        };
        expect(countMechanicReminders(project, 'keywords', definition)).toEqual({
            [template]: 2
        });
    });
});
