import {
    autodetectMechanics,
    autodetectMechanicsAsync
} from './projectMechanics.js';

const STATIC = 'Whenever this creature becomes blocked, draw a card.';
const GRANTED = 'Whenever it becomes blocked, draw a card.';

function project(customKeywords = []) {
    const rulesText = `Retreat (${STATIC})\n`
        + `Target creature gains retreat until end of turn. (${GRANTED})`;
    return { customKeywords, cards: [{ name: 'Fall Back', front: { rulesText } }] };
}

function detect(customKeywords) {
    const entries = customKeywords.map(definition => ({ kind: 'keywords', definition }));
    const [entry] = autodetectMechanics(project(customKeywords), null, entries);
    return entry.definition.reminderTypes;
}

describe('mechanic autodetection reminder types', () => {
    it('types newly discovered reminders by where they were printed', () => {
        expect(detect([])).toEqual({ [STATIC]: 'static', [GRANTED]: 'granted' });
    });

    it('keeps reminder types the designer already chose', () => {
        const saved = { name: 'Retreat', reminders: [STATIC, GRANTED],
            reminderTypes: { [GRANTED]: 'anthem' } };
        expect(detect([saved])).toEqual({ [STATIC]: 'static', [GRANTED]: 'anthem' });
    });

    it('keeps singular and general variants for counted-noun keywords', () => {
        const paramProject = {
            customKeywords: [],
            cards: [
                { name: 'Mill One',
                    front: { rulesText: 'Grind 1 (Target player mills a card.)' } },
                { name: 'Mill Two',
                    front: { rulesText: 'Grind 2 (Target player mills two cards.)' } }
            ]
        };
        const [entry] = autodetectMechanics(paramProject, null, []);
        expect(entry.definition.name).toBe('Grind');
        expect(entry.definition.reminders).toEqual([
            'Target player mills a card.',
            'Target player mills {number} cards.'
        ]);
        expect(entry.definition.reminderForms).toEqual({
            'Target player mills a card.': 'singular'
        });
    });

    it('merges digit-only parameterized reminders into one general template', () => {
        const paramProject = {
            customKeywords: [],
            cards: [
                { name: 'Drain One',
                    front: { rulesText: 'Siphon 1 (Each opponent loses 1 life.)' } },
                { name: 'Drain Two',
                    front: { rulesText: 'Siphon 2 (Each opponent loses 2 life.)' } }
            ]
        };
        const [entry] = autodetectMechanics(paramProject, null, []);
        expect(entry.definition.name).toBe('Siphon');
        expect(entry.definition.reminder).toBe('Each opponent loses {number} life.');
        expect(entry.definition.reminders).toBeUndefined();
        expect(entry.definition.reminderForms).toBeUndefined();
    });

    it('merges {self} variants across permanent types and replaces old concrete rows',
       () => {
           const creatureText = 'Move a counter from this creature onto it.';
           const artifactText = 'Move a counter from this artifact onto it.';
           const saved = {
               name: 'Transfuse',
               reminders: [creatureText, artifactText],
               reminderTypes: { [creatureText]: 'static', [artifactText]: 'static' }
           };
           const selfProject = {
               customKeywords: [saved],
               cards: [
                   { name: 'A', front: {
                       superType: 'Creature',
                       rulesText: `Transfuse (${creatureText})`
                   } },
                   { name: 'B', front: {
                       superType: 'Artifact',
                       rulesText: `Transfuse (${artifactText})`
                   } }
               ]
           };
           const entries = [{ kind: 'keywords', definition: saved }];
           const [entry] = autodetectMechanics(selfProject, null, entries);
           expect(entry.definition.reminder).toBe(
               'Move a counter from this {self} onto it.'
           );
           expect(entry.definition.reminders).toBeUndefined();
       });

    it('reports determinate progress during async autodetection', async () => {
        const events = [];
        const reporter = {
            setMax: max => events.push(['max', max]),
            setStatus: status => events.push(['status', status]),
            setOperation: op => events.push(['op', op]),
            increment: (amount = 1) => events.push(['inc', amount])
        };
        const entries = await autodetectMechanicsAsync(project([]), null, [], reporter);
        expect(entries.length).toBe(1);
        expect(entries[0].definition.name).toBe('Retreat');
        const max = events.find(([type]) => type === 'max')[1];
        const totalInc = events
            .filter(([type]) => type === 'inc')
            .reduce((sum, [, amount]) => sum + amount, 0);
        expect(totalInc).toBe(max);
    });
});
