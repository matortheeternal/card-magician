import { ManaCost } from 'mana-scribe';
import MagicTypeLineAssistance from './MagicTypeLineAssistance.js';
import {
    formatTypeLine,
    normalizeTypeLineInput,
    parseTypeLine,
    toggleSuperTypeToken
} from './typeLineParser.js';

describe('Magic type line assistance', () => {
    const assistance = new MagicTypeLineAssistance();

    it('orders Artifact before Creature and Enchantment before Creature', () => {
        const artifactCreature = toggleSuperTypeToken('Creature', 'Artifact');
        expect(artifactCreature).toBe('Artifact Creature');

        const legendaryArtifactCreature = toggleSuperTypeToken(
            artifactCreature, 'Legendary'
        );
        expect(legendaryArtifactCreature).toBe('Legendary Artifact Creature');

        const enchantmentCreature = toggleSuperTypeToken('Creature', 'Enchantment');
        expect(enchantmentCreature).toBe('Enchantment Creature');
    });

    it('normalizes hyphen separators and parses superType and subType', () => {
        expect(normalizeTypeLineInput('Creature - ')).toBe('Creature — ');
        expect(normalizeTypeLineInput('Creature -- Elf')).toBe('Creature — Elf');
        expect(parseTypeLine('Legendary Creature — Elf Druid')).toEqual({
            superType: 'Legendary Creature',
            subType: 'Elf Druid',
            hasSeparator: true
        });
        expect(formatTypeLine('Instant', '')).toBe('Instant');
        expect(formatTypeLine('Basic Land', 'Forest')).toBe('Basic Land — Forest');
    });

    it('auto-fills required card types when selecting subtypes', () => {
        expect(assistance.applyChoice('', '', { kind: 'sub', value: 'Elf' }))
            .toEqual({ superType: 'Creature', subType: 'Elf' });

        expect(assistance.applyChoice(
            'Kindred Instant', '', { kind: 'sub', value: 'Elf' }
        )).toEqual({ superType: 'Kindred Instant', subType: 'Elf' });

        expect(assistance.applyChoice('', '', { kind: 'sub', value: 'Vehicle' }))
            .toEqual({ superType: 'Artifact', subType: 'Vehicle' });

        expect(assistance.applyChoice('', '', { kind: 'sub', value: 'Construct' }))
            .toEqual({ superType: 'Artifact Creature', subType: 'Construct' });

        expect(assistance.applyChoice('', '', { kind: 'sub', value: 'Golem' }))
            .toEqual({ superType: 'Artifact Creature', subType: 'Golem' });

        expect(assistance.applyChoice('', '', { kind: 'sub', value: 'Saga' }))
            .toEqual({ superType: 'Enchantment', subType: 'Saga' });

        expect(assistance.applyChoice('', '', { kind: 'sub', value: 'Forest' }))
            .toEqual({ superType: 'Land', subType: 'Forest' });

        expect(assistance.applyChoice('', '', { kind: 'sub', value: 'Siege' }))
            .toEqual({ superType: 'Battle', subType: 'Siege' });
    });

    it('excludes Golem and Construct from plain Artifact suggestions', () => {
        const result = assistance.getSuggestions({
            face: {},
            superType: 'Artifact',
            subType: ''
        });
        const artifactSection = result.sections.find(s => s.id === 'subtypes-artifact');
        const labels = artifactSection.items.map(item => item.value);
        expect(labels).toContain('Equipment');
        expect(labels).toContain('Vehicle');
        expect(labels).not.toContain('Golem');
        expect(labels).not.toContain('Construct');
    });

    it('includes Golem and Construct for Artifact Creatures', () => {
        const result = assistance.getSuggestions({
            face: {},
            superType: 'Artifact Creature',
            subType: ''
        });
        const raceSection = result.sections.find(s => s.id === 'creature-race');
        const labels = raceSection.items.map(item => item.value);
        expect(labels).toContain('Construct');
        expect(labels).toContain('Golem');
    });

    it('shows only races for untyped creatures and expands to more races', () => {
        const collapsed = assistance.getSuggestions({
            face: {},
            superType: 'Creature',
            subType: ''
        });
        expect(collapsed.sections.map(s => s.id)).toEqual(['creature-race']);
        const raceSubtypes = collapsed.sections[0].items.filter(i => i.kind === 'sub');
        const modifiers = collapsed.sections[0].items.filter(i => i.modifier);
        expect(raceSubtypes.length).toBe(14);
        expect(modifiers.map(i => i.value))
            .toEqual(['Legendary', 'Artifact', 'Enchantment']);
        expect(collapsed.sections[0].inlineToggle).toBeTrue();

        const expanded = assistance.getSuggestions({
            face: {},
            superType: 'Creature',
            subType: '',
            expanded: true
        });
        expect(expanded.sections.map(s => s.id)).toEqual(['creature-race']);
        expect(expanded.sections[0].items.filter(i => i.kind === 'sub').length)
            .toBeGreaterThan(30);
    });

    it('defaults to Class after a race and allows switching back to Race', () => {
        const defaultNext = assistance.getSuggestions({
            face: {},
            superType: 'Creature',
            subType: 'Zombie'
        });
        expect(defaultNext.sections[0].id).toBe('creature-class');
        expect(defaultNext.sections[0].modeToggle?.mode).toBe('race');

        const switched = assistance.getSuggestions({
            face: {},
            superType: 'Creature',
            subType: 'Zombie',
            creatureMode: 'race'
        });
        expect(switched.sections[0].id).toBe('creature-race');
        expect(switched.sections[0].modeToggle?.mode).toBe('class');
    });

    it('produces Legendary Planeswalker when selecting Planeswalker', () => {
        const start = assistance.getSuggestions({
            face: {}, superType: '', subType: ''
        });
        const walker = start.sections[0].items.find(i => i.label === 'Planeswalker');
        expect(assistance.applyChoice('', '', walker))
            .toEqual({ superType: 'Legendary Planeswalker', subType: '' });
    });

    it('guides Token and Kindred to a card type before subtypes', () => {
        const token = assistance.getSuggestions({
            face: {}, superType: 'Token', subType: ''
        });
        expect(token.sections.map(s => s.id)).toEqual(['token-types', 'token-presets']);

        const kindred = assistance.getSuggestions({
            face: {}, superType: 'Kindred', subType: ''
        });
        expect(kindred.sections.map(s => s.id)).toEqual(['kindred-types']);

        const kindredInstant = assistance.getSuggestions({
            face: {}, superType: 'Kindred Instant', subType: ''
        });
        expect(kindredInstant.sections.map(s => s.id)).toEqual(['creature-race']);
    });

    it('collapses Instant and Sorcery unless the project uses spell subtypes', () => {
        const emptyProject = assistance.getSuggestions({
            face: {}, superType: 'Instant', subType: ''
        });
        expect(emptyProject.sections).toEqual([]);

        const arcaneProject = {
            cards: [{ front: { superType: 'Instant', subType: 'Arcane' } }]
        };
        const withArcane = assistance.getSuggestions({
            face: {}, superType: 'Instant', subType: '', project: arcaneProject
        });
        expect(withArcane.sections[0].items.map(i => i.value)).toEqual(['Arcane']);
    });

    it('keeps Basic and Artifact Creature suggestions focused', () => {
        const basic = assistance.getSuggestions({
            face: {}, superType: 'Basic', subType: ''
        });
        expect(basic.sections.map(s => s.id)).toEqual(['basic-lands']);

        const artCreature = assistance.getSuggestions({
            face: {}, superType: 'Artifact Creature', subType: ''
        });
        expect(artCreature.sections.map(s => s.id)).toEqual(['creature-race']);
    });

    it('uses the card face color to prioritize spellcaster and race choices', () => {
        const blueFace = { manaCost: ManaCost.parse('{1}{U}') };
        const blueResult = assistance.getSuggestions({
            face: blueFace,
            superType: 'Creature',
            subType: 'Human'
        });
        const blueClasses = blueResult.sections
            .find(s => s.id === 'creature-class').items.map(i => i.value);
        expect(blueClasses[0]).toBe('Wizard');

        const blackFace = { manaCost: ManaCost.parse('{1}{B}') };
        const blackResult = assistance.getSuggestions({
            face: blackFace,
            superType: 'Creature',
            subType: 'Human'
        });
        const blackClasses = blackResult.sections
            .find(s => s.id === 'creature-class').items.map(i => i.value);
        expect(blackClasses[0]).toBe('Warlock');

        const greenFace = { manaCost: ManaCost.parse('{1}{G}') };
        const greenBasic = assistance.getSuggestions({
            face: greenFace,
            superType: 'Basic',
            subType: ''
        });
        const basicLands = greenBasic.sections
            .find(s => s.id === 'basic-lands').items.map(i => i.subType);
        expect(basicLands[0]).toBe('Forest');

        const stringCostResult = assistance.getSuggestions({
            face: { manaCost: '1U' },
            superType: 'Creature',
            subType: 'Human'
        });
        const stringCostClasses = stringCostResult.sections
            .find(s => s.id === 'creature-class').items.map(i => i.value);
        expect(stringCostClasses[0]).toBe('Wizard');
    });

    it('orders project subtypes first with inProject styling and no duplication', () => {
        const project = {
            cards: [
                { front: { superType: 'Creature', subType: 'Otter' } },
                { front: { superType: 'Creature', subType: 'Otter Wizard' } },
                { front: { superType: 'Creature', subType: 'Giant Wizard' } }
            ]
        };
        const races = assistance.getSuggestions({
            face: {},
            superType: 'Creature',
            subType: '',
            project
        });
        expect(races.sections.map(s => s.id)).toEqual(['creature-race']);
        const raceItems = races.sections[0].items;
        expect(raceItems[0].value).toBe('Otter');
        expect(raceItems[0].inProject).toBeTrue();
        expect(raceItems[1].value).toBe('Giant');
        expect(raceItems[1].inProject).toBeTrue();
        expect(new Set(raceItems.map(i => i.value)).size).toBe(raceItems.length);

        const classes = assistance.getSuggestions({
            face: {},
            superType: 'Creature',
            subType: 'Otter',
            project
        });
        const classItems = classes.sections[0].items;
        expect(classItems[0].value).toBe('Wizard');
        expect(classItems[0].inProject).toBeTrue();

        expect(assistance.applyChoice(
            '', '', { kind: 'sub', value: 'Otter' }, { project }
        )).toEqual({ superType: 'Creature', subType: 'Otter' });
    });

    it('filters live when typing and replaces the partial token on selection', () => {
        const filtered = assistance.getSuggestions({
            face: {},
            superType: 'veh',
            subType: '',
            query: 'veh'
        });
        const matches = filtered.sections[0].items.map(i => i.value);
        expect(matches).toContain('Vehicle');

        const applied = assistance.applyChoice(
            'veh', '', { kind: 'sub', value: 'Vehicle' }, { query: 'veh' }
        );
        expect(applied).toEqual({ superType: 'Artifact', subType: 'Vehicle' });
    });

    it('highlights likely types when Legendary is selected without a base type', () => {
        const result = assistance.getSuggestions({
            face: {},
            superType: 'Legendary',
            subType: ''
        });
        const types = result.sections.find(s => s.id === 'types').items;
        const creature = types.find(i => i.value === 'Creature');
        const instant = types.find(i => i.value === 'Instant');
        expect(creature.suggested).toBeTrue();
        expect(instant.dimmed).toBeTrue();
    });
});
