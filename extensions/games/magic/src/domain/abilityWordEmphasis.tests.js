import { useGame } from '../../../../../src/shared/testing/gameFixture.js';
import { buildCard } from '../../../../../src/domain/card/cardBuilder.js';
import { stripInlineFormatting } from './inlineFormatting.js';
import unrecognizedRanges from './unrecognizedRanges.js';

describe('Opt-in ability words and inline formatting', () => {
    useGame('magic');

    it('strips emphasis and strong markers without breaking */* or bullets', () => {
        expect(stripInlineFormatting('_Plot Armor_ — *Draw* a card.'))
            .toBe('Plot Armor — Draw a card.');
        expect(stripInlineFormatting('Create a */* green Elemental.\n* First mode.'))
            .toBe('Create a */* green Elemental.\n* First mode.');
    });

    it('parses formatted ability words and preserves raw locator offsets', () => {
        const face = { name: 'Hero', superType: 'Creature', power: '2', toughness: '2' };
        const text = '_Plot Armor_ — Whenever this creature blocks, draw a card.';
        const parsed = activeGame.oracleAssistance.parse(face, text, 1, {});
        expect(parsed.text.abilities[0].abilityWord).toBe('Plot Armor');
        expect(unrecognizedRanges(parsed)).toEqual([]);

        const bad = '_Plot Armor_ — Blorp a florp.';
        const badParsed = activeGame.oracleAssistance.parse(face, bad, 1, {});
        const [range] = unrecognizedRanges(badParsed);
        expect(bad.slice(range.start, range.end)).toBe('Blorp a florp');
    });

    it('sets printed ability words in italics and keyword labels upright', () => {
        const isAbilityWord = name => activeGame.oracleAssistance.isAbilityWord(name);
        for (const label of ['Landfall', 'Descend 4', 'Descend 8'])
            expect(isAbilityWord(label)).withContext(label).toBeTrue();
        for (const label of ['Max speed', 'Exhaust', 'Descend'])
            expect(isAbilityWord(label)).withContext(label).toBeFalse();
    });

    it('re-renders custom ability words and cleans up on dispose', async () => {
        const previousProject = window.activeProject;
        const project = { customAbilityWords: [] };
        window.activeProject = project;
        const card = await buildCard({
            front: {
                template: 'magic/M15/Main',
                name: 'Scout',
                superType: 'Creature',
                rulesText: 'Trailblaze — Draw a card.\nFrostbite — Pay 2 life.'
            }
        });
        const face = card.front;
        try {
            await face.pendingWork.settled;
            expect(face.rulesHTML).toContain('Trailblaze — Draw a card.');
            expect(face.rulesHTML).not.toContain('<i>Trailblaze</i>');
            expect(face.rulesHTML).not.toContain('<i>Frostbite</i>');

            project.customAbilityWords = [{ name: 'Trailblaze' }];
            changed(project, 'customAbilityWords');
            await face.pendingWork.settled;
            expect(face.rulesHTML).toContain('<i>Trailblaze</i> — Draw a card.');
            expect(face.rulesHTML).not.toContain('<i>Frostbite</i>');

            const textModule = face.modules.find(module => module.name === 'Text');
            const renderSpy = spyOn(textModule, 'renderRulesHTML').and.callThrough();
            face.dispose();

            project.customAbilityWords = [{ name: 'Trailblaze' }, { name: 'Frostbite' }];
            changed(project, 'customAbilityWords');
            expect(renderSpy).not.toHaveBeenCalled();
        } finally {
            face.dispose();
            window.activeProject = previousProject;
        }
    });
});
