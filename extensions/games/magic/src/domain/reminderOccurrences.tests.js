import Oracle from 'oracle-of-pie';
import { reminderOccurrences, rewriteReminderInText } from './reminderOccurrences.js';

function parseWith(text, definitions = {}, typeLine = 'Creature — Elf') {
    const normalized = Array.isArray(definitions)
        ? { keywords: definitions } : definitions;
    const project = {
        customKeywords: normalized.keywords ?? [],
        customKeywordActions: normalized.actions ?? [],
        customTokens: normalized.tokens ?? []
    };
    const oracle = new Oracle({ definitions: normalized });
    const parsed = oracle.parseFace({ name: 'Test Card', typeLine, text });
    return { parsed, project, oracle };
}

describe('reminderOccurrences with parameterized templates', () => {
    it('picks singular vs general variants for counted-noun keywords', () => {
        const general = 'Target player mills {number} cards.';
        const singular = 'Target player mills a card.';
        const keywords = [{
            name: 'Grind',
            reminders: [general, singular],
            reminderTypes: { [general]: 'static', [singular]: 'static' },
            reminderForms: { [singular]: 'singular' }
        }];
        const one = parseWith('Grind 1 (Target player mills a card.)', keywords);
        const [first] = reminderOccurrences(one.parsed, one.project, one.oracle);
        expect(first.current).toBe('Target player mills a card.');
        expect(first.recommended).toBe('Target player mills a card.');

        const three = parseWith('Grind 3', keywords);
        const [second] = reminderOccurrences(three.parsed, three.project, three.oracle);
        expect(second.recommended).toBe('Target player mills three cards.');
        expect(second.options.map(option => option.text)).toEqual([
            'Target player mills three cards.'
        ]);
    });

    it('picks variable (When X) variants only for X occurrences', () => {
        const general = 'If an opponent was dealt damage this turn, this creature '
            + 'enters with {number} +1/+1 counters on it.';
        const variable = 'This creature enters with X +1/+1 counters on it, where X '
            + 'is the damage dealt to your opponents this turn.';
        const keywords = [{
            name: 'Bloodthirst',
            reminders: [general, variable],
            reminderForms: { [variable]: 'variable' }
        }];
        const xCase = parseWith('Bloodthirst X', keywords);
        const [xOcc] = reminderOccurrences(xCase.parsed, xCase.project, xCase.oracle);
        expect(xOcc.recommended).toBe(variable);

        const twoCase = parseWith('Bloodthirst 2', keywords);
        const [twoOcc] = reminderOccurrences(
            twoCase.parsed, twoCase.project, twoCase.oracle
        );
        expect(twoOcc.options.map(option => option.text)).toEqual([
            'If an opponent was dealt damage this turn, this creature enters with '
            + 'two +1/+1 counters on it.'
        ]);
    });

    it('renders imperative and mana costs for custom cost templates', () => {
        const template = 'Counter it unless that player {cost}.';
        const keywords = [{ name: 'Barrier', reminder: template }];
        const mana = parseWith('Barrier {2}', keywords);
        const [manaOccurrence] = reminderOccurrences(
            mana.parsed, mana.project, mana.oracle
        );
        expect(manaOccurrence.recommended).toBe(
            'Counter it unless that player pays {2}.'
        );

        const sacrifice = parseWith('Barrier—Sacrifice a creature.', keywords);
        const [sacOccurrence] = reminderOccurrences(
            sacrifice.parsed, sacrifice.project, sacrifice.oracle
        );
        expect(sacOccurrence.recommended).toBe(
            'Counter it unless that player sacrifices a creature.'
        );
    });

    it('uses canon reminders from oracle-of-pie with filled parameters', () => {
        const { parsed, project, oracle } = parseWith('Islandcycling {2}');
        const [occurrence] = reminderOccurrences(parsed, project, oracle);
        expect(occurrence.options[0].text).toBe(
            '{2}, Discard this card: Search your library for an Island card, '
            + 'reveal it, put it into your hand, then shuffle.'
        );

        const ward = parseWith('Ward—Sacrifice a creature.');
        const [wardOcc] = reminderOccurrences(ward.parsed, ward.project, ward.oracle);
        expect(wardOcc.recommended).toContain(
            'unless that player sacrifices a creature.'
        );

        const flying = parseWith('Flying', {}, 'Artifact — Vehicle');
        const [flyOcc] = reminderOccurrences(
            flying.parsed, flying.project, flying.oracle
        );
        expect(flyOcc.recommended).toBe('');
        expect(flyOcc.options[0].text).toBe(
            'This artifact can\'t be blocked except by creatures with flying or reach.'
        );

        const beginnerProject = { ...flying.project, commonReminderPolicy: 'all' };
        const [beginnerFly] = reminderOccurrences(
            flying.parsed, beginnerProject, flying.oracle, 'common'
        );
        expect(beginnerFly.recommended).toBe(
            'This artifact can\'t be blocked except by creatures with flying or reach.'
        );

        const [rareWard] = reminderOccurrences(
            ward.parsed, ward.project, ward.oracle, 'rare'
        );
        expect(rareWard.recommended).toBe('');
        expect(rareWard.options[0].text).toContain(
            'unless that player sacrifices a creature.'
        );

        const madness = parseWith('Madness {B}');
        const [setCommon] = reminderOccurrences(
            madness.parsed, { ...madness.project, commonReminderPolicy: 'set' },
            madness.oracle, 'common'
        );
        expect(setCommon.recommended).toContain('cast it for its madness cost');

        const [deciduousCommon] = reminderOccurrences(
            ward.parsed, { ...ward.project, commonReminderPolicy: 'set' },
            ward.oracle, 'common'
        );
        expect(deciduousCommon.recommended).toBe('');
    });

    it('rewrites and deletes parameterized reminders across different values', () => {
        const oldTemplate = 'Target player mills {number} cards.';
        const newTemplate = 'Each opponent mills {number} cards.';
        const keywords = [{ name: 'Grind', reminder: oldTemplate }];

        const two = parseWith('Grind 2 (Target player mills two cards.)', keywords);
        expect(rewriteReminderInText(
            two.parsed, two.oracle, 'Grind', oldTemplate, newTemplate
        )).toBe('Grind 2 (Each opponent mills two cards.)');

        const three = parseWith('Grind 3 (Target player mills three cards.)', keywords);
        expect(rewriteReminderInText(
            three.parsed, three.oracle, 'Grind', oldTemplate, ''
        )).toBe('Grind 3');
    });

    it('finds reminders for custom keyword actions and custom tokens', () => {
        const archiveText = 'Exile a noncreature card from your graveyard.';
        const inlineArchive = 'To archive, exile a noncreature card from your graveyard.';
        const singularIchor = 'It\'s an artifact with "{T}: Add {C}."';
        const pluralIchor = 'They are artifacts with "{T}: Add {C}."';
        const defs = {
            actions: [{
                name: 'archive',
                takesObject: true,
                reminders: [archiveText, inlineArchive],
                reminderTypes: { [archiveText]: 'standalone', [inlineArchive]: 'inline' }
            }],
            tokens: [{
                name: 'Ichor',
                reminders: [pluralIchor, singularIchor],
                reminderForms: { [singularIchor]: 'singular' }
            }]
        };

        const actionCase = parseWith('When ~ enters, archive a noncreature card.', defs);
        const [actionOcc] = reminderOccurrences(
            actionCase.parsed, actionCase.project, actionCase.oracle
        );
        expect(actionOcc.recommended).toBe(archiveText);

        const multiAction = parseWith('Archive up to two noncreature cards.', defs);
        const [multiOcc] = reminderOccurrences(
            multiAction.parsed, multiAction.project, multiAction.oracle
        );
        expect(multiOcc.recommended).toBe(inlineArchive);

        const oneToken = parseWith('Create an Ichor token.', defs);
        const [oneOcc] = reminderOccurrences(
            oneToken.parsed, oneToken.project, oneToken.oracle
        );
        expect(oneOcc.recommended).toBe(singularIchor);

        const twoTokens = parseWith('Create two Ichor tokens.', defs);
        const [twoOcc] = reminderOccurrences(
            twoTokens.parsed, twoTokens.project, twoTokens.oracle
        );
        expect(twoOcc.recommended).toBe(pluralIchor);
        expect(twoOcc.options.map(option => option.text)).toEqual([pluralIchor]);

        const oldIchor = 'It is an artifact with "{T}: Add {C}."';
        const ichorCard = parseWith(
            `Create an Ichor token.  (${oldIchor})`,
            { tokens: [{ name: 'Ichor', reminders: [oldIchor, singularIchor] }] }
        );
        expect(rewriteReminderInText(
            ichorCard.parsed, ichorCard.oracle, 'Ichor', oldIchor, singularIchor
        )).toBe(`Create an Ichor token. (${singularIchor})`);
    });

    it('inserts new reminder text after a sentence-ending period', () => {
        const surveil = parseWith('Surveil 2.');
        const [occurrence] = reminderOccurrences(
            surveil.parsed, surveil.project, surveil.oracle
        );
        expect(occurrence.start).toBe('Surveil 2.'.length);
        expect(occurrence.end).toBe(occurrence.start);
    });

    it('omits canon and custom special actions without existing reminder text', () => {
        const ring = parseWith('When ~ enters, the Ring tempts you.');
        expect(reminderOccurrences(ring.parsed, ring.project, ring.oracle)).toEqual([]);

        const transform = parseWith('Transform ~.');
        expect(reminderOccurrences(transform.parsed, transform.project, transform.oracle))
            .toEqual([]);

        const custom = parseWith(
            'When ~ enters, choose your protagonist.',
            { actions: [{ name: 'choose your protagonist', special: true }] }
        );
        expect(reminderOccurrences(custom.parsed, custom.project, custom.oracle))
            .toEqual([]);
    });

    it('uses singular and plural canon token reminders for predefined tokens', () => {
        const one = parseWith('Create a Treasure token.');
        const [oneOcc] = reminderOccurrences(one.parsed, one.project, one.oracle);
        expect(oneOcc.recommended).toBe(
            'It\'s an artifact with "{T}, Sacrifice this token: '
            + 'Add one mana of any color."'
        );

        const two = parseWith('Create two Treasure tokens.');
        const [twoOcc] = reminderOccurrences(two.parsed, two.project, two.oracle);
        expect(twoOcc.recommended).toBe(
            'They\'re artifacts with "{T}, Sacrifice this token: '
            + 'Add one mana of any color."'
        );

        const map = parseWith('Create a Map token.');
        const [mapOcc] = reminderOccurrences(map.parsed, map.project, map.oracle);
        expect(mapOcc.recommended).toContain('Target creature you control explores.');
    });

    it('finds canon and custom batching terms and named rules concepts', () => {
        const historic = parseWith('Whenever you cast a historic spell, draw a card.');
        const [histOcc] = reminderOccurrences(
            historic.parsed, historic.project, historic.oracle
        );
        expect(histOcc.keyword).toBe('Historic');
        expect(histOcc.recommended).toBe(
            'Artifacts, legendaries, and Sagas are historic.'
        );

        const crime = parseWith('Whenever you commit a crime, scry 1.');
        const crimeOcc = reminderOccurrences(crime.parsed, crime.project, crime.oracle)
            .find(item => item.keyword === 'Commit a crime');
        expect(crimeOcc.recommended).toContain('is a crime.');

        const relic = parseWith('Whenever you cast a relic spell, draw a card.');
        const project = {
            ...relic.project,
            customBatchTerms: [{
                name: 'Relic',
                reminder: 'Artifacts, Enchantments, and Sagas are relics.'
            }]
        };
        const [relicOcc] = reminderOccurrences(
            relic.parsed, project, relic.oracle, 'rare'
        );
        expect(relicOcc.recommended).toBe(
            'Artifacts, Enchantments, and Sagas are relics.'
        );
    });
});
