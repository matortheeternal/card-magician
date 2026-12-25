import { CaseConverter } from './CaseConverter.js';

const convertParagraphs = text => `<p>${text}</p>`;

describe('Case text', () => {
    it('separates the abilities of a case with lines', () => {
        const text = 'Draw.\nTo solve — You win. (If unsolved.)\nSolved — You lose.';
        const html = CaseConverter.convert(
            CaseConverter.match(text), { convertParagraphs }
        );
        const sections = html.split('<div class="class-line"></div>');
        expect(sections.length).toBe(3);
        expect(sections[0]).toContain('<p>Draw.</p>');
        expect(sections[1]).toContain('<p>To solve — You win. (If unsolved.)</p>');
        expect(sections[2]).toContain('<p>Solved — You lose.</p>');
    });

    it('leaves other text alone', () => {
        expect(CaseConverter.match('{1}: Level 2\nDraw a card.')).toBeNull();
        expect(CaseConverter.match('Solved cases can’t be sacrificed.')).toBeNull();
    });
});
