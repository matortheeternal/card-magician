import { useGame } from '../../../../../../../src/shared/testing/gameFixture.js';
import LowercaseSubtype from './LowercaseSubtype.js';

describe('Lowercase subtype inspection', () => {
    useGame('magic');

    const inspection = new LowercaseSubtype();

    function card(front) {
        const result = { front };
        front.parent = () => result;
        return result;
    }

    function creature(fields) {
        return card({
            name: 'Bug', superType: 'Creature', power: '1', toughness: '1',
            rarity: 'common', ...fields
        });
    }

    function findings(rulesText, projectCards = []) {
        return inspection.inspect([creature({ rulesText })], { cards: projectCards });
    }

    it('flags subtypes used in the project, including plurals', () => {
        const insect = creature({ subType: 'Insect' });
        const elf = creature({ subType: 'Elf' });
        const text = 'Other insects and elves you control get +1/+1.';
        const [insects, elves] = findings(text, [insect, elf]);
        expect(insects.message).toContain('“insects” is written “Insects”');
        expect(insects.resolution.replacement).toBe('Insects');
        expect(elves.resolution.expected).toBe('elves');
    });

    it('flags commonly referenced subtypes the project does not use', () => {
        const [finding] = findings('Sacrifice a forest: Attach target equipment.');
        expect(finding.resolution.expected).toBe('forest');
        expect(findings('Attach target equipment.')).toHaveSize(1);
    });

    it('ignores capitalized subtypes and ordinary English words', () => {
        const wall = creature({ subType: 'Wall' });
        expect(findings('Other Insects you control get +1/+1.')).toEqual([]);
        expect(findings('It can block as though it were a wall.', [wall])).toEqual([]);
    });
});
